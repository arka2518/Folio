export const categories = ['Groceries', 'Shopping', 'Utilities', 'Food & dining', 'Transport', 'Other'];
export const colors = ['#697565', '#8E9788', '#B5A58C', '#A4A99A', '#C5BBA9', '#7F8A74'];
export const months = ['2026-11', '2026-10'];
export const statuses = ['Verified', 'Needs review'];

const entries = [
  [28, 'Fresh Mart', 1250, 0], [26, 'City Power', 2180, 2], [24, 'Urban Store', 3499, 1, 1],
  [23, 'Daily Basket', 860, 0], [22, 'Cafe Corner', 540, 3], [21, 'Metro Transit', 320, 4],
  [20, 'Home Needs', 1301, 1, 1], [18, 'Green Grocery', 1740, 0], [18, 'The Lunch Room', 610, 3],
  [17, 'Metro Transit', 170, 4], [16, 'Corner Pharmacy', 460, 5, 1], [15, 'Brew House', 320, 3],
  [14, 'Fresh Mart', 800, 0], [13, 'Metro Transit', 150, 4], [12, 'Daily Basket', 430, 0],
  [11, 'Water Board', 540, 2], [10, 'Cafe Corner', 190, 3], [9, 'Green Grocery', 540, 0],
  [8, 'Metro Transit', 250, 4], [7, 'Cafe Corner', 320, 3], [6, 'City Internet', 750, 2],
  [4, 'Fresh Mart', 620, 0], [3, 'The Lunch Room', 410, 3], [2, 'Metro Transit', 170, 4],
];
const makeRecords = (rows, month, start) => rows.map(([day, merchant, amount, category, review], i) => ({
  id: month + '-' + i, merchant, amount, category: categories[category],
  date: month + '-' + String(day).padStart(2, '0'), invoice: 'INV-' + (start - i),
  status: statuses[review || 0], sample: true,
}));
export const seed = [
  ...makeRecords(entries, '2026-11', 1024),
  ...makeRecords([[28,'Fresh Mart',5100,0],[24,'Urban Store',4680,1],[20,'City Power',2190,2],[15,'The Lunch Room',1660,3],[10,'Daily Basket',5150,0],[3,'Metro Transit',1240,4]],'2026-10',1000),
];
export const money = (amount, locale = 'en-IN') => new Intl.NumberFormat(locale, { style: 'currency', currency: 'INR', maximumFractionDigits: Number.isInteger(amount) ? 0 : 2 }).format(amount);
export const sum = (rows) => Math.round(rows.reduce((total, row) => total + row.amount, 0) * 100) / 100;
export const monthLabel = (month) => new Date(month + '-01T00:00:00').toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
export const dateLabel = (date) => new Date(date + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
export const today = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
export const ranks = (rows) => categories.map((label, index) => ({
  label, color: colors[index], total: sum(rows.filter((row) => row.category === label)),
})).filter((item) => item.total > 0).sort((a, b) => b.total - a.total);

export function newRecord() {
  return { merchant:'', date:today(), category:'Other', invoice:'', amount:'', status:'Verified' };
}

export function exportCSV(rows) {
  const records = [['Merchant', 'Date', 'Category', 'Invoice ID', 'Amount (INR)', 'Status'],
    ...rows.map((r) => [r.merchant, r.date, r.category, r.invoice, r.amount, r.status])];
  const csv = records.map((row) => row.map((value) => {
    const plain = String(value ?? '');
    const safe = typeof value === 'string' && /^[\s]*[=+\-@\t\r]/.test(plain) ? "'" + plain : plain;
    return '"' + safe.replaceAll('"', '""') + '"';
  }).join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob(['\ufeff', csv], { type: 'text/csv;charset=utf-8;' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'ledger-transactions.csv';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
