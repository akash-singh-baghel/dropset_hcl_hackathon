// Rules at a glance. Each row flips as the form is filled in, so the applicant sees problems while typing.
const MARKS = {
  idle: <circle cx="10" cy="10" r="3" />,
  ok: <path d="M5.5 10.5l3 3 6-7" />,
  fail: <path d="M6.5 6.5l7 7M13.5 6.5l-7 7" />,
  warn: <path d="M6 10h8" />
};

export default function LiveRules({ scheme, rows }) {
  if (!scheme) return null;
  return (
    <section className="live" aria-label={`${scheme.name} rules at a glance`}>
      <h2>{scheme.name}: rules at a glance</h2>
      <ul>
        {rows.map((r) => (
          <li key={r.id} className="live-row" data-state={r.state}>
            <svg className="live-mark" width="22" height="22" viewBox="0 0 20 20" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <g key={r.state} className="live-mark-in">{MARKS[r.state]}</g>
            </svg>
            <div>
              <div className="live-label">{r.label}</div>
              <div className="live-need">{r.need}</div>
              {r.found && <div className="live-found num">{r.found}</div>}
            </div>
          </li>
        ))}
      </ul>
      <p className="live-note">Quick hints as you type. The full check also looks the person up in the identity registry.</p>
    </section>
  );
}
