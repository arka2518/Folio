export const categories = ['Groceries', 'Shopping', 'Utilities', 'Food & dining', 'Transport', 'Other'];
export const colors = ['#697565', '#8E9788', '#B5A58C', '#A4A99A', '#C5BBA9', '#7F8A74'];
export const statuses = ['Verified', 'Needs review'];
export const currencies = {
  INR: 'Indian Rupee',
  USD: 'US Dollar',
  EUR: 'Euro',
  GBP: 'British Pound',
};

export const currencyCode = (value, fallback = 'INR') => Object.hasOwn(currencies, value) ? value : fallback;
export const money = (amount, locale = 'en-IN', currency = 'INR') => new Intl.NumberFormat(locale, { style: 'currency', currency, maximumFractionDigits: Number.isInteger(amount) ? 0 : 2 }).format(amount);
export const sum = (rows) => Math.round(rows.reduce((total, row) => total + row.amount, 0) * 100) / 100;
export const monthLabel = (month) => new Date(month + '-01T00:00:00').toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
export const dateLabel = (date) => new Date(date + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
export const today = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
export const ranks = (rows) => categories.map((label, index) => ({
  label, color: colors[index], total: sum(rows.filter((row) => row.category === label)),
})).filter((item) => item.total > 0).sort((a, b) => b.total - a.total);

export function newRecord() {
  return { itemName:'', date:today(), category:'Other', invoice:'', amount:'', status:'Verified' };
}

export const transactionName = (entry) => entry.itemName || entry.merchant || '';
