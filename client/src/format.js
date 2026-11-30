const date = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
const money = new Intl.NumberFormat('en-IN');

export const formatDate = (iso) => date.format(new Date(iso));
export const formatMoney = (n) => money.format(n);

export const VERDICT = {
  ready: { label: 'Ready to submit', tone: 'good' },
  not_ready: { label: 'Not ready yet', tone: 'warn' },
  ineligible: { label: 'Not eligible', tone: 'bad' }
};

const MS_PER_DAY = 86_400_000;

/** Age on a given day, counting a birthday only once it has happened. */
export function ageOn(iso, now = new Date()) {
  const dob = new Date(`${iso}T00:00:00Z`);
  let age = now.getUTCFullYear() - dob.getUTCFullYear();
  const before = now.getUTCMonth() < dob.getUTCMonth() || (now.getUTCMonth() === dob.getUTCMonth() && now.getUTCDate() < dob.getUTCDate());
  return before ? age - 1 : age;
}

export const daysSince = (iso, now = new Date()) => Math.floor((now - new Date(`${iso}T00:00:00Z`)) / MS_PER_DAY);

/**
 * Quick hints while typing, from the same scheme limits the server uses. They are only hints:
 * the server's rules engine still decides, and it also checks the identity registry.
 */
export function liveChecks(scheme, form, docLabels, certMaxDays = 365) {
  if (!scheme) return [];
  const rows = [];
  const dob = form.dateOfBirth && !Number.isNaN(Date.parse(form.dateOfBirth)) ? ageOn(form.dateOfBirth) : null;
  const ageNeed = scheme.maxAge ? `${scheme.minAge} to ${scheme.maxAge}` : `${scheme.minAge} or over`;
  rows.push({
    id: 'age', label: 'Age', need: ageNeed,
    state: dob === null ? 'idle' : dob >= scheme.minAge && (!scheme.maxAge || dob <= scheme.maxAge) ? 'ok' : 'fail',
    found: dob === null ? null : `Age ${dob}`
  });
  const income = form.annualIncome === '' ? null : Number(form.annualIncome);
  const fmt = (n) => new Intl.NumberFormat('en-IN').format(n);
  rows.push({
    id: 'income', label: 'Income', need: `Up to ${fmt(scheme.maxIncome)} a year`,
    state: income === null ? 'idle' : income <= scheme.maxIncome ? 'ok' : 'fail',
    found: income === null ? null : fmt(income)
  });
  const years = form.residencyYears === '' ? null : Number(form.residencyYears);
  rows.push({
    id: 'residency', label: 'Residency', need: `${scheme.minResidencyYears} years or more`,
    state: years === null ? 'idle' : years >= scheme.minResidencyYears ? 'ok' : 'fail',
    found: years === null ? null : `${years} ${years === 1 ? 'year' : 'years'}`
  });
  const held = scheme.requiredDocuments.filter((d) => form.documents.includes(d)).length;
  rows.push({
    id: 'docs', label: 'Documents', need: scheme.requiredDocuments.map((d) => docLabels[d]).join(', '),
    state: held === 0 ? 'idle' : held === scheme.requiredDocuments.length ? 'ok' : 'warn',
    found: held === 0 ? null : `${held} of ${scheme.requiredDocuments.length} in hand`
  });
  if (form.documents.includes('income_certificate')) {
    const days = form.incomeCertificateIssuedOn ? daysSince(form.incomeCertificateIssuedOn) : null;
    rows.push({
      id: 'cert', label: 'Income certificate', need: `Issued in the last ${certMaxDays} days`,
      state: days === null ? 'idle' : days <= certMaxDays ? 'ok' : 'fail',
      found: days === null ? null : `${days} days old`
    });
  }
  return rows;
}
