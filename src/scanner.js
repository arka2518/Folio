import { newRecord } from './data.js';
import workerPath from 'tesseract.js/dist/worker.min.js?url';
import corePath from 'tesseract.js-core/tesseract-core-lstm.wasm.js?url';

const categoryKeywords = [
  ['Groceries', /\b(rice|milk|bread|eggs?|flour|sugar|salt|dal|lentils?|vegetables?|fruits?|apples?|bananas?|tomatoes?|potatoes?|yogurt|butter|cheese|oil|atta)\b/i],
  ['Shopping', /\b(pan|cookware|kitchenware|plate|bowl|spoon|knife|kettle|electronics?|headphones?|charger|cable|keyboard|mouse|laptop|phone|shirt|shoes|clothing)\b/i],
  ['Food & dining', /\b(pizza|burger|sandwich|meal|coffee|restaurant|noodles|biryani)\b/i],
  ['Utilities', /\b(electricity|water bill|internet|broadband|gas bill)\b/i],
  ['Transport', /\b(fuel|petrol|diesel|parking|taxi|bus fare|train fare)\b/i],
];

function parseItems(lines, total) {
  const headerIndex = lines.findIndex((line) =>
    /\b(item|product|description|particulars)\b/i.test(line) &&
    /\b(qty|quantity|price|rate|amount|total)\b/i.test(line));
  const candidates = [];
  for (const line of lines.slice(headerIndex + 1)) {
    if (/^(?:sub[ -]?total|grand total|total\b|amount due|amount paid)/i.test(line)) break;
    if (/^(?:tax\b|cgst\b|sgst\b|igst\b|gst\b|vat\b|discount\b|round[ -]?off|invoice\b|date\b|receipt\b|bill\b|cash\b|change\b|balance\b|card\b|payment\b|phone\b|tel\b|address\b|thank\b)/i.test(line)) continue;
    // A receipt line must contain a description followed by a positive line amount.
    const match = line.match(/^(.+?)\s+(?:₹|Rs\.?\s*|\$|€|£)?\s*(\d[\d,]*(?:\.\d{1,2})?)$/i);
    if (!match || !/[a-z]/i.test(match[1])) continue;
    // Without a recognized table heading, only accept explicit decimal prices.
    if (headerIndex < 0 && !match[2].includes('.')) continue;
    const amount = Number(match[2].replaceAll(',', ''));
    if (!Number.isFinite(amount) || amount <= 0) continue;
    const name = match[1].trim();
    const category = categoryKeywords.find(([, pattern]) => pattern.test(name))?.[0] || 'Other';
    candidates.push({ name, amount, category });
  }
  // Headerless text can include unrelated amounts. Require reconciliation in this case.
  if (headerIndex < 0 && (!total ||
      candidates.reduce((cents, item) => cents + Math.round(item.amount * 100), 0) !== Math.round(Number(total) * 100))) return [];
  return candidates;
}

function parseInvoice(text) {
  const lines = text.split(/\n/).map((line) => line.trim()).filter(Boolean);
  const amountLine = lines.find((line) => /\b(grand total|amount (due|paid)|total (due|paid))\b/i.test(line))
    || lines.find((line) => /^total\b/i.test(line));
  const total = amountLine?.match(/\d[\d,]*(?:\.\d{1,2})?/g)?.at(-1)?.replaceAll(',', '');
  const invoice = text.match(/\binvoice\s*(?:(?:no\.?|number|#)\s*[:#]?\s*|:\s*)([\w-]+)/i)?.[1];
  const date = text.match(/\b(20\d{2})[-/](\d{1,2})[-/](\d{1,2})\b/);
  const short = text.match(/\b(\d{1,2})[-/](\d{1,2})[-/](20\d{2})\b/);
  const parts = date ? date.slice(1) : short ? [short[3], short[2], short[1]] : [];
  const formatted = parts.map((part) => part.padStart(2, '0')).join('-');
  const validDate = formatted && /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(formatted)
    && new Date(formatted).toISOString().slice(0, 10) === formatted;
  return { ...newRecord(), date: validDate ? formatted : '', invoice: invoice || '', amount: total || '', items:parseItems(lines, total) };
}

const readImage = async (image, report) => {
  const { createWorker } = await import('tesseract.js');
  let rejectWorker;
  const workerFailure = new Promise((_, reject) => { rejectWorker = reject; });
  const worker = await Promise.race([workerFailure, createWorker('eng', 1, {
    workerPath, corePath:new URL(corePath, location.href).href, workerBlobURL:false,
    langPath:new URL(import.meta.env.BASE_URL, location.href).href,
    errorHandler:rejectWorker,
    logger: (event) => {
      if (event.status === 'recognizing text') report(Math.round(event.progress * 100));
    },
  })]);
  try {
    const { data } = await worker.recognize(image);
    return data.text;
  } finally {
    await worker.terminate();
  }
};

export async function extractInvoice(file, report) {
  if (!/\.pdf$/i.test(file.name) && file.type !== 'application/pdf') return parseInvoice(await readImage(file, report));
  const [{ GlobalWorkerOptions, getDocument }, { default: workerUrl }] = await Promise.all([
    import('pdfjs-dist'), import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
  ]);
  GlobalWorkerOptions.workerSrc = workerUrl;
  const task = getDocument({ data: await file.arrayBuffer() });
  try {
    const doc = await task.promise;
    const page = await doc.getPage(1);
    const content = await page.getTextContent();
    const text = content.items.map((item) => (item.str || '') + (item.hasEOL ? '\n' : ' ')).join('');
    if (text.trim()) return parseInvoice(text);
    const canvas = document.createElement('canvas');
    const viewport = page.getViewport({ scale: 1.6 });
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    await page.render({ canvas, viewport }).promise;
    return parseInvoice(await readImage(canvas, report));
  } finally {
    await task.destroy();
  }
}
