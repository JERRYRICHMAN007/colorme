"use client";

import { useActionState, useState } from "react";
import { saveContentAction, type ContentResult } from "../actions";

export default function ContentEditor({ section, initial }: { section: string; initial: string }) {
  const [value, setValue] = useState(initial);
  const [state, action, pending] = useActionState<ContentResult | null, FormData>(saveContentAction, null);

  let parseError: string | null = null;
  try {
    JSON.parse(value);
  } catch (e) {
    parseError = (e as Error).message;
  }

  return (
    <form action={action} className="stack">
      <input type="hidden" name="key" value={section} />
      <textarea name="value" className="editor" value={value} onChange={(e) => setValue(e.target.value)} spellCheck={false} aria-label={`${section} content (JSON)`} />
      {parseError && <div className="alert alert-error">Not valid yet: {parseError}</div>}
      {state && <div className={`alert ${state.ok ? "alert-success" : "alert-error"}`} role="status">{state.message}</div>}
      <div className="row">
        <button className="btn btn-primary btn-sm" disabled={pending || !!parseError}>{pending ? "Saving…" : "Save changes"}</button>
        <button
          className="btn btn-ghost btn-sm"
          name="intent"
          value="1"
          disabled={pending}
          onClick={(e) => { if (!confirm("Restore the original defaults for this section? Your saved changes here will be lost.")) e.preventDefault(); }}
        >
          Restore defaults
        </button>
      </div>
    </form>
  );
}
