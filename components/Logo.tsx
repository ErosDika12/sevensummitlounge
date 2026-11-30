/**
 * Interim mark drawn after the real logo (navy circle, thin white mountain-ridge line).
 * Replace with the client's vector file when it arrives (MISSING_CONTENT.md).
 */
export function LogoMark({ className, title }: { className?: string; title?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} role={title ? "img" : undefined} aria-hidden={title ? undefined : true}>
      {title ? <title>{title}</title> : null}
      <circle cx="32" cy="32" r="32" fill="#E8622C" />
      <path
        d="M10 40 L19 30 L23 34 L30 24 L35 30 L40 21 L46 31 L50 27 L55 36"
        fill="none"
        stroke="#14213A"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Seven-peak ridge used as a quiet line at the bottom of the hero. */
export function Ridge({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 1440 120" preserveAspectRatio="none" className={className} aria-hidden="true">
      <path
        d="M0 112 L150 70 L230 92 L360 46 L450 80 L560 30 L660 74 L760 52 L880 88 L990 40 L1080 70 L1180 8 L1290 64 L1440 96"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.25"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

/** Summit flag that draws itself once (reward on success screens). */
export function SummitFlag({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 120 120" className={`flagdraw ${className ?? ""}`} aria-hidden="true">
      <path className="flagdraw__ridge" d="M8 104 L40 64 L52 76 L64 52 L84 80 L112 104" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <path className="flagdraw__pole" d="M64 52 L64 14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path className="flagdraw__flag" d="M64 15 L88 22 L64 30" fill="none" stroke="var(--accent-soft)" strokeWidth="2" strokeLinejoin="round" />
    </svg>
  );
}
