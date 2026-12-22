import type { Metadata } from "next";
import LoginForm from "./LoginForm";
import "../admin.css";

export const metadata: Metadata = { title: "Founder sign in", robots: { index: false, follow: false } };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ expired?: string; idle?: string }> }) {
  const sp = await searchParams;
  return (
    <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 20, background: "var(--cream)" }}>
      <div className="card" style={{ width: "min(420px, 100%)" }}>
        <p className="eyebrow">Color Me</p>
        <h1 style={{ fontSize: "2rem" }}>Founder dashboard</h1>
        <p className="muted small">Private area. Authorised administrators only.</p>
        {(sp.idle || sp.expired) && (
          <p className="alert" role="status" style={{ marginTop: 12 }}>
            {sp.idle ? "You were signed out after 30 minutes without activity, to keep the dashboard safe." : "Your session ended. Please sign in again."}
          </p>
        )}
        <LoginForm />
      </div>
    </main>
  );
}
