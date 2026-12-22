/** Shown instantly while an admin page loads its data. */
export default function Loading() {
  return (
    <div className="admin-loading" aria-busy="true" aria-live="polite">
      <span className="sr-only">Loading…</span>
      <div className="sk sk-title" />
      <div className="sk sk-line" />
      <div className="sk-row">
        <div className="sk sk-card" />
        <div className="sk sk-card" />
        <div className="sk sk-card" />
      </div>
      <div className="sk sk-panel" />
    </div>
  );
}
