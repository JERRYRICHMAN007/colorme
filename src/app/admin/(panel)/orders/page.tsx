import Link from "next/link";
import { all } from "@/lib/db";
import { Kpi } from "@/components/admin/Charts";
import { STATUS_LABEL, ghs, statusTag as tagFor } from "@/lib/orders";
import type { OrderRow } from "@/lib/orders-server";
import { ordersOpen } from "@/lib/launch";
import { sendTestAlert, toggleOrdersOpen } from "./actions";

const TABS = [
  { id: "review", label: "Needs review", where: "status = 'submitted'" },
  { id: "active", label: "In progress", where: "status IN ('accepted','in_production')" },
  { id: "done", label: "Completed", where: "status = 'completed'" },
  { id: "closed", label: "Rejected / cancelled", where: "status IN ('rejected','cancelled')" },
  { id: "unfinished", label: "Unfinished uploads", where: "status = 'uploading'" },
  { id: "all", label: "All", where: "status != 'uploading'" },
];

export default async function Orders({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const sp = await searchParams;
  const tab = TABS.find((t) => t.id === sp.tab) || TABS[0];
  const rows = await all<OrderRow>(`SELECT * FROM orders WHERE ${tab.where} ORDER BY id DESC LIMIT 300`);
  const counts = await all<{ status: string; n: number; copies: number; value: number }>(
    "SELECT status, COUNT(*) n, SUM(quantity) copies, SUM(COALESCE(total_price,0)) value FROM orders GROUP BY status",
  );
  const c = (ss: string[]) => counts.filter((x) => ss.includes(x.status)).reduce((a, x) => a + x.n, 0);
  const open = await ordersOpen();
  const value = counts.filter((x) => ["accepted", "in_production", "completed"].includes(x.status)).reduce((a, x) => a + x.value, 0);

  return (
    <>
      <h1>Journal orders</h1>
      <section className={`panel launch-switch${open ? " is-open" : ""}`} style={{ margin: "12px 0 16px" }}>
        <div>
          <h3 style={{ margin: 0 }}>
            <span className="launch-dot" aria-hidden="true" /> {open ? "Ordering is open to the public" : "Ordering is closed: visitors see “Coming soon”"}
          </h3>
          <p className="small muted" style={{ margin: "4px 0 0" }}>
            {open
              ? "Signed-up customers can place orders."
              : "Visitors see “Coming soon”. You can still test ordering while signed in."}
          </p>
        </div>
        <form action={toggleOrdersOpen}>
          <input type="hidden" name="open" value={open ? "0" : "1"} />
          <button className={`pill${open ? "" : " primary"}`}>{open ? "Switch to coming soon" : "Open ordering"}</button>
        </form>
      </section>
      <section className="panel launch-switch" style={{ margin: "0 0 16px" }}>
        <div>
          <h3 style={{ margin: 0 }}>New-order alerts</h3>
          <p className="small muted" style={{ margin: "4px 0 0" }}>
            Each new order is emailed and sent on WhatsApp to the team.
            {sp.test ? <><br /><b>Test result:</b> {sp.test}</> : " Send a test to check it reaches you."}
          </p>
        </div>
        <form action={sendTestAlert}>
          <button className="pill">Send test alert</button>
        </form>
      </section>
      <p className="muted">Review each order, accept or reject it (the customer is emailed), then download its PDF to print.</p>
      <div className="kpis">
        <Kpi label="Waiting for review" value={c(["submitted"])} sub="new orders" />
        <Kpi label="In progress" value={c(["accepted", "in_production"])} sub="accepted, being made" />
        <Kpi label="Completed" value={c(["completed"])} sub="delivered or picked up" />
        <Kpi label="Accepted order value" value={ghs(value)} sub="estimated, before delivery" />
      </div>
      <nav className="tabs" aria-label="Order status">
        {TABS.map((t) => (
          <Link key={t.id} href={`/admin/orders?tab=${t.id}`} aria-current={t.id === tab.id ? "page" : undefined} className="pill">
            {t.label}
          </Link>
        ))}
      </nav>
      <div className="table-wrap" style={{ marginTop: 14 }}>
        <table className="data">
          <thead>
            <tr><th>Order</th><th>Received</th><th>Customer</th><th>Journal</th><th>Printing</th><th>Estimate</th><th>Status</th></tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td><Link href={`/admin/orders/${r.ref}`}><b>{r.ref}</b></Link></td>
                <td className="small">{r.created_at.slice(0, 16)}</td>
                <td>{r.name}<div className="small muted">{r.phone} · {r.city || "–"}</div></td>
                <td>{r.kind === "couple" ? "Couple" : "Individual"}<div className="small muted">{r.photo_count} photos · {r.pages} pages</div></td>
                <td className="small">{r.quantity} × {r.pencils ? "with pencils" : "no pencils"}</td>
                <td>{r.total_price !== null ? ghs(r.total_price) : "–"}{r.price_note ? " +" : ""}</td>
                <td><span className={`tag ${tagFor(r.status)}`}>{STATUS_LABEL[r.status] || r.status}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length && <p className="empty">No orders here yet.</p>}
      </div>
    </>
  );
}
