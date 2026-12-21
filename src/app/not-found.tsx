import Link from "next/link";

export default function NotFound() {
  return (
    <main className="page-hero center" style={{ minHeight: "70vh", display: "grid", placeItems: "center" }}>
      <div className="narrow">
        <p className="script" style={{ fontSize: "3rem", margin: 0 }}>oops</p>
        <h1>This page isn&apos;t in the journal.</h1>
        <p className="lead">It may have moved, or never existed.</p>
        <Link href="/" className="btn btn-primary" style={{ marginTop: 20 }}>Back to the home page</Link>
      </div>
    </main>
  );
}
