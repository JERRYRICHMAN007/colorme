import type { Metadata } from "next";
import LoginForm from "./LoginForm";
import "../admin.css";

export const metadata: Metadata = { title: "Founder sign in", robots: { index: false, follow: false } };

export default function LoginPage() {
  return (
    <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 20, background: "var(--cream)" }}>
      <div className="card" style={{ width: "min(420px, 100%)" }}>
        <p className="eyebrow">Colour My Story</p>
        <h1 style={{ fontSize: "2rem" }}>Founder dashboard</h1>
        <p className="muted small">Private area. Authorised administrators only.</p>
        <LoginForm />
      </div>
    </main>
  );
}
