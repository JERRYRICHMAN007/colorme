import Header from "@/components/Header";
import Footer from "@/components/Footer";
import SiteRuntime from "@/components/SiteRuntime";
import BackToTop from "@/components/BackToTop";
import { getContent } from "@/lib/content";

// Content is editable from the dashboard, so render on request.
export const dynamic = "force-dynamic";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const experiments = await getContent("experiments");
  return (
    <SiteRuntime experiments={experiments}>
      <Header />
      <main id="main">{children}</main>
      <Footer />
      <BackToTop />
    </SiteRuntime>
  );
}
