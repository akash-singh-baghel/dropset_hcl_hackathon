import { VERDICT } from './format.js';
import { ChevronIcon } from './Icons.jsx';

function Reason({ reason, item }) {
  return (
    <li className={`reason reason-${reason.kind}`}>
      <p className="reason-found">{reason.message}</p>
      <p className="reason-fix">{reason.fix}</p>
      {item && item.text !== reason.fix && <p className="reason-words">{item.text}</p>}
      {item?.excerpt && (
        <details className="cite">
          <summary>
            <ChevronIcon />
            Policy {item.clauseId}
          </summary>
          <blockquote>{item.excerpt}</blockquote>
        </details>
      )}
    </li>
  );
}

export default function ResultPanel({ result, catalog, scheme: picked, checking, submitting, submitError, onSubmit }) {
  if (!result) {
    return (
      <aside className="result result-empty" aria-live="polite">
        <h2>{checking ? 'Checking…' : 'No result yet'}</h2>
        <p>{checking ? 'Applying the scheme rules.' : 'Fill in the form, or pick a sample, then check the application. The result and what to fix appear here.'}</p>
        {picked && catalog && (
          <div className="rules">
            <h3>{picked.name} rules</h3>
            <dl>
              <dt>Age</dt>
              <dd className="num">{picked.maxAge ? `${picked.minAge} to ${picked.maxAge}` : `${picked.minAge} or over`}</dd>
              <dt>Income</dt>
              <dd className="num">Up to {new Intl.NumberFormat('en-IN').format(picked.maxIncome)} a year</dd>
              <dt>Residency</dt>
              <dd className="num">{picked.minResidencyYears} years or more</dd>
              <dt>Documents</dt>
              <dd>{picked.requiredDocuments.map((d) => catalog.documents[d]).join(', ')}</dd>
            </dl>
          </div>
        )}
      </aside>
    );
  }

  const v = VERDICT[result.verdict];
  const scheme = catalog?.schemes.find((s) => s.id === result.schemeId);
  const items = new Map(result.explanation.items.map((i) => [i.code, i]));
  const submitted = result.status === 'submitted';
  const fixCount = result.reasons.length;

  return (
    <aside className="result" aria-live="polite" key={result.id + result.status}>
      <h2 className={`verdict verdict-${v.tone}`}>{submitted ? 'Submitted' : v.label}</h2>
      <p className="result-summary">
        {submitted
          ? 'The application has been sent. It is saved with the status Submitted.'
          : result.explanation.summary}
      </p>
      <p className="result-scheme">{scheme?.name} · {result.applicant.name}</p>

      {fixCount > 0 && (
        <>
          <h3>{result.verdict === 'ineligible' ? 'Why it does not qualify' : `${fixCount} ${fixCount === 1 ? 'thing' : 'things'} to fix`}</h3>
          <ol className="reasons">
            {result.reasons.map((r, i) => <Reason key={`${r.code}-${r.docId ?? i}`} reason={r} item={items.get(r.code)} />)}
          </ol>
        </>
      )}

      {result.verdict === 'ready' && !submitted && (
        <div className="result-actions">
          <button className="btn btn-primary" onClick={onSubmit} disabled={submitting}>
            {submitting ? 'Submitting…' : 'Submit application'}
          </button>
        </div>
      )}
      {submitError && <p className="banner banner-bad" role="alert">{submitError}</p>}

      <p className="result-foot">
        {result.explanation.mode === 'ai' ? 'Wording by an AI model. The result comes from the rules, not the model.' : 'Template wording. The result comes from the rules.'}
        {result.explanation.fallbackReason && <> The AI wording was rejected ({result.explanation.fallbackReason}).</>}
      </p>
    </aside>
  );
}
