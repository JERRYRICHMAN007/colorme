import Link from "next/link";
import { all } from "@/lib/db";
import { Kpi } from "@/components/admin/Charts";
import ResetPassword from "./ResetPassword";
import { deleteCustomer } from "./actions";

type Row = {
  id: number;
  created_at: string;
  last_login_at: string | null;
  name: string;
  email: string;
  phone: string;
  whatsapp: number;
  city: string | null;
  address: string | null;
  gps: string | null;
  marketing_consent: number;
  orders: number;
  last_ref: string | null;
};

/** WhatsApp link for a Ghana number written as 024…, +233… or 233…. */
const waLink = (phone: string) => {
  let d = phone.replace(/\D/g, "");
  if (d.startsWith("0")) d = "233" + d.slice(1);
  return `https://wa.me/${d}`;
};

export default async function Customers({ searchParams }: { searchParams: Promise<Record<string, string>> }) {
  const q = ((await searchParams).q || "").trim();
  const like = `%${q}%`;
  const rows = await all<Row>(
    `SELECT c.id, c.created_at, c.last_login_at, c.name, c.email, c.phone, c.whatsapp, c.city, c.address, c.gps, c.marketing_consent,
            (SELECT COUNT(*) FROM orders o WHERE o.customer_id = c.id AND o.status <> 'uploading') orders,
            (SELECT o.ref FROM orders o WHERE o.customer_id = c.id ORDER BY o.id DESC LIMIT 1) last_ref
     FROM customers c ${q ? "WHERE c.name LIKE ? OR c.email LIKE ? OR c.phone LIKE ?" : ""} ORDER BY c.id DESC LIMIT 500`,
    ...(q ? [like, like, like] : []),
  );
  const total = rows.length;
  const ordered = rows.filter((r) => r.orders > 0).length;
  const week = rows.filter((r) => Date.now() - Date.parse(r.created_at.replace(" ", "T") + "Z") < 7 * 864e5).length;

  return (
    <>
      <h1>Customers</h1>
      <p className="muted">Everyone who created an account. People must sign up before they can order, so every order has a name, phone and delivery address.</p>
      <div className="kpis">
        <Kpi label="Accounts" value={total} sub={q ? "matching your search" : "all time"} />
        <Kpi label="Have ordered" value={ordered} sub={total ? `${Math.round((ordered / total) * 100)}% of accounts` : "–"} />
        <Kpi label="New this week" value={week} sub="sign-ups in 7 days" />
        <Kpi label="Email news" value={rows.filter((r) => r.marketing_consent).length} sub="agreed to marketing" />
      </div>
      <form className="filters" style={{ marginBottom: 14 }}>
        <label className="small" style={{ flex: "1 1 260px" }}>
          Search name, email or phone
          <input name="q" className="input" defaultValue={q} placeholder="e.g. Akosua or 024" />
        </label>
        <button className="pill primary">Search</button>
        {q && <Link className="pill" href="/admin/customers">Clear</Link>}
      </form>
      <div className="panel">
        <div className="table-wrap">
          <table className="data">
            <thead>
              <tr><th>Joined</th><th>Name</th><th>Contact</th><th>Delivery</th><th className="num">Orders</th><th>Last sign-in</th><th /></tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td style={{ whiteSpace: "nowrap" }}>{r.created_at.slice(0, 10)}</td>
                  <td><b>{r.name}</b>{r.marketing_consent ? <><br /><span className="tag approved">news ok</span></> : null}</td>
                  <td>
                    <a href={`mailto:${r.email}`}>{r.email}</a>
                    <br />
                    <a href={`tel:${r.phone.replace(/\s/g, "")}`}>{r.phone}</a>
                    {r.whatsapp ? <> · <a href={waLink(r.phone)} target="_blank" rel="noreferrer">WhatsApp</a></> : null}
                  </td>
                  <td className="small">
                    {[r.city, r.address].filter(Boolean).join(" · ") || <span className="muted">–</span>}
                    {r.gps && <><br /><code>{r.gps}</code></>}
                  </td>
                  <td className="num">{r.orders}{r.last_ref && <><br /><Link className="small" href={`/admin/orders/${r.last_ref}`}>{r.last_ref}</Link></>}</td>
                  <td style={{ whiteSpace: "nowrap" }} className="small">{r.last_login_at ? r.last_login_at.slice(0, 16) : "–"}</td>
                  <td>
                    <div className="row" style={{ gap: 6 }}>
                      <ResetPassword id={r.id} name={r.name} />
                      <form action={deleteCustomer}>
                        <input type="hidden" name="id" value={r.id} />
                        <button className="pill" title="Delete the account (on the customer's request). Orders are kept.">Delete</button>
                      </form>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!rows.length && <p className="empty">{q ? "No customers match that search." : "No accounts yet. They appear here as people sign up."}</p>}
        </div>
      </div>
    </>
  );
}
