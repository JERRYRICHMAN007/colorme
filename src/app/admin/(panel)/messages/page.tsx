import { all } from "@/lib/db";
import { deleteMessage, setMessageStatus } from "../actions";

export default async function Messages() {
  const rows = await all<{ id: number; created_at: string; name: string | null; email: string; topic: string | null; message: string; status: string }>("SELECT * FROM contact_messages ORDER BY id DESC LIMIT 300");
  return (
    <>
      <h1>Messages</h1>
      <p className="muted">From the contact form. Reply from your own email. Privacy requests must be handled promptly.</p>
      <div className="stack" style={{ marginTop: 16 }}>
        {rows.map((r) => (
          <article key={r.id} className="panel" style={{ opacity: r.status === "done" ? 0.6 : 1 }}>
            <div className="row" style={{ justifyContent: "space-between" }}>
              <div>
                <strong>{r.name || "No name"}</strong> · <a href={`mailto:${r.email}?subject=${encodeURIComponent("Re: " + (r.topic || "your message"))}`}>{r.email}</a>
                <div className="small muted">{r.created_at.slice(0, 16)} · {r.topic} · <span className={`tag ${r.status === "spam" ? "spam" : r.status === "done" ? "approved" : "pending"}`}>{r.status}</span></div>
              </div>
              <div className="row">
                <form action={setMessageStatus}><input type="hidden" name="id" value={r.id} /><input type="hidden" name="status" value={r.status === "done" ? "new" : "done"} /><button className="pill">{r.status === "done" ? "Mark unread" : "Mark handled"}</button></form>
                <form action={deleteMessage}><input type="hidden" name="id" value={r.id} /><button className="pill">Delete</button></form>
              </div>
            </div>
            <p style={{ whiteSpace: "pre-wrap", margin: "12px 0 0" }}>{r.message}</p>
          </article>
        ))}
        {!rows.length && <p className="empty">No messages yet.</p>}
      </div>
    </>
  );
}
