import { getPricing } from "@/lib/pricing-store";
import PricingForm from "./PricingForm";

export default async function PricingPage() {
  const p = await getPricing();
  return (
    <>
      <h1>Printing prices</h1>
      <p className="muted">These prices show on the Create Your Journal page, the Pricing page and in every order&apos;s estimate. Changes apply immediately. Orders already submitted keep the price they were given.</p>
      <PricingForm p={p} />
    </>
  );
}
