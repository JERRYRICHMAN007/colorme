import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { requireAdmin } from "@/lib/security";
import { getOrder, getPhotos } from "@/lib/orders-server";
import { EMPTY_DETAILS, type OrderDetails } from "@/lib/orders";
import ProofJournal from "./ProofJournal";

export const metadata: Metadata = { title: "Journal proof", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

/** Print-ready proof of a customer's journal: what the PDF generator prints. */
export default async function Proof({ params, searchParams }: { params: Promise<{ ref: string }>; searchParams: Promise<Record<string, string>> }) {
  if (!(await requireAdmin())) redirect("/admin/login");
  const { ref } = await params;
  const sp = await searchParams;
  const order = await getOrder(ref);
  if (!order) notFound();
  const photos = await getPhotos(order.id);
  let details: OrderDetails = EMPTY_DETAILS;
  try {
    details = { ...EMPTY_DETAILS, ...JSON.parse(order.details) };
  } catch {}
  return (
    <ProofJournal
      ref_={order.ref}
      kind={order.kind}
      details={details}
      photos={photos.map((p) => ({
        src: `/api/admin/orders/${order.ref}/photo/${p.id}`,
        art: p.art_status === "done" && p.art_url ? `/api/admin/orders/${order.ref}/photo/${p.id}?art=1&v=${encodeURIComponent(p.art_updated_at || "")}` : null,
        person: p.person,
      }))}
      pdf={sp.pdf === "1"}
      initialColoured={sp.coloured === "1"}
    />
  );
}
