import { newRecord } from './data.js';
import workerPath from 'tesseract.js/dist/worker.min.js?url';
import corePath from 'tesseract.js-core/tesseract-core-lstm.wasm.js?url';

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
  const merchant = lines.find((line) => /[a-z]{3}/i.test(line) && !/^(tax invoice|receipt|invoice|date|bill to)/i.test(line));
  return { ...newRecord(), merchant: merchant?.slice(0, 100) || '', date: validDate ? formatted : '', invoice: invoice || '', amount: total || '' };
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
