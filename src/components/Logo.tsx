/**
 * The Color Me wordmark, drawn as type (not a picture), so it is crisp at any size
 * and works on light or dark backgrounds. Colours follow the original artwork:
 * C pink · o yellow · l green · o blue · r violet · Me ink.
 */
export default function Logo({ tone = "light", className = "" }: { tone?: "light" | "dark"; className?: string }) {
  return (
    <span className={`logo logo-${tone} ${className}`} role="img" aria-label="Color Me">
      <span className="logo-word" aria-hidden="true">
        <i className="l1">C</i>
        <i className="l2">o</i>
        <i className="l3">l</i>
        <i className="l4">o</i>
        <i className="l5">r</i>
        <b>Me</b>
      </span>
      <svg className="logo-heart" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 21C5 16 2 12.5 2 8.6 2 5.5 4.4 3 7.4 3c1.9 0 3.6 1 4.6 2.6C13 4 14.7 3 16.6 3 19.6 3 22 5.5 22 8.6c0 3.9-3 7.4-10 12.4Z" />
      </svg>
      <svg className="logo-swoosh" viewBox="0 0 200 16" preserveAspectRatio="none" aria-hidden="true">
        <path d="M2 11 C 60 2, 140 2, 198 7 C 140 6, 70 8, 2 14 Z" />
      </svg>
    </span>
  );
}
