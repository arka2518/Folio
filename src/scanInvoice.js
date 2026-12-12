import { categories, currencyCode, newRecord } from './data.js';

const fileTypes = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  pdf: 'application/pdf',
};

export function scanFileError(file) {
  const extension = file.name.split('.').at(-1)?.toLowerCase();
  const expectedType = Object.hasOwn(fileTypes, extension) && fileTypes[extension];
  if (!file.name.includes('.') || !expectedType ||
      (file.type && file.type !== 'application/octet-stream' && file.type !== expectedType)) {
    return 'Choose a JPG, PNG, or PDF document';
  }
  if (file.size === 0) return 'This document is empty. Choose another file';
  if (file.size > 10 * 1024 * 1024) return 'Choose a file up to 10 MB';
  return '';
}

function reviewValues(result) {
  if (!result || typeof result !== 'object' || Array.isArray(result)) {
    throw new Error('Invalid scan response');
  }
  const { merchant, date, amount, invoice, category, currency } = result;
  const dateValue = typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : '';
  const parsedDate = Date.parse(dateValue);
  const amountValue = typeof amount === 'string' || typeof amount === 'number' ? Number(amount) : NaN;
  return {
    ...newRecord(),
    merchant: typeof merchant === 'string' ? merchant.trim().slice(0, 100) : '',
    date: Number.isFinite(parsedDate) && new Date(parsedDate).toISOString().slice(0, 10) === dateValue ? dateValue : '',
    amount: Number.isFinite(amountValue) && amountValue > 0 ? String(amountValue) : '',
    invoice: typeof invoice === 'string' ? invoice.slice(0, 80) : '',
    category: categories.includes(category) ? category : 'Other',
    currency: currencyCode(currency, null),
  };
}

export async function scanInvoice(file, { signal, report, endpoint = import.meta.env.VITE_SCAN_API_URL }) {
  if (!endpoint) {
    const { extractInvoice } = await import('./scanner.js');
    signal.throwIfAborted();
    return reviewValues(await extractInvoice(file, report));
  }

  const body = new FormData();
  body.append('file', file);
  const response = await fetch(endpoint, { method: 'POST', body, signal });
  if (!response.ok || response.status === 202) throw new Error('Document processing did not return a completed result');
  return reviewValues(await response.json());
}
