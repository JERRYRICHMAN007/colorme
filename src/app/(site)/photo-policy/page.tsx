import type { Metadata } from "next";
import { getContent } from "@/lib/content";

export const metadata: Metadata = { title: "Photo & Data Policy", description: "How Colour My Story handles your personal photographs and journal content." };

export default function PhotoPolicyPage() {
  const site = getContent("site");
  return (
    <section className="page-hero">
      <div className="narrow prose">
        <p className="eyebrow">Legal</p>
        <h1>Photo &amp; Data-Handling Policy</h1>
        <p className="muted">Last updated: [DATE]</p>
        <div className="callout">Your photographs and reflections are personal. Our rule is simple: we only use them to make your journal, we protect them while we do, and we delete them when we&apos;re done.</div>

        <h2>1. The website preview</h2>
        <p>The &ldquo;See yourself as a sketch&rdquo; preview processes your photo <strong>inside your own browser</strong>. The photo is not uploaded, stored, logged or seen by us. Closing the page or pressing &ldquo;Clear photo&rdquo; discards it. We only record that the preview was used, never the image.</p>
        <p>You don&apos;t need to share any photo to explore the website.</p>

        <h2>2. Photos for orders (when sales open)</h2>
        <ul>
          <li><strong>Explicit consent:</strong> you&apos;ll be asked to confirm you own the photos or have permission from everyone pictured.</li>
          <li><strong>Purpose only:</strong> photos are used only to create the sketches for your journal.</li>
          <li><strong>Approval:</strong> you&apos;ll see your sketches before printing.</li>
          <li><strong>Secure transfer and storage:</strong> photos are sent over encrypted connections and kept in private, access-controlled storage, never in a public folder.</li>
          <li><strong>Deletion:</strong> original photos are deleted within 30 days after your order is delivered, unless you ask us to keep them for a re-order. Sketches are deleted on the same schedule unless you request otherwise.</li>
          <li><strong>Never public:</strong> we will never use your photos, sketches or journal in marketing without your separate, written permission.</li>
          <li><strong>No AI training:</strong> your photos will not be used to train any machine-learning model.</li>
        </ul>

        <h2>3. Children</h2>
        <p>Photos of children may only be provided by a parent or guardian.</p>

        <h2>4. Your journal entries</h2>
        <p>What you write in your printed journal belongs to you and never passes through us. Any digital edition will be designed so your entries stay on your own device unless you choose otherwise.</p>

        <h2>5. Requests</h2>
        <p>To ask us to delete photos or any data early, email <a href={`mailto:${site.contactEmail}`}>{site.contactEmail}</a>. We&apos;ll confirm when it&apos;s done.</p>
      </div>
    </section>
  );
}
