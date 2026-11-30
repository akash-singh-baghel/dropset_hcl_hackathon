import { useEffect, useMemo, useState } from 'react';
import { api } from './api.js';
import { liveChecks } from './format.js';
import LiveRules from './LiveRules.jsx';
import ResultPanel from './ResultPanel.jsx';

const EMPTY = {
  schemeId: '', name: '', nationalId: '', dateOfBirth: '', annualIncome: '',
  residencyYears: '', documents: [], incomeCertificateIssuedOn: ''
};

// The form holds strings; the API wants numbers. Empty strings become undefined so the server says "Required".
const toPayload = (f) => ({
  schemeId: f.schemeId,
  name: f.name,
  nationalId: f.nationalId,
  dateOfBirth: f.dateOfBirth || undefined,
  annualIncome: f.annualIncome === '' ? undefined : Number(f.annualIncome),
  residencyYears: f.residencyYears === '' ? undefined : Number(f.residencyYears),
  documents: f.documents,
  incomeCertificateIssuedOn: f.documents.includes('income_certificate') && f.incomeCertificateIssuedOn ? f.incomeCertificateIssuedOn : null
});

const fromSample = (a) => ({
  ...a,
  annualIncome: String(a.annualIncome),
  residencyYears: String(a.residencyYears),
  incomeCertificateIssuedOn: a.incomeCertificateIssuedOn ?? ''
});

const STAGES = ['Fill in the details', 'Rules decide', 'Plain words explain'];

function Field({ id, label, hint, error, live, children }) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {children}
      {live && !error && <p className={`hint hint-live hint-${live.state}`} key={live.text}>{live.text}</p>}
      {hint && !error && !live && <p className="hint" id={`${id}-hint`}>{hint}</p>}
      {error && <p className="error" id={`${id}-error`}>{error}</p>}
    </div>
  );
}

export default function CheckScreen({ catalog, onOpenSaved }) {
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [samples, setSamples] = useState([]);
  const [checking, setChecking] = useState(false);
  const [result, setResult] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const [flash, setFlash] = useState(0);

  useEffect(() => { api.samples().then(setSamples).catch(() => setSamples([])); }, []);
  useEffect(() => {
    if (catalog && !form.schemeId) setForm((f) => ({ ...f, schemeId: catalog.schemes[0].id }));
  }, [catalog, form.schemeId]);

  const scheme = useMemo(() => catalog?.schemes.find((s) => s.id === form.schemeId), [catalog, form.schemeId]);
  const rows = useMemo(() => liveChecks(scheme, form, catalog?.documents ?? {}), [scheme, form, catalog]);
  const live = Object.fromEntries(rows.map((r) => [r.id, r]));

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const setValue = (key, value) => setForm((f) => ({ ...f, [key]: String(value) }));
  const aria = (key, hint) => ({
    id: key,
    'aria-invalid': errors[key] ? true : undefined,
    'aria-describedby': errors[key] ? `${key}-error` : hint ? `${key}-hint` : undefined
  });

  const toggleDoc = (docId) =>
    setForm((f) => ({
      ...f,
      documents: f.documents.includes(docId) ? f.documents.filter((d) => d !== docId) : [...f.documents, docId]
    }));

  async function onCheck(e) {
    e.preventDefault();
    setChecking(true);
    setErrors({});
    setFormError(null);
    setSubmitError(null);
    try {
      setResult(await api.check(toPayload(form)));
      // Below 1180px the result sits under the form, so bring it into view.
      if (window.matchMedia('(max-width: 1180px)').matches) {
        requestAnimationFrame(() => document.getElementById('result-area')?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }));
      }
    } catch (err) {
      setResult(null);
      setErrors(err.fields);
      setFormError(err.message);
      // Take the person to the first problem instead of leaving it off screen.
      requestAnimationFrame(() => document.querySelector('[aria-invalid="true"]')?.focus());
    } finally {
      setChecking(false);
    }
  }

  async function onSubmitApplication() {
    setSubmitting(true);
    setSubmitError(null);
    try {
      setResult(await api.submit(result.id));
    } catch (err) {
      setSubmitError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  function loadSample(sample) {
    setForm(fromSample(sample.application));
    setFlash((n) => n + 1);
    setErrors({});
    setFormError(null);
    setResult(null);
  }

  const showCertDate = form.documents.includes('income_certificate');
  const steps = [
    form.name.trim().length >= 2,
    /^\d{12}$/.test(form.nationalId),
    Boolean(form.dateOfBirth),
    form.residencyYears !== '',
    form.annualIncome !== '',
    form.documents.length > 0,
    ...(showCertDate ? [Boolean(form.incomeCertificateIssuedOn)] : [])
  ];
  const done = steps.filter(Boolean).length;
  const stage = result ? 3 : checking ? 1 : 0;

  // Companion controls for income and residency
  const sliderMax = scheme ? Math.ceil((scheme.maxIncome * 2) / 10000) * 10000 : 100000;
  const incomeNum = form.annualIncome === '' ? 0 : Number(form.annualIncome);
  const over = scheme && form.annualIncome !== '' && incomeNum > scheme.maxIncome;
  const years = form.residencyYears === '' ? 0 : Number(form.residencyYears);
  const hint = (r) => (r && r.state !== 'idle' ? { state: r.state, text: r.state === 'ok' ? `${r.found}. Meets the rule.` : `${r.found}. Needs ${r.need.toLowerCase()}.` } : null);

  return (
    <>
      <header className="hero">
        <div className="hero-copy">
          <h1>Check an application</h1>
          <p className="lede">Find what would stop an application before it is submitted, so it is not rejected weeks later.</p>
          <div className="samples" role="group" aria-label="Start from a sample applicant">
            <span className="samples-label">Try a sample</span>
            {samples.map((s) => (
              <button key={s.label} type="button" className="chip-btn" title={s.hint} onClick={() => loadSample(s)}>
                {s.label}
              </button>
            ))}
          </div>
        </div>
        <ol className="tracker" aria-label="How a check works">
          {STAGES.map((label, i) => (
            <li key={label} className="tracker-step" data-state={i < stage ? 'done' : i === stage ? 'active' : 'todo'}>
              <span className="tracker-node" aria-hidden="true" />
              <span className="tracker-label">{label}</span>
            </li>
          ))}
        </ol>
      </header>

      <div className="split">
        <form className="form" onSubmit={onCheck} noValidate aria-label="Application details">
          <div className="progress" role="group" aria-label="Form progress">
            <div className="progress-text num">
              <span>{done} of {steps.length} details filled in</span>
              {done === steps.length && <span className="progress-ready">Ready to check</span>}
            </div>
            <div className="progress-track" role="progressbar" aria-valuemin="0" aria-valuemax={steps.length} aria-valuenow={done}>
              <div className="progress-fill" style={{ transform: `scaleX(${done / steps.length})` }} />
            </div>
          </div>

          <section>
            <h2>Scheme</h2>
            <div className="tiles" role="radiogroup" aria-label="Which scheme is this for?">
              {catalog?.schemes.map((s) => (
                <button
                  key={s.id} type="button" role="radio" aria-checked={s.id === form.schemeId}
                  className="tile" onClick={() => setForm((f) => ({ ...f, schemeId: s.id }))}
                >
                  <span className="tile-name">{s.name}</span>
                  <span className="tile-sub">{s.summary}</span>
                </button>
              ))}
            </div>
            {errors.schemeId && <p className="error">{errors.schemeId}</p>}
          </section>

          <section key={`a${flash}`} className={flash ? 'flash' : undefined}>
            <h2>Applicant</h2>
            <div className="grid-2">
              <Field id="name" label="Full name" hint="Exactly as on the identity document" error={errors.name}>
                <input {...aria('name', true)} value={form.name} onChange={set('name')} autoComplete="off" />
              </Field>
              <Field id="nationalId" label="ID number" hint="12 digits" error={errors.nationalId}>
                <input {...aria('nationalId', true)} value={form.nationalId} onChange={set('nationalId')} inputMode="numeric" maxLength={14} autoComplete="off" className="num" />
              </Field>
              <Field id="dateOfBirth" label="Date of birth" error={errors.dateOfBirth} live={hint(live.age)}>
                <input {...aria('dateOfBirth')} type="date" value={form.dateOfBirth} onChange={set('dateOfBirth')} />
              </Field>
              <Field id="residencyYears" label="Years in the scheme area" hint={scheme && `${scheme.minResidencyYears} or more needed`} error={errors.residencyYears} live={hint(live.residency)}>
                <div className="stepper">
                  <button type="button" className="step-btn" aria-label="One year less" disabled={years <= 0} onClick={() => setValue('residencyYears', Math.max(0, years - 1))}>
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M3.5 8h9" /></svg>
                  </button>
                  <input {...aria('residencyYears', true)} type="number" min="0" step="1" value={form.residencyYears} onChange={set('residencyYears')} className="num" />
                  <button type="button" className="step-btn" aria-label="One year more" onClick={() => setValue('residencyYears', years + 1)}>
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M3.5 8h9M8 3.5v9" /></svg>
                  </button>
                </div>
              </Field>
              <div className="field field-wide">
                <label htmlFor="annualIncome">Annual household income</label>
                <input {...aria('annualIncome', true)} type="number" min="0" step="1" value={form.annualIncome} onChange={set('annualIncome')} className="num" />
                <div className="slider" data-over={over || undefined}>
                  <div className="slider-track"><div className="slider-fill" style={{ transform: `scaleX(${Math.min(incomeNum / sliderMax, 1)})` }} /></div>
                  {scheme && <span className="slider-limit" style={{ left: `${(scheme.maxIncome / sliderMax) * 100}%` }} aria-hidden="true"><span>Limit {new Intl.NumberFormat('en-IN').format(scheme.maxIncome)}</span></span>}
                  <input type="range" min="0" max={sliderMax} step="1000" value={Math.min(incomeNum, sliderMax)} onChange={(e) => setValue('annualIncome', e.target.value)} aria-label="Adjust annual household income" tabIndex={-1} />
                </div>
                {errors.annualIncome ? <p className="error" id="annualIncome-error">{errors.annualIncome}</p>
                  : live.income?.state !== 'idle' && live.income ? <p className={`hint hint-live hint-${live.income.state}`} key={live.income.state}>{live.income.state === 'ok' ? 'Within the income limit.' : `Above the limit of ${new Intl.NumberFormat('en-IN').format(scheme.maxIncome)}.`}</p>
                  : <p className="hint">Drag the bar or type the amount</p>}
              </div>
            </div>
          </section>

          <section key={`d${flash}`} className={flash ? 'flash' : undefined}>
            <h2>Documents in hand</h2>
            <fieldset className="docs" aria-describedby={errors.documents ? 'documents-error' : undefined}>
              <legend className="visually-hidden">Documents the applicant has</legend>
              {scheme?.requiredDocuments.map((docId) => (
                <label key={docId} className="check">
                  <input type="checkbox" checked={form.documents.includes(docId)} onChange={() => toggleDoc(docId)} />
                  <svg className="check-box" width="22" height="22" viewBox="0 0 20 20" aria-hidden="true" fill="none" strokeLinecap="round" strokeLinejoin="round">
                    <rect className="check-frame" x="1" y="1" width="18" height="18" rx="5" />
                    <path className="check-tick" d="M5.5 10.5l3 3 6-7" pathLength="1" />
                  </svg>
                  <span>{catalog.documents[docId]}</span>
                </label>
              ))}
            </fieldset>
            {errors.documents && <p className="error" id="documents-error">{errors.documents}</p>}
            {showCertDate && (
              <Field id="incomeCertificateIssuedOn" label="Income certificate issue date" hint="The date printed on the certificate" error={errors.incomeCertificateIssuedOn} live={hint(live.cert)}>
                <input {...aria('incomeCertificateIssuedOn', true)} type="date" value={form.incomeCertificateIssuedOn} onChange={set('incomeCertificateIssuedOn')} />
              </Field>
            )}
          </section>

          {formError && <p className="banner banner-bad" role="alert">{formError}</p>}
          <div className="form-actions">
            <button className="btn btn-primary" type="submit" disabled={checking || !catalog}>
              {checking && <span className="spinner" aria-hidden="true" />}
              {checking ? 'Checking' : 'Check application'}
            </button>
            <button className="btn btn-ghost" type="button" onClick={() => { setForm({ ...EMPTY, schemeId: form.schemeId }); setErrors({}); setFormError(null); setResult(null); }}>
              Clear
            </button>
            <button className="btn btn-quiet" type="button" onClick={onOpenSaved}>Saved applications</button>
          </div>
        </form>

        <div className="side" id="result-area">
          <ResultPanel
            result={result}
            catalog={catalog}
            checking={checking}
            submitting={submitting}
            submitError={submitError}
            onSubmit={onSubmitApplication}
          />
          <LiveRules scheme={scheme} rows={rows} />
        </div>
      </div>
    </>
  );
}
