"use client";

import { useState } from "react";
import { resetCustomerPassword } from "./actions";

/** Admin: make a temporary password for a customer who forgot theirs. */
export default function ResetPassword({ id, name }: { id: number; name: string }) {
  const [temp, setTemp] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  if (temp)
    return (
      <span className="small">
        New password: <code style={{ userSelect: "all" }}>{temp}</code>
        <br />
        <span className="muted">Send it to {name.split(" ")[0]}; they can change it in My account.</span>
      </span>
    );
  return (
    <button
      type="button"
      className="pill"
      disabled={busy}
      onClick={async () => {
        if (!confirm(`Give ${name} a new temporary password? Their old password stops working.`)) return;
        setBusy(true);
        const r = await resetCustomerPassword(id);
        setBusy(false);
        if (r.ok && r.password) setTemp(r.password);
        else alert(r.error || "Couldn't reset it.");
      }}
    >
      {busy ? "…" : "Reset password"}
    </button>
  );
}
