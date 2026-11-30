import { Fragment, useEffect, useState } from 'react';
import { api } from './api.js';
import { VERDICT, formatDate } from './format.js';
import { ChevronIcon } from './Icons.jsx';

export default function SavedScreen({ catalog }) {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState(null);
  const [open, setOpen] = useState(null);

  const load = () => {
    setError(null);
    api.applications().then(setRows).catch((e) => setError(e.message));
  };
  useEffect(load, []);

  const schemeName = (id) => catalog?.schemes.find((s) => s.id === id)?.name ?? id;

  return (
    <>
      <header className="title-row">
        <div>
          <h1>Saved applications</h1>
          <p className="lede">Every check is saved. Only applications that were ready could be submitted. Select a row to see what was found.</p>
        </div>
        <button className="btn btn-ghost" onClick={load} type="button">Refresh</button>
      </header>

      {error && <p className="banner banner-bad" role="alert">{error}</p>}
      {!rows && !error && (
        <div className="table-wrap" aria-busy="true">
          {[0, 1, 2].map((i) => <div key={i} className="skeleton skeleton-row" style={{ '--d': `${i * 80}ms` }} />)}
        </div>
      )}

      {rows && (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th scope="col">Applicant</th>
                <th scope="col">Scheme</th>
                <th scope="col">Result</th>
                <th scope="col">Status</th>
                <th scope="col" className="r">Checked</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((a, i) => {
                const isOpen = open === a.id;
                return (
                  <Fragment key={a.id}>
                    <tr className={`row${isOpen ? ' row-open' : ''}`} style={{ '--i': Math.min(i, 8) }}>
                      <td>
                        <button className="row-toggle" aria-expanded={isOpen} aria-controls={`detail-${a.id}`} onClick={() => setOpen(isOpen ? null : a.id)}>
                          <ChevronIcon />
                          <span>
                            <span className="cell-main">{a.applicant.name}</span>
                            <span className="cell-sub num">ID ending {a.applicant.idLast4}</span>
                          </span>
                        </button>
                      </td>
                      <td>{schemeName(a.schemeId)}</td>
                      <td><span className={`pill pill-${VERDICT[a.verdict].tone}`}>{VERDICT[a.verdict].label}</span></td>
                      <td>{a.status === 'submitted' ? 'Submitted' : <span className="muted">Not submitted</span>}</td>
                      <td className="r num">{formatDate(a.createdAt)}</td>
                    </tr>
                    <tr className="detail-row">
                      <td colSpan="5">
                        <div className="expand" data-open={isOpen} id={`detail-${a.id}`} role="region" aria-label={`Findings for ${a.applicant.name}`} inert={!isOpen ? '' : undefined}>
                          <div className="expand-inner">
                            {a.reasons.length === 0 ? (
                              <p className="detail-ok">No problems found. Every rule and document check passed.</p>
                            ) : (
                              <ul className="detail-list">
                                {a.reasons.map((r, k) => (
                                  <li key={`${r.code}-${k}`}>
                                    <span className="detail-found">{r.message}</span>
                                    <span className="detail-fix">{r.fix}</span>
                                  </li>
                                ))}
                              </ul>
                            )}
                          </div>
                        </div>
                      </td>
                    </tr>
                  </Fragment>
                );
              })}
              {rows.length === 0 && (
                <tr><td colSpan="5" className="empty-row">No applications checked yet. Check one and it appears here.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
