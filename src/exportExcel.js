import { strToU8, zipSync } from 'fflate';
import { currencyCode } from './data.js';

const spreadsheet = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const officeRelationships = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const packageRelationships = 'http://schemas.openxmlformats.org/package/2006/relationships';
const workbookMime = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const workbookPartMime = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml';
const worksheetPartMime = 'application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml';
const headers = ['Merchant', 'Date', 'Category', 'Invoice ID', 'Amount', 'Status', 'Currency'];

function escapeCellText(value) {
  return String(value ?? '')
    .replace(/_x[0-9a-f]{4}_/gi, (match) => '_x005F_' + match.slice(1))
    .replace(/[\u0000-\u0008\u000B-\u001F\uFFFE\uFFFF]/g, (character) =>
      '_x' + character.charCodeAt(0).toString(16).toUpperCase().padStart(4, '0') + '_')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}

function worksheetRow(values, index) {
  const row = index + 1;
  const cells = values.map((value, column) => {
    const reference = `${'ABCDEFG'[column]}${row}`;
    if (column === 4 && Number.isFinite(value)) {
      return `<c r="${reference}"><v>${value}</v></c>`;
    }
    return `<c r="${reference}" t="inlineStr"><is><t xml:space="preserve">${escapeCellText(value)}</t></is></c>`;
  });
  return `<row r="${row}">${cells.join('')}</row>`;
}

export function exportExcel(rows) {
  const values = [headers, ...rows.map(({ merchant, date, category, invoice, amount, status, currency }) =>
    [merchant, date, category, invoice, amount, status, currencyCode(currency)])];
  const files = {
    '[Content_Types].xml': `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
      <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
      <Default Extension="xml" ContentType="application/xml"/>
      <Override PartName="/xl/workbook.xml" ContentType="${workbookPartMime}"/>
      <Override PartName="/xl/worksheets/sheet1.xml" ContentType="${worksheetPartMime}"/>
    </Types>`,
    '_rels/.rels': `<Relationships xmlns="${packageRelationships}">
      <Relationship Id="rId1" Type="${officeRelationships}/officeDocument" Target="xl/workbook.xml"/>
    </Relationships>`,
    'xl/workbook.xml': `<workbook xmlns="${spreadsheet}" xmlns:r="${officeRelationships}">
      <sheets><sheet name="Transactions" sheetId="1" r:id="rId1"/></sheets>
    </workbook>`,
    'xl/_rels/workbook.xml.rels': `<Relationships xmlns="${packageRelationships}">
      <Relationship Id="rId1" Type="${officeRelationships}/worksheet" Target="worksheets/sheet1.xml"/>
    </Relationships>`,
    'xl/worksheets/sheet1.xml': `<worksheet xmlns="${spreadsheet}">
      <sheetData>${values.map(worksheetRow).join('')}</sheetData>
    </worksheet>`,
  };
  const parts = Object.fromEntries(Object.entries(files).map(([name, xml]) => [name, strToU8(xml)]));
  return new Blob([zipSync(parts)], { type: workbookMime });
}
