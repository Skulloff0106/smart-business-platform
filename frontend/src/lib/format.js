export const money = (n, digits = 0) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(n ?? 0);

export const compactMoney = (n) => {
  const v = n ?? 0;
  if (Math.abs(v) >= 100000) return `₹${(v / 100000).toFixed(1)}L`;
  return `₹${Math.round(v / 1000)}k`;
};

export const number = (n) => new Intl.NumberFormat('en-IN').format(n ?? 0);

export const percent = (x) => `${((x ?? 0) * 100).toFixed(1)}%`;

export const shortDate = (iso) =>
  iso
    ? new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
    : '';

export const withGst = (amount, rate = 0.18) => ({
  tax: amount * rate,
  total: amount * (1 + rate),
});

export const todayIso = () => new Date().toISOString().slice(0, 10);
