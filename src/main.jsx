import {
  Camera, UserRound, ArrowDownToLine, ArrowDownRight, ArrowRight, ArrowUpRight, BookOpenText, CalendarDays, ChartNoAxesColumnIncreasing, Check, ChevronDown, ChevronRight, CircleAlert, FileText, LogIn, Plus, ReceiptText, ScanLine, Search, Send, Settings, Sparkles, Trash2, Wallet, X, ShoppingBasket, Zap, ShoppingBag, Coffee, TrainFront
} from 'lucide-react';
import AuthScreen from './AuthScreen.jsx';
import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/inter';
import Sidebar, { accountPreferencesRoute, clampSidebarWidth, IconButton, navigation } from './components/Sidebar.jsx';
import ThemeToggle from './components/ThemeToggle.jsx';
import ScanBill from './components/ScanBill.jsx';
import InvoiceItems, { blankInvoiceItem } from './components/InvoiceItems.jsx';
import assistantIcon from './assets/assistant.svg';
import './style.css';
import { exportExcel } from './exportExcel.js';
import { scanFileError, scanInvoice } from './scanInvoice.js';
import { categories, colors, currencies, currencyCode, dateLabel, money, monthLabel,
  newRecord, ranks, statuses, sum, today, transactionName } from './data.js';

const categoryIcons = [ShoppingBasket, ShoppingBag, Zap, Coffee, TrainFront, ReceiptText];
const currencyOptions = Object.entries(currencies).map(([code, name]) => <option key={code} value={code}>{code} — {name}</option>);
const categoryOptions = categories.map((category) => <option key={category}>{category}</option>);

const NumberFormatContext = React.createContext({ locale:'en-IN', currency:'INR' });
const guestStoragePrefix = 'folio.guest.';
function useMoney() {
  const { locale, currency } = React.useContext(NumberFormatContext);
  return (amount, code = currency) => money(amount, locale, code);
}

function useStored(key, fallback, restore = (value) => value) {
  const storageKey = guestStoragePrefix + key;
  const [value, setValue] = useState(() => {
    try {
      const stored = localStorage.getItem(storageKey)
        ?? localStorage.getItem('folio.' + key)
        ?? localStorage.getItem('ledger.' + key)
        ?? localStorage.getItem('ledger' + key);
      return restore(JSON.parse(stored) ?? fallback);
    }
    catch { return fallback; }
  });
  useEffect(() => {
    try { localStorage.setItem(storageKey, JSON.stringify(value)); } catch { /* Browser storage may be unavailable. */ }
  }, [storageKey, value]);
  return [value, setValue];
}

function Button({ children, icon: Icon, variant = '', className = '', ...props }) {
  return <button className={`button ${variant} ${className}`} {...props}>{Icon && <Icon size={16} />}{children}</button>;
}
function Badge({ status }) {
  return <span className={`badge ${status === statuses[1] ? 'needs-review' : ''}`}><i />{status}</span>;
}
function Heading({ title, subtitle, children }) {
  return <header className="page-head"><div><h1>{title}</h1><p>{subtitle}</p></div>{children && <div className="head-actions">{children}</div>}</header>;
}
function PanelHead({ title, subtitle, children }) {
  return <div className="panel-head invoice-header"><div><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div>{children}</div>;
}
function Period({ month, setMonth, available, currency }) {
  return <label className="period"><CalendarDays size={15}/><select aria-label="Reporting month" value={month} onChange={(e) => setMonth(e.target.value)}>{available.map((item) => <option key={item} value={item}>{monthLabel(item)}{currency ? ' · ' + currency : ''}</option>)}</select><ChevronDown size={14}/></label>;
}
function Chart({ rows, month }) {
  const money = useMoney();
  const [active, setActive] = useState(null);
  if (!rows.length) return <p className="chart-plot chart-empty empty-inline muted">No spending data for this month</p>;
  const [year, number] = month.split('-').map(Number);
  const days = new Date(year, number, 0).getDate();
  const values = Array.from({ length: days }, (_, index) => sum(rows.filter((entry) => Number(entry.date.slice(-2)) === index + 1)));
  const high = Math.max(...values);
  const low = Math.min(...values);
  const highIndex = values.indexOf(high);
  const lowIndex = values.indexOf(low);
  const step = Math.max(1, Math.ceil(high / 4000)) * 1000;
  const heights = values.map((value) => value / (step * 4) * 100);
  const dayLabel = (day) => new Date(year, number - 1, day).toLocaleDateString('en-GB', { day:'numeric', month:'short' });
  return <div className="chart" role="group" aria-label="Daily spending line chart">
    <div className="chart-plot">
      {[4, 3, 2, 1, 0].map((unit) => <div className="grid-line" key={unit} style={{ bottom: unit * 25 + '%' }}><span>{unit ? money(unit * step / 1000) + 'k' : money(0)}</span></div>)}
      <svg className="chart-line" viewBox={`0 0 ${days} 100`} preserveAspectRatio="none" aria-hidden="true">
        <polyline points={heights.map((height, index) => `${index + 0.5},${100 - height}`).join(' ')} vectorEffect="non-scaling-stroke"/>
      </svg>
      <div className="chart-points" onMouseLeave={() => setActive(null)}>{values.map((value, index) => {
        const day = dayLabel(index + 1);
        const marker = high !== low && (index === highIndex ? 'High' : index === lowIndex ? 'Low' : '');
        const label = [day, money(value), marker && `${marker} daily spending`].filter(Boolean).join(', ');
        return <button
          type="button"
          className="chart-point"
          key={index}
          onMouseEnter={() => setActive(index)}
          onFocus={() => setActive(index)}
          onBlur={() => setActive(null)}
          onClick={() => setActive(index)}
          aria-label={label}
        >
          {(marker === 'Low' || active === index) && <span aria-hidden="true" className={`chart-dot ${marker ? 'chart-dot-' + marker.toLowerCase() : ''}`} style={{ bottom: heights[index] + '%' }}/>}
          {active === index && <span className="chart-tooltip">{marker ? marker + ' · ' : ''}{day} · {money(value)}</span>}
        </button>;
      })}</div>
    </div>
    <div className="axis">{[1, 5, 10, 15, 20, 25, days].map((day) => <span key={day} style={{ left: (day - 0.5) / days * 100 + '%' }}>{dayLabel(day)}</span>)}</div>
    {high !== low && <div className="chart-extremes">
      <span className="chart-key"><i className="chart-dot-high"/>High</span>
      <span className="chart-key"><i className="chart-dot-low"/>Low</span>
    </div>}
  </div>;
}
function CategoryPanel({ rows, action }) {
  const money = useMoney();
  const groups = ranks(rows);
  const total = sum(rows);
  return <section className="card invoice-sheet category-panel">
    <PanelHead title="Spending by category" subtitle="Share of monthly expenses" />
    {groups.length ? <div className="category-list">{(action ? groups.slice(0, 5) : groups).map(({ label, total: amount, color }) =>
      <div className="category-item" key={label}><div><span><i style={{ background:color }} />{label}</span><strong>{money(amount)}</strong></div><div className="track"><span style={{ width: amount / total * 100 + '%', background:color }} /></div></div>
    )}</div> : <p className="chart-plot chart-empty empty-inline muted">No category activity this month</p>}
    {action && <button className="text-button category-link" onClick={action}>View insights <ArrowRight size={15}/></button>}
  </section>;
}
function LedgerTable({ rows, onSelect, onDelete }) {
  const money = useMoney();
  return <div className="table-scroll" tabIndex={0} aria-label="Transactions table"><table>
    <thead><tr><th>Item</th><th>Date</th><th>Category</th><th className="amount">Amount</th><th>Status</th><th><span className="sr-only">Transaction actions</span></th></tr></thead>
    <tbody>{rows.map((row) => {
      const Mark = categoryIcons[categories.indexOf(row.category)] || ReceiptText;
      const label = transactionName(row);
      return <tr key={row.id} onClick={() => onSelect(row)}>
        <td><div className="merchant"><span className="merchant-mark"><Mark size={17}/></span><div><strong>{label}</strong><small>{row.invoice || 'Manual entry'}</small></div></div></td>
        <td>{dateLabel(row.date)}</td><td>{row.category}</td>
        <td className="amount">{money(row.amount, currencyCode(row.currency))}</td>
        <td><Badge status={row.status}/></td>
        <td><div className="ledger-row-actions">
          {onDelete && <button type="button" className="row-button ledger-delete" aria-label={`Delete ${label} transaction`} title="Delete transaction" onClick={(event) => { event.stopPropagation(); onDelete(row); }}><Trash2 size={15}/></button>}
          <button type="button" className="row-button" aria-label={`Open ${label} transaction`} onClick={(event) => { event.stopPropagation(); onSelect(row); }}><ChevronRight size={15}/></button>
        </div></td>
      </tr>;
    })}</tbody></table></div>;
}
function Overview({ rows, month, previous, budget, period, go, review, onSelect, exportRows }) {
  const money = useMoney();
  const total = sum(rows);
  const difference = previous ? Math.round(((total - previous) / previous) * 100) : null;
  const pending = rows.filter((item) => item.status === statuses[1]).length;
  const stats = [
    ['Total expenses', money(total), Wallet, difference === null ? 'Recorded this month' : <><span className={difference > 0 ? 'negative' : 'positive'}>{difference > 0 ? <ArrowUpRight size={13}/> : <ArrowDownRight size={13}/>} {Math.abs(difference)}%</span> <span>vs. last month</span></>],
    ['Transactions', rows.length, ReceiptText, 'Recorded this month'],
    ['Needs review', pending, CircleAlert, pending ? 'Awaiting verification' : 'All entries verified', true],
    ['Budget remaining', budget === null ? '—' : money(budget - total), ChartNoAxesColumnIncreasing, budget === null ? 'Set a monthly budget in Settings' : `of ${money(budget)} monthly budget`],
  ];
  return <>
    <Heading title="Overview" subtitle="Your spending at a glance">
      {period}<Button icon={ArrowDownToLine} className="overview-export" onClick={exportRows}>Export Excel</Button>
    </Heading>
    <div className="kpis">{stats.map(([label, value, Icon, detail, warning]) =>
      <div key={label} className={`card stat ${warning ? 'stat-review' : ''}`}>
        <div className="stat-top"><span>{label}</span><span className="stat-icon"><Icon size={17}/></span></div>
        <strong className="stat-value">{value}</strong><div className="stat-detail">{detail}</div>
      </div>
    )}</div>
    <div className="dashboard-grid">
      <section className="card invoice-sheet trend-panel"><PanelHead title="Spending trend" subtitle="Daily expenses for the selected month"><span className="chart-key"><i className="chart-line-key"/>Expenses</span></PanelHead><Chart key={month} month={month} rows={rows}/></section>
      <CategoryPanel rows={rows} action={() => go('insights')}/>
    </div>
    {pending > 0 && <aside className="card review-callout"><span className="review-icon"><CircleAlert size={19}/></span><div><strong>{pending} {pending === 1 ? 'transaction needs' : 'transactions need'} review</strong><p>Verify flagged details to keep your ledger accurate</p></div><Button onClick={review}>Review transactions <ArrowRight size={15}/></Button></aside>}
    <section className="card invoice-sheet ledger-sheet"><PanelHead title="Recent transactions" subtitle="Your latest recorded expenses"><button className="text-button" onClick={() => go('transactions')}>View all <ArrowRight size={15}/></button></PanelHead>
      {rows.length ? <LedgerTable rows={rows.slice(0, 5)} onSelect={onSelect}/> : <p className="empty-inline muted">No expenses recorded this month</p>}
    </section>
  </>;
}
function Transactions({ rows, filters, update, onSelect, onAdd, onDelete, exportRows }) {
  const { query, category, status, month, currency } = filters;
  const visible = rows.filter((row) => `${transactionName(row)} ${row.invoice}`.toLowerCase().includes(query.trim().toLowerCase()) && (!category || row.category === category) && (!status || row.status === status) && (!month || row.date.startsWith(month)) && (!currency || currencyCode(row.currency) === currency));
  return <>
    <Heading title="Transactions" subtitle="Search, filter, and review your recorded expenses"><Button icon={ArrowDownToLine} onClick={exportRows}>Export Excel</Button><Button icon={Plus} variant="primary" onClick={onAdd}>Add transaction</Button></Heading>
    <section className="card invoice-sheet ledger-sheet">
      <PanelHead title="Transaction ledger" subtitle={`Showing ${visible.length} of ${rows.length} transactions`} />
      <div className="filters">
        <label className="search"><Search size={16}/><input aria-label="Search transactions" placeholder="Search item or invoice" value={query} onChange={(e) => update({ query:e.target.value })}/></label>
        <select aria-label="Filter by category" value={category} onChange={(e) => update({ category:e.target.value })}><option value="">All categories</option>{categories.map((x) => <option key={x}>{x}</option>)}</select>
        <select aria-label="Filter by status" value={status} onChange={(e) => update({ status:e.target.value })}><option value="">Status</option>{statuses.map((x) => <option key={x}>{x}</option>)}</select>
        <select aria-label="Filter by currency" value={currency} onChange={(e) => update({ currency:e.target.value })}><option value="">All currencies</option>{Object.keys(currencies).map((code) => <option key={code}>{code}</option>)}</select>
        {month && <span className="muted">{monthLabel(month)}</span>}
        {(query || category || status || month || currency) && <button className="text-button" onClick={() => update(initialFilters)}>Clear filters</button>}
      </div>
      {visible.length ? <LedgerTable rows={visible} onSelect={onSelect} onDelete={onDelete}/> : <div className="empty-state"><Search size={24}/><strong>No matching transactions</strong><span>Change the filters or add an expense</span></div>}
    </section>
  </>;
}

function EntryForm({ initial, onSave, scan = false }) {
  const { currency } = React.useContext(NumberFormatContext);
  const { items: extractedItems = [], ...initialEntry } = initial;
  const [form, setForm] = useState(() => ({
    ...initialEntry,
    itemName: transactionName(initial),
    currency: currencyCode(initial.currency, initial.id ? 'INR' : currency),
  }));
  const [split, setSplit] = useState(false);
  const [items, setItems] = useState(() => extractedItems.map((item, index) => ({
    ...item, id:index, invoice:item.invoice ?? initial.invoice ?? '',
  })));
  const firstItem = items[0];
  function updateItem(id, field, value) {
    setItems((current) => current.map((item) => item.id === id ? { ...item, [field]:value } : item));
  }
  const completeItems = items.length > 0 && items.every((item) => {
    const amount = Number(item.amount);
    return item.name.trim() && Number.isFinite(amount) && amount > 0 &&
      Math.abs(amount * 100 - Math.round(amount * 100)) < 0.000001;
  });
  function chooseSplit() {
    if (!items.length) setItems([{ ...blankInvoiceItem(), name:form.itemName, invoice:form.invoice }]);
    setSplit(true);
  }
  const set = (e) => setForm({ ...form, [e.target.name]:e.target.value });
  const submit = (e) => {
    e.preventDefault();
    if (!split && !form.itemName.trim()) {
      const input = e.currentTarget.elements.itemName;
      input.setCustomValidity('Enter an item name');
      input.reportValidity();
      return;
    }
    const entry = { ...form, itemName:form.itemName.trim(), invoice:form.invoice.trim(), amount:Number(form.amount), status:'Verified' };
    if (split) {
      if (!completeItems) return;
      onSave(items.map(({ name, amount, category, invoice }) => ({
        ...entry, itemName:name.trim(), amount:Number(amount), category, invoice:invoice.trim(),
      })));
      return;
    }
    onSave(entry);
  };
  return <form className="entry-form" onSubmit={submit}>
    {scan && <div className="invoice-category-mode full" role="group" aria-label="Categorize this bill">
      <Button type="button" aria-pressed={!split} onClick={() => setSplit(false)}>Whole bill</Button>
      <Button type="button" aria-pressed={split} onClick={chooseSplit}>By item</Button>
    </div>}
    {!split && <label className="full">Item<input name="itemName" required maxLength="100" value={form.itemName} onChange={(e) => { e.target.setCustomValidity(''); set(e); }} placeholder="Item name"/></label>}
    {split && <label className="full">Item name<input required pattern=".*\S.*" maxLength="100" value={firstItem.name} onChange={(e) => updateItem(firstItem.id, 'name', e.target.value)} placeholder="Item name"/></label>}
    <label>Amount<input name="amount" type="number" min="0.01" step="0.01" required value={split ? firstItem.amount : form.amount} onChange={split ? (e) => updateItem(firstItem.id, 'amount', e.target.value) : set} placeholder="0.00"/></label>
    <label>Currency<select name="currency" value={form.currency} onChange={set}>{currencyOptions}</select></label>
    <label>Invoice date<input name="date" type="date" required value={form.date} onChange={set}/></label>
    {!split && <label>Category<select name="category" value={form.category} onChange={set}>{categoryOptions}</select></label>}
    <label>Invoice ID<input name="invoice" maxLength="80" value={split ? firstItem.invoice : form.invoice} onChange={split ? (e) => updateItem(firstItem.id, 'invoice', e.target.value) : set} placeholder="Optional"/></label>
    {split && <>
      <label>Category<select value={firstItem.category} onChange={(e) => updateItem(firstItem.id, 'category', e.target.value)}>{categoryOptions}</select></label>
      {items.length > 1 && <button className="text-button full invoice-remove-first" type="button" onClick={() => setItems((current) => current.slice(1))}>Remove first item</button>}
      <InvoiceItems items={items} setItems={setItems} categoryOptions={categoryOptions} updateItem={updateItem}/>
      <div className="invoice-item-total full" role="status">
        {!completeItems && <span>Enter a name and valid amount for every item</span>}
      </div>
    </>}
    <div className="form-actions full"><Button variant="primary" icon={Check} type="submit" disabled={split && !completeItems}>{split ? 'Save items to ledger' : scan ? 'Confirm and add to ledger' : initial.status === statuses[1] ? 'Verify and save' : 'Save transaction'}</Button></div>
  </form>;
}

function ExtractionSkeleton() {
  return <div className="entry-form extraction-skeleton" aria-hidden="true">
    {['Item', 'Amount', 'Currency', 'Invoice date', 'Category', 'Invoice ID'].map((field, index) =>
      <div className={index === 0 ? 'full' : undefined} key={field}>
        <span className="extraction-skeleton-label"/>
        <span className="extraction-skeleton-input"/>
      </div>
    )}
  </div>;
}

function Scan({ onSave }) {
  const request = useRef(null);
  const [scan, setScan] = useState(null);
  const [error, setError] = useState('');
  const [preview, setPreview] = useState('');
  useEffect(() => {
    if (!scan?.file) { setPreview(''); return; }
    const url = URL.createObjectURL(scan.file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [scan?.file]);
  useEffect(() => () => { request.current?.abort(); }, []);

  function cancelScan() {
    const controller = request.current;
    request.current = null;
    controller?.abort();
    setScan(null);
    setError('');
  }

  async function upload(file) {
    if (!file || request.current) return;
    const invalid = scanFileError(file);
    if (invalid) { setError(invalid); return; }

    const controller = new AbortController();
    request.current = controller;
    setError('');
    setScan({ file, status:'scanning' });
    try {
      const values = await scanInvoice(file, {
        signal:controller.signal,
        report(progress) {
          if (!controller.signal.aborted) setScan((state) => ({ ...state, progress }));
        },
      });
      if (controller.signal.aborted) return;
      const hasDetails = values.amount || values.itemName || values.date || values.invoice || values.items.length;
      if (!hasDetails) setError('No invoice details were detected');
      setScan({ file, values, status:hasDetails ? 'review' : 'manual' });
    } catch {
      if (!controller.signal.aborted) {
        setError('We couldn’t read this document. Enter the details manually or choose another file');
        setScan({ file, values:{ ...newRecord(), date:'' }, status:'manual' });
      }
    } finally {
      if (request.current === controller) request.current = null;
    }
  }
  const steps = [['Upload document','Choose a receipt or invoice'], ['Extract details','Read information from the document'], ['Review and save','Confirm the fields before recording']];
  const phase = scan?.values ? 2 : scan ? 1 : 0;
  return <>
    <Heading title="Scan a bill" subtitle="Review the details from an invoice before adding it to your ledger"/>
    <div className="dashboard-grid scan-grid">
      <section className="card invoice-sheet">
        <PanelHead title="Upload your document" subtitle="JPG, PNG, or PDF · Up to 10 MB"/>
        <ScanBill status={scan?.status ?? 'idle'} progress={scan?.progress} onFile={upload}/>
        <ol className="steps">{steps.map(([name, detail], i) => <li className={phase === i ? 'current' : ''} aria-current={phase === i ? 'step' : undefined} key={name}><span>{phase > i ? <Check size={14}/> : i + 1}</span><div><strong>{name}</strong><small>{detail}</small></div></li>)}</ol>
      </section>
      <section className="card invoice-sheet">
        <PanelHead title="Extraction preview" subtitle={scan?.file?.name || 'Waiting for a document'}>
          {(scan || error) && <Button type="button" onClick={cancelScan}>Cancel</Button>}
        </PanelHead>
        {preview && scan?.file && <div className="source-preview">{/\.pdf$/i.test(scan.file.name) ? <a href={preview} target="_blank" rel="noreferrer"><FileText size={17}/> Open source PDF <ArrowUpRight size={14}/></a> : <img src={preview} alt="Uploaded invoice"/>}</div>}
        {error && <div className="inline-notice" role="alert"><CircleAlert size={17}/>{error}</div>}
        <div aria-busy={scan?.status === 'scanning'}>
          {scan?.status === 'scanning' && <ExtractionSkeleton/>}
          {scan?.values && <>
            {scan.status === 'review' && <div className="inline-notice"><CircleAlert size={17}/>Check the extracted values against your invoice</div>}
            <EntryForm initial={scan.values} onSave={onSave} scan/>
          </>}
        </div>
        {!scan && <div className="empty-state"><FileText size={27}/><strong>No document selected</strong><span>Extracted fields will appear here for review</span></div>}
      </section>
    </div>
  </>;
}

function Insights({ rows, month, budget, period }) {
  const money = useMoney();
  const total = sum(rows);
  const groups = ranks(rows);
  const budgetUsed = budget === null ? null : Math.round(total / budget * 100);
  return <>
    <Heading title="Spending insights" subtitle="Understand where your money goes each month">{period}</Heading>
    <div className="insight-metrics">{[['Monthly expenses',money(total)],['Average transaction',money(rows.length ? Math.round(total / rows.length) : 0)],['Largest category',groups[0]?.label || '—']].map(([label, value]) => <div className="card metric" key={label}><span>{label}</span><strong>{value}</strong></div>)}</div>
    <div className="dashboard-grid"><section className="card invoice-sheet trend-panel"><PanelHead title="Daily spending" subtitle={monthLabel(month)}/><Chart key={month} rows={rows} month={month}/></section><CategoryPanel rows={rows}/></div>
    <section className="card invoice-sheet budget-card">
      {budgetUsed === null
        ? <PanelHead title="Monthly budget" subtitle="Set a monthly budget in Settings"/>
        : <><PanelHead title="Monthly budget" subtitle={`${money(total)} spent of ${money(budget)}`}><strong>{budgetUsed}% used</strong></PanelHead><div className="track"><span style={{ width:Math.min(budgetUsed, 100) + '%', background:budgetUsed > 100 ? 'var(--danger)' : colors[0] }}/></div></>}
    </section>
  </>;
}

function answerQuestion(query, rows, month, budget, money) {
  const q = query.toLowerCase();
  const total = sum(rows);
  const groups = ranks(rows);
  const category = categories.find((item) => q.includes(item.toLowerCase())) || (/grocer/i.test(q) ? 'Groceries' : null);
  if (category) {
    const selected = rows.filter((entry) => entry.category === category);
    return `${category} accounts for ${money(sum(selected))} across ${selected.length} transactions in ${monthLabel(month)}.`;
  }
  if (/review|verified|flag/.test(q)) return `${rows.filter((row) => row.status === statuses[1]).length} transactions need review in ${monthLabel(month)}.`;
  if (/budget|remain|left/.test(q)) {
    if (budget === null) return 'Set a monthly budget in Settings to see how much you have left';
    return total > budget ? `Expenses are ${money(total - budget)} over your monthly budget` : `You have ${money(budget - total)} remaining in your ${money(budget)} monthly budget`;
  }
  if (/largest|most|categor/.test(q)) return groups.length ? `${groups[0].label} is your largest category at ${money(groups[0].total)}, or ${Math.round(groups[0].total / total * 100)}% of recorded expenses` : 'There are no expenses recorded for this month';
  if (/total|spen[dt]|expense|month|record/.test(q)) return `You recorded ${money(total)} across ${rows.length} transactions in ${monthLabel(month)}.`;
  return 'Try asking about your monthly total, a spending category, your budget, or transactions that need review';
}
function Assistant({ rows, month, budget, period }) {
  const money = useMoney();
  const [messages, setMessages] = useState([]);
  const [query, setQuery] = useState('');
  const messagesEl = useRef(null);
  useEffect(() => { if (messagesEl.current) messagesEl.current.scrollTop = messagesEl.current.scrollHeight; }, [messages]);
  function ask(value) {
    if (!value.trim()) return;
    setMessages((history) => [...history, {question:value.trim(), answer:answerQuestion(value, rows, month, budget, money)}]);
    setQuery('');
  }
  return <>
    <Heading title="AI assistant" subtitle="Ask questions about your recorded expenses">{period}</Heading>
    <section className={'assistant-thread ' + (messages.length ? 'has-messages' : 'is-empty')}>
      {messages.length === 0 && <div className="assistant-welcome"><span className="assistant-mark"><img src={assistantIcon} alt="" /></span><h2>What would you like to know?</h2><p>Explore your expenses for {monthLabel(month)}</p></div>}
      {messages.length > 0 && <div className="messages" ref={messagesEl} aria-live="polite">{messages.map(({ question, answer }, i) => <React.Fragment key={i}><p className="bubble user">{question}</p><div className="assistant-answer"><Sparkles size={17}/><p>{answer}</p></div></React.Fragment>)}</div>}
      <form className="chat-form" onSubmit={(event) => { event.preventDefault(); ask(query); }}>
        <textarea aria-label="Ask a question" rows={2} value={query} onChange={(event) => setQuery(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) { event.preventDefault(); ask(query); } }} placeholder="Ask about your expenses…" maxLength={300}/>
        <button className="send-message" aria-label="Send message" disabled={!query.trim()}><Send size={17}/></button>
      </form>
      {!messages.length && <div className="suggestions">{['How much did I spend?', 'What is my largest category?', 'How much budget is left?'].map((prompt) => <Button key={prompt} onClick={() => ask(prompt)}>{prompt}</Button>)}</div>}
    </section>
  </>;
}
const languages = {
  'en-IN': 'English (India)',
  'en-US': 'English (US)',
  'en-GB': 'English (UK)',
};
const profileFields = [
  ['name', 'Full name', 'text', 100],
  ['email', 'Email', 'email', 254],
  ['phone', 'Phone number', 'tel', 40],
  ['birthday', 'Date of birth', 'date'],
];
const photoTypes = ['image/jpeg', 'image/png', 'image/webp'];
const notifications = [
  ['invoice', 'Invoice ready for review'],
  ['summary', 'Monthly spending summary'],
  ['email', 'Email notifications'],
];

function SettingsField({ label, children }) {
  return <label className="settings-field"><span>{label}</span>{children}</label>;
}

function SettingsSwitch({ label, checked, onToggle }) {
  return <div className="setting-line">
    <span>{label}</span>
    <Button type="button" role="switch" aria-label={label} aria-checked={checked} variant={checked ? 'primary' : ''} onClick={onToggle}>
      {checked ? 'On' : 'Off'}
    </Button>
  </div>;
}

function ProfileCard({ notify, profile, setProfile }) {
  const storageKey = guestStoragePrefix + 'profile';
  const [draft, setDraft] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const fileInput = useRef(null);
  const photo = (draft || profile).photo;

  async function choosePhoto(event) {
    const file = event.currentTarget.files[0];
    event.currentTarget.value = '';
    if (!file) return;
    setError('');
    if (file.type ? !photoTypes.includes(file.type) : !/\.(jpe?g|png|webp)$/i.test(file.name)) {
      setError('Choose a JPG, PNG, or WebP photo');
      return;
    }
    if (!file.size || file.size > 5 * 1024 * 1024) {
      setError('Choose a non-empty photo up to 5 MB');
      return;
    }

    setBusy(true);
    try {
      const image = await createImageBitmap(file);
      try {
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = 256;
        const side = Math.min(image.width, image.height);
        canvas.getContext('2d').drawImage(image, (image.width - side) / 2, (image.height - side) / 2, side, side, 0, 0, 256, 256);
        const preview = canvas.toDataURL('image/jpeg', 0.85);
        setDraft(current => ({ ...(current || profile), photo:preview }));
      } finally {
        image.close();
      }
    } catch {
      setError('Choose a readable JPG, PNG, or WebP photo');
    } finally {
      setBusy(false);
    }
  }

  function save(event) {
    event.preventDefault();
    if (busy || !draft) return;
    const updated = {
      ...draft,
      name: (draft.name || '').trim(),
      email: (draft.email || '').trim(),
      phone: (draft.phone || '').trim(),
    };
    try {
      localStorage.setItem(storageKey, JSON.stringify(updated));
      setProfile(updated);
      setDraft(null);
      setError('');
      notify('Profile saved in this browser');
    } catch {
      setError('Browser storage is full or unavailable. Your changes are still here');
    }
  }

  return <section id="account-profile" className="settings-profile" tabIndex={-1} aria-label="Your profile">
    <div className="settings-profile-summary">
      <div className="settings-avatar">
        {photo ? <img src={photo} alt=""/> : <UserRound size={34} aria-hidden="true"/>}
        <button className="settings-camera" type="button" aria-label="Change profile picture" disabled={busy} onClick={() => fileInput.current?.click()}>
          <Camera size={15} aria-hidden="true"/>
        </button>
        <input ref={fileInput} type="file" hidden accept={photoTypes.join(',')} onChange={choosePhoto}/>
      </div>
      <div className="settings-identity">
        <h2>{profile.name || 'Your profile'}</h2>
        <dl className="settings-contact">
          <div><dt>Email :</dt><dd>{profile.email || 'Not added'}</dd></div>
          <div><dt>Phone number :</dt><dd>{profile.phone || 'Not added'}</dd></div>
          <div><dt>Date of birth :</dt><dd>{profile.birthday ? dateLabel(profile.birthday) : 'Not added'}</dd></div>
          <div><dt>Language :</dt><dd>{languages[profile.language] || languages['en-IN']}</dd></div>
        </dl>
      </div>
      {!draft && <Button type="button" disabled={busy} onClick={() => { setError(''); setDraft({ ...profile }); }}>Edit profile</Button>}
    </div>
    {error && <p className="settings-error" role="alert">{error}</p>}
    {draft && <form className="profile-edit" onSubmit={save}>
      <h3>Profile preferences</h3>
      {profileFields.map(([key, label, type, maxLength]) => <SettingsField key={key} label={label}>
        <input type={type} maxLength={maxLength} value={draft[key] || ''} onChange={(event) => setDraft({ ...draft, [key]:event.target.value })}/>
      </SettingsField>)}
      <SettingsField label="Language">
        <select value={draft.language || 'en-IN'} onChange={(event) => setDraft({ ...draft, language:event.target.value })}>
          {Object.entries(languages).map(([code, label]) => <option key={code} value={code}>{label}</option>)}
        </select>
      </SettingsField>
      <div className="settings-buttons profile-edit-actions">
        <Button variant="primary" type="submit" disabled={busy}>Save profile</Button>
        <Button type="button" disabled={busy} onClick={() => { setDraft(null); setError(''); }}>Cancel</Button>
      </div>
    </form>}
  </section>;
}

function MonthlyBudget({ budget, setBudget, currency, notify }) {
  const [amount, setAmount] = useState(budget ?? '');

  function saveBudget(event) {
    event.preventDefault();
    const value = Number(amount);
    if (!Number.isSafeInteger(value) || value < 1) {
      notify(`Enter a whole monthly budget of at least 1 ${currency}`);
      return;
    }
    setBudget(value);
    notify('Monthly budget updated');
  }

  return <form className="settings-budget" onSubmit={saveBudget}>
    <SettingsField label={`Monthly budget (${currency})`}>
      <input type="number" min="1" step="1" required value={amount} onChange={(event) => setAmount(event.target.value)}/>
    </SettingsField>
    <Button variant="primary" type="submit">Save budget</Button>
  </form>;
}

function Preferences({ profile, setProfile, currency, setCurrency, budget, setBudget, notify, exportRows, clearRows }) {
  const [feedback, setFeedback] = useStored('feedback-draft', '');
  const [alerts, setAlerts] = useStored('notification-preferences', { invoice:true, summary:true, email:false });
  const [editing, setEditing] = useState('');

  return <>
    <article className="card invoice-sheet settings-sheet">
      <div className="invoice-header"><Heading title="Settings" subtitle="Manage your profile preferences"/></div>
      <ProfileCard {...{ notify, profile, setProfile }}/>
      <div className="settings-grid">
        <section className="settings-section">
          <h2>Notification preferences</h2>
          {notifications.map(([key, label]) => <SettingsSwitch key={key} label={label} checked={Boolean(alerts[key])} onToggle={() => setAlerts(previous => ({ ...previous, [key]:!previous[key] }))}/>)}
        </section>
        <section className="settings-section settings-privacy">
          <h2>Security and privacy</h2>
          <div className="setting-line"><span>Two-step verification</span><Button type="button" disabled aria-label="Two-step verification unavailable">Unavailable</Button></div>
          <div className="setting-line"><span>Keep original uploads</span><Button type="button" disabled aria-label="Keep original uploads off">Off</Button></div>
        </section>
        <section className="settings-section">
          <h2>Currency and monthly budget</h2>
          <SettingsField label="Default currency">
            <select value={currency} onChange={(event) => setCurrency(event.target.value)}>{currencyOptions}</select>
          </SettingsField>
          <MonthlyBudget key={currency} {...{budget, setBudget, currency, notify}}/>
        </section>
        <section className="settings-section settings-data">
          <h2>Data management</h2>
          <div className="setting-line">
            <span>Full transaction ledger</span>
            <Button type="button" onClick={exportRows}>Export Excel</Button>
          </div>
          <div className="setting-line">
            <span>Transactions saved in this browser</span>
            <Button type="button" className="settings-danger" onClick={() => setEditing('Delete transactions')}>Delete transactions</Button>
          </div>
        </section>
        <section className="settings-section">
          <h2>Feedback</h2>
          <div className="setting-line"><span>Share feedback by email</span><Button onClick={() => setEditing('Feedback')}>Write feedback</Button></div>
        </section>
      </div>
    </article>
    {editing === 'Delete transactions' && <Dialog title={editing} close={() => setEditing('')}>
      <p>Delete all transactions saved in this browser? This cannot be undone</p>
      <div className="settings-buttons settings-dialog-actions"><Button onClick={() => setEditing('')}>Cancel</Button><Button variant="primary" onClick={() => { clearRows(); setEditing(''); notify('Transactions deleted'); }}>Delete transactions</Button></div>
    </Dialog>}
    {editing === 'Feedback' && <Dialog title={editing} close={() => setEditing('')}>
      <div className="feedback-form"><label>Your feedback<textarea rows={5} maxLength={1500} value={feedback} onChange={(event) => setFeedback(event.target.value)}/></label><p>Choose a recipient in your email app</p><a className="button" href={feedback.trim() ? 'mailto:' + encodeURIComponent(import.meta.env.VITE_FEEDBACK_EMAIL || '') + '?subject=Folio%20feedback&body=' + encodeURIComponent(feedback) : undefined} aria-disabled={!feedback.trim()}>Open email draft</a></div>
    </Dialog>}
  </>;
}
function Dialog({ title, close, children, className = '' }) {
  const ref = useRef(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  return <dialog className={`card dialog ${className}`} ref={ref} onCancel={(event) => { event.preventDefault(); close(); }} onClick={(event) => { if (event.target === event.currentTarget) close(); }} aria-labelledby="dialog-title">
    <div className="dialog-inner"><div className="dialog-head"><h2 id="dialog-title">{title}</h2><IconButton icon={X} label="Close dialog" onClick={close}/></div>{children}</div>
  </dialog>;
}

const initialFilters = { query:'', category:'', status:'', month:'', currency:'' };
function readRoute() {
  const route = location.hash.slice(1);
  return route === accountPreferencesRoute || navigation.some(([id]) => id === route)
    ? route : 'overview';
}

function focusAccountProfile() {
  document.getElementById('account-profile')?.focus();
}

function App() {
  const [format] = useStored('number-format', 'en-IN');
  const [currency, setCurrency] = useStored('default-currency', 'INR', currencyCode);
  const [profile, setProfile] = useStored('profile', { name:'', email:'', phone:'', photo:'' });
  const [route, setRoute] = useState(readRoute);
  const page = route === accountPreferencesRoute ? 'settings' : route;
  const currentMonth = today().slice(0, 7);
  const [selectedMonth, setMonth] = useState(currentMonth);
  const [entries, setEntries] = useStored('records-v1', [], (stored) =>
    Array.isArray(stored) ? stored.filter((entry) => entry && entry.sample !== true) : []);
  const [theme, setTheme] = useStored('theme', 'light');
  const [collapsed, setCollapsed] = useStored('collapsed', false);
  const [sidebarWidth, setSidebarWidth] = useStored('sidebar-width', 244);
  const [resizeWidth, setResizeWidth] = useState(null);
  const [budgets, setBudgets] = useStored('budget', {}, (stored) =>
    typeof stored === 'number' ? { INR:stored } : stored && typeof stored === 'object' ? stored : {});
  const budget = budgets[currency] ?? null;
  const setBudget = (amount) => setBudgets((previous) => ({ ...previous, [currency]:amount }));
  const [systemDark, setSystemDark] = useState(() => matchMedia('(prefers-color-scheme: dark)').matches);
  const [drawer, setDrawer] = useState(false);
  const [filters, setFilters] = useState(initialFilters);
  const [modal, setModal] = useState(null);
  const [exportUrl, setExportUrl] = useState('');
  useEffect(() => () => { if (exportUrl) URL.revokeObjectURL(exportUrl); }, [exportUrl]);
  const [toast, setToast] = useState('');
  const toastTimer = useRef(null);
  const view = useRef(null);
  const menuButton = useRef(null);
  const dark = theme === 'dark' || (theme === 'system' && systemDark);

  useEffect(() => {
    const media = matchMedia('(prefers-color-scheme: dark)');
    const listener = (event) => setSystemDark(event.matches);
    media.addEventListener('change', listener);
    return () => media.removeEventListener('change', listener);
  }, []);
  useEffect(() => { document.documentElement.dataset.theme = dark ? 'dark' : 'light'; }, [dark]);
  useEffect(() => {
    const sync = () => { setRoute(readRoute()); setDrawer(false); };
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, []);
  useEffect(() => {
    if (route === accountPreferencesRoute) focusAccountProfile();
    else window.scrollTo(0, 0);
    document.title = `Folio — ${navigation.find(([id]) => id === page)[1]}`;
  }, [page, route]);
  useEffect(() => {
    if (!drawer) return;
    const onKey = (event) => { if (event.key === 'Escape') { setDrawer(false); menuButton.current?.focus(); } };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [drawer]);

  function go(destination) {
    setDrawer(false);
    setRoute(destination);
    if (location.hash !== '#' + destination) location.hash = destination;
    if (destination === 'transactions') setFilters(initialFilters);
    if (destination === accountPreferencesRoute && route === destination) focusAccountProfile();
    else view.current?.focus({ preventScroll:true });
  }
  function notify(message) {
    clearTimeout(toastTimer.current);
    setToast(message);
    toastTimer.current = setTimeout(() => setToast(''), 3000);
  }
  function download(rows) {
    try {
      setExportUrl(URL.createObjectURL(exportExcel(rows)));
    } catch {
      notify('Excel export failed, Please try again');
    }
  }
  function deleteTransaction(id) {
    setEntries((current) => current.filter((entry) => entry.id !== id));
    setModal(null);
    notify('Transaction deleted');
  }
  function save(entry, fromScan = false) {
    if (entry.id) {
      setEntries((current) => current.map((old) => old.id === entry.id ? entry : old));
      notify('Transaction updated');
    } else {
      const additions = (Array.isArray(entry) ? entry : [entry]).map((row) => ({ ...row, id:crypto.randomUUID() }));
      setEntries((current) => [...additions, ...current]);
      notify(Array.isArray(entry) ? 'Bill items added to your ledger' : 'Transaction added to your ledger');
    }
    setModal(null);
    if (fromScan) go('transactions');
  }
  const sorted = [...entries].sort((a, b) => b.date.localeCompare(a.date));
  const available = [...new Set([currentMonth, ...sorted.map((entry) => entry.date.slice(0, 7))])].sort().reverse();
  const month = available.includes(selectedMonth) ? selectedMonth : currentMonth;
  const monthRows = sorted.filter((entry) => entry.date.startsWith(month));
  const rows = monthRows.filter((entry) => currencyCode(entry.currency) === currency);
  const previousDate = new Date(month + '-01T00:00:00');
  previousDate.setMonth(previousDate.getMonth() - 1);
  const previousMonth = `${previousDate.getFullYear()}-${String(previousDate.getMonth() + 1).padStart(2, '0')}`;
  const previous = sum(sorted.filter((entry) => entry.date.startsWith(previousMonth) && currencyCode(entry.currency) === currency));
  const period = <Period month={month} setMonth={setMonth} available={available} currency={page === 'overview' ? undefined : currency}/>;
  const select = (entry) => setModal({ entry });
  const width = resizeWidth ?? clampSidebarWidth(Number.isFinite(sidebarWidth) ? sidebarWidth : 244);

  function finishSidebarResize(nextWidth) {
    if (nextWidth !== null) setSidebarWidth(nextWidth);
    setResizeWidth(null);
  }

  return <NumberFormatContext.Provider value={{ locale:format, currency }}><div
    className={`app ${collapsed ? 'collapsed' : ''} ${drawer ? 'drawer-open' : ''} ${resizeWidth !== null ? 'sidebar-resizing' : ''}`}
    style={{ '--sidebar-width': `${width}px` }}
  >
    <a href="#main" className="skip" onClick={(event) => { event.preventDefault(); view.current?.focus(); }}>Skip to content</a>
    <Sidebar {...{page, profile, collapsed, setCollapsed, drawer, go, width}} onCloseDrawer={() => setDrawer(false)} onResize={setResizeWidth} onResizeEnd={finishSidebarResize}/>
    <div className="main-shell">
      <header className="topbar">
        <button ref={menuButton} className="icon-button mobile-menu" aria-label="Toggle navigation" aria-controls="navigation" aria-expanded={drawer} onClick={() => setDrawer(!drawer)}>{drawer ? <X size={18}/> : <BookOpenText size={18}/>}</button>
        <div className="top-actions">
          <ThemeToggle darkMode={dark} onToggle={() => setTheme(dark ? 'light' : 'dark')}/>
          <a className="button primary" href={signInUrl}><LogIn size={16} aria-hidden="true"/>Log In</a>
          <Button icon={ScanLine} variant="primary" onClick={() => go('scan')}>Scan a bill</Button>
        </div>
      </header>
      <main id="main" ref={view} tabIndex={-1}><div className="page" key={page}>
        {page === 'overview' && <Overview {...{rows, month, previous, budget, period, go}} review={() => { go('transactions'); setFilters({ ...initialFilters, status:statuses[1], month, currency }); }} onSelect={select} exportRows={() => download(monthRows)}/>}
        {page === 'transactions' && <Transactions rows={sorted} filters={filters} update={(change) => setFilters((current) => ({ ...current, ...change }))} onSelect={select} onAdd={() => select(newRecord())} onDelete={(entry) => setModal({ deleteEntry:entry })} exportRows={() => download(sorted)}/>}
        {page === 'scan' && <Scan onSave={(entry) => save(entry, true)}/>}
        {page === 'insights' && <Insights {...{rows, month, budget, period}}/>}
        {page === 'assistant' && <Assistant {...{rows, month, budget, period}}/>}
        {page === 'settings' && <Preferences clearRows={() => setEntries([])} {...{profile, setProfile, currency, setCurrency, budget, setBudget, notify}} exportRows={() => download(sorted)}/>}
      </div></main>
    </div>
    {exportUrl && <Dialog className="export-dialog" title="Your Ledger is ready" close={() => setExportUrl('')}>
      <a className="button primary" href={exportUrl} download="folio-transactions.xlsx">Download</a>
    </Dialog>}
    {modal?.deleteEntry && <Dialog title="Delete transaction" close={() => setModal(null)}>
      <p>Delete <strong>{transactionName(modal.deleteEntry)}</strong> ({money(modal.deleteEntry.amount, format, currencyCode(modal.deleteEntry.currency))}, {dateLabel(modal.deleteEntry.date)}) from the ledger? This cannot be undone</p>
      <div className="settings-buttons settings-dialog-actions">
        <Button type="button" autoFocus onClick={() => setModal(null)}>Cancel</Button>
        <Button type="button" className="settings-danger" onClick={() => deleteTransaction(modal.deleteEntry.id)}>Delete transaction</Button>
      </div>
    </Dialog>}
    {modal && !modal.deleteEntry && <Dialog title={modal.help ? 'Using Folio' : modal.entry.id ? 'Transaction details' : 'Add a transaction'} close={() => setModal(null)}>
      {modal.help ? <div className="help-copy"><p>Add an expense manually or scan a receipt, then verify the fields before saving</p><p>Transactions and preferences are stored in this browser. Invoice text is read on your device</p><Button variant="primary" onClick={() => setModal(null)}>Got it</Button></div> :
        <>{modal.entry.id && <div className="dialog-meta"><Badge status={modal.entry.status}/></div>}<EntryForm initial={modal.entry} onSave={save}/></>}
    </Dialog>}
    <div className={`toast ${toast ? 'visible' : ''}`} role="status"><Check size={17}/>{toast}</div>
  </div></NumberFormatContext.Provider>;
}

const baseUrl = import.meta.env.BASE_URL;
const signInUrl = baseUrl + 'sign-in';
const signUpUrl = baseUrl + 'sign-up';

const path = location.pathname.replace(/\/$/, '');
createRoot(document.getElementById('root')).render(
  path === signInUrl || path === signUpUrl
    ? <AuthScreen signInUrl={signInUrl} signUpUrl={signUpUrl} guestUrl={baseUrl}/>
    : <App/>
);
