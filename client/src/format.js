const date = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
const money = new Intl.NumberFormat('en-IN');

export const formatDate = (iso) => date.format(new Date(iso));
export const formatMoney = (n) => money.format(n);

export const VERDICT = {
  ready: { label: 'Ready to submit', tone: 'good' },
  not_ready: { label: 'Not ready yet', tone: 'warn' },
  ineligible: { label: 'Not eligible', tone: 'bad' }
};
