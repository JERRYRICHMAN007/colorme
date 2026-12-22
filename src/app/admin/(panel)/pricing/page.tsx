import { getPricing } from "@/lib/pricing-store";
import PricingForm from "./PricingForm";

export default async function PricingPage() {
  const p = await getPricing();
  return (
    <>
      <h1>Printing prices</h1>
      <p className="muted">Shown on the website and in every order. Sent orders keep their price.</p>
      <PricingForm p={p} />
    </>
  );
}
