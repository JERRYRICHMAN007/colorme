import type { Metadata } from "next";
import Link from "next/link";
import AccountForms from "@/components/account/AccountForms";
import ProfileForm from "@/components/account/ProfileForm";
import { currentCustomer, ordersOf } from "@/lib/customers";
import { STATUS_LABEL, ghs, statusTag } from "@/lib/orders";

export const metadata: Metadata = {
  title: "My account",
  description: "Sign in or create your Color Me account to order a personalised journal and follow your orders.",
  robots: { index: false },
};
export const dynamic = "force-dynamic";

const BADGE: Record<string, string> = { pending: "badge-in-development", approved: "badge-confirmed", spam: "badge-concept" };

/** Only allow redirects back into this site. */
const safeNext = (v: string | undefined) => (v && v.startsWith("/") && !v.startsWith("//") ? v : "/account");

export default async function AccountPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const me = await currentCustomer();
  const next = safeNext(sp.next);

  if (!me) {
    const forOrder = next.startsWith("/create");
    return (
      <section className="page-hero">
        <div className="container account-layout">
          <div className="account-intro">
            <p className="eyebrow">{forOrder ? "One quick step" : "Your account"}</p>
            <h1>{forOrder ? "Create your account to start your journal." : "Sign in to Color Me."}</h1>
            <p className="lead">
              {forOrder
                ? "We make every journal by hand for a real person, so we need to know who you are and how to reach you for delivery. It takes under a minute."
                : "Follow your orders, keep your delivery details and order again in a few taps."}
            </p>
          </div>
          <div className="account-form"><AccountForms next={next} initial={sp.tab === "login" ? "login" : "signup"} /></div>
          <ul className="account-perks">
              <li><b>Track every order</b>: see when it is reviewed, printed and on its way.</li>
              <li><b>Delivery details saved</b>: we fill them in for you each time.</li>
              <li><b>Your draft is kept</b>: photos and story stay on this device while you finish.</li>
              <li><b>Private</b>: we only use your details to make and deliver your journal.</li>
          </ul>
        </div>
      </section>
    );
  }

  const orders = await ordersOf(me.id);
  const first = me.name.split(" ")[0];
  return (
    <section className="page-hero">
      <div className="container">
        <div className="row" style={{ justifyContent: "space-between", alignItems: "flex-end", gap: 16 }}>
          <div>
            <p className="eyebrow">My account</p>
            <h1 style={{ marginBottom: 6 }}>Hello, {first}.</h1>
            <p className="muted" style={{ margin: 0 }}>{me.email}</p>
          </div>
          <div className="row" style={{ gap: 10 }}>
            <Link href="/create" className="btn btn-primary">Create a journal</Link>
            <form action="/api/account/logout" method="post"><button className="btn btn-ghost">Sign out</button></form>
          </div>
        </div>

        <div className="grid-2" style={{ alignItems: "start", marginTop: 28 }}>
          <div className="card">
            <h2 className="h3" style={{ marginTop: 0 }}>My orders</h2>
            {orders.length === 0 ? (
              <p className="muted">No orders yet. <Link href="/create">Start your first journal</Link>.</p>
            ) : (
              <ul className="account-orders">
                {orders.map((o) => (
                  <li key={o.ref}>
                    <Link href={`/order/${o.ref}?t=${o.access_token}`}>
                      <span>
                        <b>{o.ref}</b> · {o.kind === "couple" ? "Couple" : "Individual"} journal{o.quantity > 1 ? ` × ${o.quantity}` : ""}
                        <br />
                        <span className="small muted">{new Date(o.created_at.replace(" ", "T") + "Z").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}{o.total_price !== null ? ` · ${ghs(o.total_price)}` : ""}</span>
                      </span>
                      <span className={`badge ${BADGE[statusTag(o.status)] || "badge-concept"}`}>{STATUS_LABEL[o.status as keyof typeof STATUS_LABEL] || o.status}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div>
            <ProfileForm
              initial={{ name: me.name, email: me.email, phone: me.phone, whatsapp: !!me.whatsapp, city: me.city || "", address: me.address || "", gps: me.gps || "" }}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
