import { useEffect, useState } from 'react';
import { api } from './api.js';
import { VERDICT, formatDate } from './format.js';

export default function SavedScreen({ catalog }) {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState(null);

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
          <p className="lede">Every check is saved. Only applications that were ready could be submitted.</p>
        </div>
        <button className="btn btn-ghost" onClick={load} type="button">Refresh</button>
      </header>

      {error && <p className="banner banner-bad" role="alert">{error}</p>}
      {!rows && !error && <p className="muted">Loading…</p>}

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
              {rows.map((a) => (
                <tr key={a.id}>
                  <td>
                    <div className="cell-main">{a.applicant.name}</div>
                    <div className="cell-sub num">ID ending {a.applicant.idLast4}</div>
                  </td>
                  <td>{schemeName(a.schemeId)}</td>
                  <td><span className={`pill pill-${VERDICT[a.verdict].tone}`}>{VERDICT[a.verdict].label}</span></td>
                  <td>{a.status === 'submitted' ? 'Submitted' : <span className="muted">Not submitted</span>}</td>
                  <td className="r num">{formatDate(a.createdAt)}</td>
                </tr>
              ))}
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
