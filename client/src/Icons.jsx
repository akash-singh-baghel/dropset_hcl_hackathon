// One stroke weight (1.5) and one size, drawn for this product.
const base = { width: 16, height: 16, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true };

export const CheckIcon = () => (
  <svg {...base}><path d="M3 8.5l3.2 3.2L13 4.8" /></svg>
);
export const ListIcon = () => (
  <svg {...base}><path d="M5.5 4.5h8M5.5 8h8M5.5 11.5h8M2.5 4.5h.01M2.5 8h.01M2.5 11.5h.01" /></svg>
);
export const ChevronIcon = () => (
  <svg {...base}><path d="M5 6.5l3 3 3-3" /></svg>
);

export const Mark = () => (
  <svg className="mark" width="28" height="28" viewBox="0 0 32 32" aria-hidden="true">
    <rect width="32" height="32" rx="8" fill="var(--accent)" />
    <path d="M9 16.5l4.5 4.5L23 11" fill="none" stroke="var(--on-accent)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

// Verdict glyphs are drawn, not filled: the ring and the mark both use pathLength=1 so CSS can draw them in.
const glyphPaths = {
  good: 'M10.5 18.5l5 5 10-11',
  warn: 'M18 10.5v9M18 25.2v.01',
  bad: 'M12.5 12.5l11 11M23.5 12.5l-11 11'
};
export const VerdictGlyph = ({ tone, pulse }) => (
  <svg className={`glyph glyph-${tone}`} width="36" height="36" viewBox="0 0 36 36" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    {pulse && <circle className="glyph-pulse" cx="18" cy="18" r="16" strokeWidth="1.5" />}
    <circle className="glyph-ring" cx="18" cy="18" r="16" pathLength="1" />
    <path className="glyph-mark" d={glyphPaths[tone]} pathLength="1" />
  </svg>
);
