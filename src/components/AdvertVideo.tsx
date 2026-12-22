"use client";

import { useRef, useState } from "react";
import { track } from "@/lib/track";

/** The Color Me advert, large and vertical, with a big play button. Loads nothing heavy until played. */
export default function AdvertVideo({ src, poster, length }: { src: string; poster: string; length: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);

  const play = () => {
    const v = ref.current;
    if (!v) return;
    v.play().catch(() => {});
    setPlaying(true);
    track("advert_play");
  };

  return (
    <div className={`advert-frame${playing ? " is-playing" : ""}`}>
      <video
        ref={ref}
        src={src}
        poster={poster}
        preload="none"
        playsInline
        controls={playing}
        controlsList="nodownload noplaybackrate"
        disablePictureInPicture
        onContextMenu={(e) => e.preventDefault()}
        onEnded={() => setPlaying(false)}
        aria-label="Color Me advert video"
      />
      {!playing && (
        <button type="button" className="advert-play" onClick={play} aria-label="Play the Color Me video">
          <span className="advert-play-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="34" height="34"><path d="M8 5.5v13l11-6.5z" fill="currentColor" /></svg>
          </span>
          <span className="advert-play-label">Watch the video · {length}</span>
        </button>
      )}
    </div>
  );
}
