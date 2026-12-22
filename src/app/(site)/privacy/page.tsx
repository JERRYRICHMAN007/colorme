import type { Metadata } from "next";
import Link from "next/link";
import { getContent } from "@/lib/content";

export const metadata: Metadata = { title: "Privacy Policy", description: "How Color Me collects, uses and protects your personal information." };

export default async function PrivacyPage() {
  const site = await getContent("site");
  return (
    <section className="page-hero">
      <div className="narrow prose">
        <p className="eyebrow">Legal</p>
        <h1>Privacy Policy</h1>
        <p className="muted">Last updated: [DATE]. This is a working policy for our pre-launch research website and should be reviewed by a qualified adviser before sales begin.</p>

        <div className="callout">
          <strong>In short:</strong> we collect only what we need to learn whether people want this journal and to keep you informed if you ask us to. We don&apos;t sell
          your data, we don&apos;t use advertising trackers, and you can ask us to delete your information at any time.
        </div>

        <h2>Who we are</h2>
        <p>
          {site.brandName} (&ldquo;we&rdquo;, &ldquo;us&rdquo;) is a personalised journal brand in development, based in {site.location}. We are the data controller
          for information collected on this website. Contact: <a href={`mailto:${site.contactEmail}`}>{site.contactEmail}</a>. [Registered business name and
          address: to be added. Data Protection Commission registration number: to be added.]
        </p>

        <h2>What we collect, and why</h2>
        <h3>Survey answers</h3>
        <p>Your answers about journaling habits, preferences and pricing, plus the country you select. The survey is anonymous unless you separately join early access. <em>Purpose:</em> market research to decide what to make.</p>
        <h3>Early-access registration</h3>
        <p>First name, email, country, preferred format and purchase interest. <em>Purpose:</em> to keep a list of people interested in the product and, <strong>only if you tick the box</strong>, to email you launch announcements. We record when and how you gave consent.</p>
        <h3>Feedback</h3>
        <p>Your comments, an optional display name and country. Feedback is private unless you tick the box allowing us to show it publicly. Public feedback is reviewed before it appears.</p>
        <h3>Contact messages</h3>
        <p>Your name, email and message, used only to reply to you.</p>
        <h3>Anonymous usage statistics</h3>
        <p>
          We count page visits and interactions (for example &ldquo;survey started&rdquo; or &ldquo;sample page viewed&rdquo;) using our own first-party analytics. To count unique
          visitors, our server creates a one-way code from your connection details that <strong>changes every day</strong> and cannot be turned back into
          your IP address. We do not store IP addresses. We store which version of a page you saw (for A/B tests) and research prices you were shown
          on your device so you see a consistent experience.
        </p>
        <h3 id="cookies">Cookies</h3>
        <p>We only use our own cookies. No advertising cookies, and none from other companies.</p>
        <ul>
          <li><strong>cm_consent</strong>: remembers whether you accepted or declined cookies (1 year).</li>
          <li><strong>cm_vid</strong>: a random anonymous ID, set only if you click &ldquo;Accept&rdquo;, so we can count returning visitors (1 year). Declining removes it.</li>
          <li><strong>cm_customer</strong>: keeps you signed in to your account, if you have one (30 days). Needed for the site to work.</li>
        </ul>
        <p>You can change your choice any time with &ldquo;Cookie settings&rdquo; at the bottom of every page.</p>
        <h3>Photos</h3>
        <p>
          You don&apos;t need to share any photo to browse the site. Photos are only uploaded when you book a journal. See our <Link href="/photo-policy">Photo &amp; Data Policy</Link> for how we handle them.
        </p>

        <h2>What we don&apos;t do</h2>
        <ul>
          <li>We don&apos;t sell or rent your personal information.</li>
          <li>We don&apos;t use advertising cookies, third-party cookies or tracking pixels.</li>
          <li>We don&apos;t ask for sensitive information (such as ID numbers or financial details) for research.</li>
          <li>We don&apos;t publish private survey answers, journal entries or photos.</li>
        </ul>

        <h2>How long we keep it</h2>
        <ul>
          <li>Survey answers and anonymous statistics: up to 24 months, then deleted or fully aggregated.</li>
          <li>Early-access details: until you unsubscribe or ask us to delete them, or 24 months after launch at the latest.</li>
          <li>Contact messages: up to 12 months after the conversation ends.</li>
        </ul>

        <h2>Who can see it</h2>
        <p>Only the founder (and any team member who needs it, under confidentiality) through a password-protected dashboard. Our hosting provider stores the data on our behalf. If we later use an email service to send launch announcements, we will only share the emails of people who opted in.</p>

        <h2>Your rights</h2>
        <p>
          Under Ghana&apos;s Data Protection Act, 2012 (Act 843), and similar laws elsewhere, you can ask to access, correct or delete your personal data, object to its use, and
          withdraw consent at any time. Every launch email includes an unsubscribe link. To make a request, <Link href="/contact">contact us</Link> and choose
          &ldquo;Privacy or data request&rdquo;. You may also complain to Ghana&apos;s Data Protection Commission.
        </p>

        <h2>Security</h2>
        <p>Data is sent over encrypted connections (HTTPS), stored on secured servers, backed up regularly, and the admin dashboard is protected by a strong password and signed, time-limited sessions.</p>

        <h2>Changes</h2>
        <p>If we change this policy in a meaningful way, we&apos;ll update the date above and, where appropriate, let early-access members know.</p>
      </div>
    </section>
  );
}
