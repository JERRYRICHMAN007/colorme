"use client";

import { useEffect, useRef, useState } from "react";

/* Minimal typing for the browser speech API (Chrome, Edge, Safari / iOS). */
type Rec = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((e: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
};
type RecCtor = new () => Rec;

const getCtor = (): RecCtor | null => {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: RecCtor; webkitSpeechRecognition?: RecCtor };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
};

const ERRORS: Record<string, string> = {
  "not-allowed": "Allow microphone access for this site to talk instead of typing.",
  "service-not-allowed": "Speech-to-text isn't available in this browser. Try Chrome or Safari, or use your keyboard's mic.",
  "no-speech": "We didn't hear anything. Tap the mic and try again.",
  network: "Speech-to-text needs an internet connection.",
  "audio-capture": "No microphone was found.",
};

/** "granted" | "denied" | "prompt" (or "prompt" when the browser can't tell us). */
async function micPermission(): Promise<string> {
  try {
    const p = await navigator.permissions?.query({ name: "microphone" as PermissionName });
    return p?.state || "prompt";
  } catch {
    return "prompt";
  }
}

/** Plain steps to unblock the microphone, for the visitor's device. */
function blockedSteps(): string[] {
  const ua = navigator.userAgent;
  const inApp = /FBAN|FBAV|Instagram|WhatsApp|Line\/|wv\)/i.test(ua);
  const steps: string[] = [];
  if (inApp) steps.push("You're in an app's built-in browser, which may not allow the mic. Open this page in Chrome or Safari instead (menu ⋯ → Open in browser).");
  if (/iPhone|iPad|iPod/i.test(ua)) {
    steps.push("Tap “aA” (or the page icon) in the address bar → Website Settings → Microphone → Allow.");
    steps.push("Or open Settings → Safari → Microphone → Allow, then reload this page.");
  } else if (/Android/i.test(ua)) {
    steps.push("Tap the icon to the left of the web address → Permissions → Microphone → Allow.");
    steps.push("If that's already on, open your phone's Settings → Apps → Chrome → Permissions → Microphone → Allow.");
  } else {
    steps.push("Click the icon to the left of the web address → Microphone → Allow, then reload the page.");
  }
  return steps;
}

/**
 * "Tap to talk": speech is turned into text by the visitor's own browser or phone, and added to the box.
 * Hidden in browsers without speech recognition (they can still use their keyboard's dictation).
 */
export default function MicButton({ onText, label }: { onText: (text: string) => void; label: string }) {
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [asking, setAsking] = useState(false); // our "allow microphone" explainer is open
  const [blocked, setBlocked] = useState(false); // the visitor (or browser) blocked the mic
  const rec = useRef<Rec | null>(null);
  const cb = useRef(onText);
  cb.current = onText;

  useEffect(() => {
    setSupported(!!getCtor());
    return () => rec.current?.abort();
  }, []);

  /** Tap on Talk: explain and ask for the microphone first, unless it's already allowed. */
  async function onTalk() {
    setError(null);
    const state = await micPermission();
    if (state === "granted") return start();
    if (state === "denied") return setBlocked(true);
    setAsking(true);
  }

  /** Shows the browser's own "Allow microphone?" prompt. */
  async function allowMic() {
    setAsking(false);
    if (!navigator.mediaDevices?.getUserMedia) return start(); // older browsers: speech-to-text asks by itself
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((t) => t.stop()); // we only needed the permission; the browser listens itself
      setBlocked(false);
      start();
    } catch (e) {
      const name = (e as { name?: string })?.name;
      if (name === "NotFoundError") setError(ERRORS["audio-capture"]);
      else setBlocked(true);
    }
  }

  function start() {
    const Ctor = getCtor();
    if (!Ctor) return;
    setError(null);
    const r = new Ctor();
    r.lang = navigator.language || "en-GB";
    r.continuous = true;
    r.interimResults = true;
    r.onresult = (e) => {
      let live = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const res = e.results[i];
        const text = res[0].transcript.trim();
        if (res.isFinal) {
          if (text) cb.current(text);
        } else live += text + " ";
      }
      setInterim(live.trim());
    };
    r.onerror = (e) => {
      if (e.error === "not-allowed") setBlocked(true);
      else if (e.error !== "aborted") setError(ERRORS[e.error] || "Speech-to-text stopped. Tap the mic to try again.");
    };
    r.onend = () => {
      setListening(false);
      setInterim("");
      rec.current = null;
    };
    try {
      r.start();
      rec.current = r;
      setListening(true);
    } catch {
      setError("Couldn't start the microphone. Tap to try again.");
    }
  }

  function stop() {
    rec.current?.stop();
  }

  if (!supported) return null;
  return (
    <div className="mic-wrap">
      <button
        type="button"
        className={`mic-btn${listening ? " on" : ""}`}
        onClick={listening ? stop : onTalk}
        aria-pressed={listening}
        aria-label={listening ? `Stop talking (${label})` : `Talk instead of typing (${label})`}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          {listening ? (
            <rect x="7" y="7" width="10" height="10" rx="2" fill="currentColor" />
          ) : (
            <>
              <rect x="9" y="2" width="6" height="12" rx="3" />
              <path d="M5 10a7 7 0 0 0 14 0" />
              <path d="M12 17v5" />
            </>
          )}
        </svg>
        <span>{listening ? "Stop" : "Talk"}</span>
      </button>
      {listening && (
        <span className="mic-live" aria-live="polite">
          <span className="mic-dot" aria-hidden="true" /> {interim || "Listening… speak now"}
        </span>
      )}
      {error && <span className="mic-err" role="alert">{error}</span>}
      {asking && (
        <div className="mic-ask" role="dialog" aria-label="Allow microphone">
          <p>
            <b>Talk instead of typing</b>
            <br />
            Your phone will ask to use the microphone. Tap <b>Allow</b>, then speak and your words appear in the box.
            Your voice is turned into text on your device; we never record or keep audio.
          </p>
          <div className="mic-ask-actions">
            <button type="button" className="btn btn-primary btn-sm" onClick={allowMic}>Allow microphone</button>
            <button type="button" className="link-btn" onClick={() => setAsking(false)}>Not now</button>
          </div>
        </div>
      )}
      {blocked && (
        <div className="mic-ask blocked" role="alert">
          <p>
            <b>The microphone is blocked for this site.</b> To turn it on:
          </p>
          <ul>
            {blockedSteps().map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ul>
          <div className="mic-ask-actions">
            <button type="button" className="btn btn-primary btn-sm" onClick={() => { setBlocked(false); allowMic(); }}>I&apos;ve allowed it, try again</button>
            <button type="button" className="link-btn" onClick={() => setBlocked(false)}>Close</button>
          </div>
        </div>
      )}
    </div>
  );
}
