import { useEffect, useMemo, useState } from 'react';
import { api } from './api.js';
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

function Field({ id, label, hint, error, children }) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {children}
      {hint && !error && <p className="hint" id={`${id}-hint`}>{hint}</p>}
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

  useEffect(() => { api.samples().then(setSamples).catch(() => setSamples([])); }, []);
  useEffect(() => {
    if (catalog && !form.schemeId) setForm((f) => ({ ...f, schemeId: catalog.schemes[0].id }));
  }, [catalog, form.schemeId]);

  const scheme = useMemo(() => catalog?.schemes.find((s) => s.id === form.schemeId), [catalog, form.schemeId]);
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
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
    } catch (err) {
      setResult(null);
      setErrors(err.fields);
      setFormError(err.message);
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
    setErrors({});
    setFormError(null);
    setResult(null);
  }

  const showCertDate = form.documents.includes('income_certificate');

  return (
    <>
      <header className="title-row">
        <div>
          <h1>Check an application</h1>
          <p className="lede">Find what would stop an application before it is submitted, so it is not rejected weeks later.</p>
        </div>
        <button className="btn btn-ghost" onClick={onOpenSaved} type="button">Saved applications</button>
      </header>

      <div className="samples" role="group" aria-label="Start from a sample applicant">
        <span className="samples-label">Try a sample</span>
        {samples.map((s) => (
          <button key={s.label} type="button" className="chip-btn" title={s.hint} onClick={() => loadSample(s)}>
            {s.label}
          </button>
        ))}
      </div>

      <div className="split">
        <form className="form" onSubmit={onCheck} noValidate aria-label="Application details">
          <section>
            <h2>Scheme</h2>
            <Field id="schemeId" label="Which scheme is this for?" hint={scheme?.summary} error={errors.schemeId}>
              <select {...aria('schemeId', true)} value={form.schemeId} onChange={set('schemeId')} disabled={!catalog}>
                {catalog?.schemes.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </Field>
          </section>

          <section>
            <h2>Applicant</h2>
            <div className="grid-2">
              <Field id="name" label="Full name" hint="Exactly as on the identity document" error={errors.name}>
                <input {...aria('name', true)} value={form.name} onChange={set('name')} autoComplete="off" />
              </Field>
              <Field id="nationalId" label="ID number" hint="12 digits" error={errors.nationalId}>
                <input {...aria('nationalId', true)} value={form.nationalId} onChange={set('nationalId')} inputMode="numeric" maxLength={14} autoComplete="off" className="num" />
              </Field>
              <Field id="dateOfBirth" label="Date of birth" error={errors.dateOfBirth}>
                <input {...aria('dateOfBirth')} type="date" value={form.dateOfBirth} onChange={set('dateOfBirth')} />
              </Field>
              <Field id="residencyYears" label="Years in the scheme area" hint={scheme && `${scheme.minResidencyYears} or more needed`} error={errors.residencyYears}>
                <input {...aria('residencyYears', true)} type="number" min="0" step="1" value={form.residencyYears} onChange={set('residencyYears')} className="num" />
              </Field>
              <Field id="annualIncome" label="Annual household income" hint={scheme && `Limit is ${new Intl.NumberFormat('en-IN').format(scheme.maxIncome)}`} error={errors.annualIncome}>
                <input {...aria('annualIncome', true)} type="number" min="0" step="1" value={form.annualIncome} onChange={set('annualIncome')} className="num" />
              </Field>
            </div>
          </section>

          <section>
            <h2>Documents in hand</h2>
            <fieldset className="docs" aria-describedby={errors.documents ? 'documents-error' : undefined}>
              <legend className="visually-hidden">Documents the applicant has</legend>
              {scheme?.requiredDocuments.map((docId) => (
                <label key={docId} className="check">
                  <input type="checkbox" checked={form.documents.includes(docId)} onChange={() => toggleDoc(docId)} />
                  <span>{catalog.documents[docId]}</span>
                </label>
              ))}
            </fieldset>
            {errors.documents && <p className="error" id="documents-error">{errors.documents}</p>}
            {showCertDate && (
              <Field id="incomeCertificateIssuedOn" label="Income certificate issue date" hint="The date printed on the certificate" error={errors.incomeCertificateIssuedOn}>
                <input {...aria('incomeCertificateIssuedOn', true)} type="date" value={form.incomeCertificateIssuedOn} onChange={set('incomeCertificateIssuedOn')} />
              </Field>
            )}
          </section>

          {formError && <p className="banner banner-bad" role="alert">{formError}</p>}
          <div className="form-actions">
            <button className="btn btn-primary" type="submit" disabled={checking || !catalog}>
              {checking ? 'Checking…' : 'Check application'}
            </button>
            <button className="btn btn-ghost" type="button" onClick={() => { setForm({ ...EMPTY, schemeId: form.schemeId }); setErrors({}); setFormError(null); setResult(null); }}>
              Clear
            </button>
          </div>
        </form>

        <ResultPanel
          result={result}
          catalog={catalog}
          scheme={scheme}
          checking={checking}
          submitting={submitting}
          submitError={submitError}
          onSubmit={onSubmitApplication}
        />
      </div>
    </>
  );
}
