/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { notFound } from "next/navigation";
import { MONTH_NAMES, themeById } from "@/content/themes";
import { EXTRA_PAGES, ORDER_STATUSES, STATUS_LABEL, ghs, prettyDate, statusTag as tagFor, type OrderDetails } from "@/lib/orders";
import { getOrder, getPhotos, statusUrl } from "@/lib/orders-server";
import { addOrderNote, decideOrder, deleteOrder, deleteOrderPhotos, setOrderStatus } from "../actions";
import { artworkEnabled, artworkEngineLabel } from "@/lib/artwork";
import ArtworkPanel from "./ArtworkPanel";

const PERSON: Record<string, string> = { him: "Him", her: "Her", both: "Both", me: "" };

export default async function OrderDetail({ params }: { params: Promise<{ ref: string }> }) {
  const { ref } = await params;
  const o = await getOrder(ref);
  if (!o) notFound();
  const photos = await getPhotos(o.id);
  let d = {} as OrderDetails;
  try {
    d = JSON.parse(o.details);
  } catch {}
  const couple = o.kind === "couple";
  const story: [string, string | undefined][] = couple
    ? [["How we met", d.howWeMet], ["Relationship & experiences", d.about], ["Goals together", d.goals], ["Favourite memories", d.memories], ["Things they love", d.favourites]]
    : [["About", d.about], ["Experiences", d.experiences], ["Goals", d.goals], ["Memories", d.memories], ["Things they love", d.favourites]];

  return (
    <>
      <p className="small"><Link href="/admin/orders">← All orders</Link></p>
      <div className="row" style={{ justifyContent: "space-between", alignItems: "flex-start" }}>
        <div>
          <h1 style={{ marginBottom: 4 }}>{o.ref} · {couple ? "Couple" : "Individual"} journal</h1>
          <p className="muted" style={{ margin: 0 }}>
            Received {o.created_at.slice(0, 16)} · <span className={`tag ${tagFor(o.status)}`}>{STATUS_LABEL[o.status] || o.status}</span>
            {o.email_status ? <> · Emails: {o.email_status}</> : null}
          </p>
        </div>
        <div className="row">
          <a className="pill" href={`/admin/proof/${o.ref}`} target="_blank">Open proof</a>
          <a className="pill primary" href={`/api/admin/orders/${o.ref}/pdf`}>Download PDF</a>
          <a className="pill" href={`/api/admin/orders/${o.ref}/pdf?coloured=1`}>Coloured sample PDF</a>
        </div>
      </div>

      {o.status === "submitted" && (
        <section className="panel decide" style={{ marginTop: 16 }}>
          <h3>Review this order</h3>
          <form action={decideOrder} className="stack">
            <input type="hidden" name="ref" value={o.ref} />
            <label className="small">Final total to confirm to the customer (GH₵)
              <input name="total" type="number" min={0} step="0.01" defaultValue={o.total_price ?? ""} className="input" style={{ maxWidth: 180, display: "block" }} />
            </label>
            {o.price_note && <p className="small muted" style={{ margin: 0 }}>{o.price_note} Set the final total above before accepting.</p>}
            <label className="small">Message to the customer (next steps, payment details, delivery, or why it can&apos;t be made)
              <textarea name="message" rows={4} className="textarea" placeholder="Thank you! Please pay via MoMo to … Your journal will be ready in 7 working days." />
            </label>
            <label className="small"><input type="checkbox" name="notify" defaultChecked /> Email the customer</label>
            <div className="row">
              <button name="decision" value="accept" className="pill primary">Accept order</button>
              <button name="decision" value="reject" className="pill">Reject order</button>
            </div>
          </form>
        </section>
      )}

      <div className="panels" style={{ marginTop: 16 }}>
        <section className="panel">
          <h3>Customer</h3>
          <dl className="kv">
            <dt>Name</dt><dd>{o.name}</dd>
            <dt>Email</dt><dd><a href={`mailto:${o.email}?subject=${encodeURIComponent(`Your Color Me journal order ${o.ref}`)}`}>{o.email}</a></dd>
            <dt>Phone</dt><dd><a href={`tel:${o.phone}`}>{o.phone}</a>{o.phone && <> · <a href={`https://wa.me/${o.phone.replace(/\D/g, "").replace(/^0/, "233")}`} target="_blank" rel="noreferrer">WhatsApp</a></>}</dd>
            <dt>City / area</dt><dd>{o.city || "–"}</dd>
            <dt>Delivery</dt><dd>{o.delivery}</dd>
            {o.address && (<><dt>Address</dt><dd>{o.address}</dd></>)}
            {o.gps && (<><dt>GhanaPost GPS</dt><dd><code>{o.gps}</code></dd></>)}
            <dt>Account</dt><dd>{o.customer_id ? <a href={`/admin/customers?q=${encodeURIComponent(o.email)}`}>Signed-up customer</a> : "No account (older order or admin test)"}</dd>
            <dt>Marketing</dt><dd>{o.marketing_consent ? "Opted in" : "No"}</dd>
            <dt>Status link</dt><dd className="small" style={{ overflowWrap: "anywhere" }}>{statusUrl(o)}</dd>
          </dl>
        </section>
        <section className="panel">
          <h3>Journal</h3>
          <dl className="kv">
            <dt>Names</dt><dd>{couple ? `${d.hisName} (him) & ${d.herName} (her)` : d.name}</dd>
            <dt>Title</dt><dd>{d.title || "Default"}</dd>
            <dt>Word</dt><dd>{d.word || "–"}</dd>
            <dt>{couple ? "Anniversary" : "Birthday"}</dt><dd>{prettyDate(couple ? d.anniversary : d.birthday) || "–"}</dd>
            <dt>Design</dt><dd>{themeById(d.theme).name} · {d.style === "pencil" ? "pencil sketch" : "colouring lines"}</dd>
            <dt>Dates</dt><dd>{d.dated ? `${MONTH_NAMES[d.startMonth] || "January"} ${d.year} start` : "Undated"}</dd>
            <dt>Pages</dt><dd>{o.pages} ({d.extras?.length ? d.extras.map((x) => EXTRA_PAGES.find((e) => e.id === x)?.[couple ? "couple" : "individual"]).join(", ") : "standard"})</dd>
          </dl>
        </section>
        <section className="panel">
          <h3>Printing & price</h3>
          <dl className="kv">
            <dt>Quantity</dt><dd>{o.quantity}</dd>
            <dt>Pencils</dt><dd>{o.pencils ? "With colour pencils" : "Without colour pencils"}</dd>
            <dt>Per journal</dt><dd>{o.unit_price !== null ? ghs(o.unit_price) : "–"}{o.promo ? " (promo)" : ""}</dd>
            <dt>Total</dt><dd><b>{o.total_price !== null ? ghs(o.total_price) : "–"}</b>{o.price_note ? " + extra pages" : ""}</dd>
          </dl>
          {o.price_note && <p className="small muted">{o.price_note}</p>}
        </section>
      </div>

      <section className="panel" style={{ marginTop: 16 }}>
        <div className="row" style={{ justifyContent: "space-between" }}>
          <h3 style={{ margin: 0 }}>Photos ({photos.length})</h3>
          {photos.length > 0 && (
            <form action={deleteOrderPhotos}>
              <input type="hidden" name="ref" value={o.ref} />
              <button className="pill">Delete all photos</button>
            </form>
          )}
        </div>
        <div className="photo-grid">
          {photos.map((p) => (
            <figure key={p.id}>
              <a href={`/api/admin/orders/${o.ref}/photo/${p.id}`} target="_blank"><img src={`/api/admin/orders/${o.ref}/photo/${p.id}`} alt={`Photo ${p.position + 1}`} loading="lazy" /></a>
              <figcaption className="small">
                #{p.position + 1}{PERSON[p.person || ""] ? ` · ${PERSON[p.person || ""]}` : ""} · <a href={`/api/admin/orders/${o.ref}/photo/${p.id}?download=1`}>Download</a>
              </figcaption>
            </figure>
          ))}
        </div>
        {!photos.length && <p className="empty">No photos stored{o.admin_note?.includes("Photos deleted") ? " (deleted after production)" : ""}.</p>}
      </section>

      {photos.length > 0 && (
        <ArtworkPanel
          ref_={o.ref}
          enabled={artworkEnabled()}
          model={artworkEngineLabel()}
          photos={photos.map((p) => ({ id: p.id, position: p.position, label: PERSON[p.person || ""] || "", status: p.art_status, error: p.art_error, version: p.art_updated_at }))}
        />
      )}

      <div className="panels" style={{ marginTop: 16 }}>
        <section className="panel">
          <h3>Their story</h3>
          {story.filter(([, v]) => v?.trim()).map(([k, v]) => (
            <div key={k} style={{ marginBottom: 12 }}><div className="small muted">{k}</div><div style={{ whiteSpace: "pre-wrap" }}>{v}</div></div>
          ))}
          {!story.some(([, v]) => v?.trim()) && <p className="empty">No story written.</p>}
        </section>
        <section className="panel">
          <h3>Special instructions</h3>
          <p style={{ whiteSpace: "pre-wrap" }}>{d.instructions || "None."}</p>
        </section>
      </div>

      <div className="panels" style={{ marginTop: 16 }}>
        <section className="panel">
          <h3>Update status</h3>
          <form action={setOrderStatus} className="stack">
            <input type="hidden" name="ref" value={o.ref} />
            <select name="status" className="select" defaultValue={o.status}>
              {ORDER_STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
            </select>
            <textarea name="message" rows={2} className="textarea" placeholder="Optional message to the customer" />
            <label className="small"><input type="checkbox" name="notify" /> Email the customer</label>
            <button className="pill primary">Save status</button>
          </form>
        </section>
        <section className="panel">
          <h3>Activity & notes</h3>
          <pre className="log">{o.admin_note || "Nothing yet."}</pre>
          <form action={addOrderNote} className="row">
            <input type="hidden" name="ref" value={o.ref} />
            <input name="note" className="input" placeholder="Add a private note" style={{ flex: 1 }} />
            <button className="pill">Add</button>
          </form>
        </section>
        <section className="panel">
          <h3>Delete order</h3>
          <p className="small muted">Permanently deletes this order, its photos and its details. This can&apos;t be undone.</p>
          <form action={deleteOrder} className="row">
            <input type="hidden" name="ref" value={o.ref} />
            <input name="confirm" className="input" placeholder={`Type ${o.ref} to confirm`} style={{ flex: 1 }} />
            <button className="pill">Delete</button>
          </form>
        </section>
      </div>
    </>
  );
}
