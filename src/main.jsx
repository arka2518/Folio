import {
  Camera, UserRound, ArrowDownToLine, ArrowDownRight, ArrowRight, ArrowUpRight, BookOpenText, CalendarDays, ChartNoAxesColumnIncreasing, Check, ChevronDown, ChevronRight, CircleAlert, LogIn, CloudUpload, FileText, Moon, PanelLeftClose, PanelLeftOpen, Plus, ReceiptText, ScanLine, Search, Send, Settings, Sparkles, Sun, Wallet, X, ShoppingBasket, Zap, ShoppingBag, Coffee, TrainFront
} from 'lucide-react';
import AuthScreen from './AuthScreen.jsx';
import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/inter';
import overview from './assets/overview.svg';
import transactions from './assets/transactions.svg';
import insights from './assets/insights.svg';
import scanBill from './assets/scan_bill.svg';
import assistant from './assets/assistant.svg';
import settings from './assets/settings.svg';
import folioLogo from './assets/Folio.svg';
import './style.css';
import { exportExcel } from './exportExcel.js';
import { categories, colors, dateLabel, money, monthLabel, months,
  newRecord, ranks, seed, statuses, sum } from './data.js';

const navigation = [
  ['overview', 'Overview', <img src={overview} alt="" className="nav-icon" width={22} height={22} />],
  ['transactions', 'Transactions', <img src={transactions} alt="" className="nav-icon" width={22} height={22} />],
  ['scan', 'Scan a bill', <img src={scanBill} alt="" className="nav-icon" width={22} height={22} />],
  ['insights', 'Insights', <img src={insights} alt="" className="nav-icon" width={22} height={22} />],
  ['assistant', 'AI assistant', <img src={assistant} alt="" className="nav-icon" width={22} height={22} />],
  ['settings', 'Settings', <img src={settings} alt="" className="nav-icon" width={22} height={22} />],
];
const categoryIcons = [ShoppingBasket, ShoppingBag, Zap, Coffee, TrainFront, ReceiptText];

const NumberFormatContext = React.createContext('en-IN');
function useMoney() {
  const locale = React.useContext(NumberFormatContext);
  return amount => money(amount, locale);
}

function useStored(key, fallback) {
  const [value, setValue] = useState(() => {
    try {
      const stored = localStorage.getItem('folio.' + key)
        ?? localStorage.getItem('ledger.' + key)
        ?? localStorage.getItem('ledger' + key);
      return JSON.parse(stored) ?? fallback;
    }
    catch { return fallback; }
  });
  useEffect(() => {
    try { localStorage.setItem('folio.' + key, JSON.stringify(value)); } catch { /* Browser storage may be unavailable. */ }
  }, [key, value]);
  return [value, setValue];
}

function Button({ children, icon: Icon, variant = '', className = '', ...props }) {
  return <button className={`button ${variant} ${className}`} {...props}>{Icon && <Icon size={16} />}{children}</button>;
}
function IconButton({ icon: Icon, label, ...props }) {
  return <button className="icon-button" title={label} aria-label={label} {...props}><Icon size={17} /></button>;
}
function Badge({ status }) {
  return <span className={`badge ${status === statuses[1] ? 'needs-review' : ''}`}><i />{status}</span>;
}
function Heading({ title, subtitle, children }) {
  return <header className="page-head"><div><h1>{title}</h1><p>{subtitle}</p></div>{children && <div className="head-actions">{children}</div>}</header>;
}
function PanelHead({ title, subtitle, children }) {
  return <div className="panel-head"><div><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div>{children}</div>;
}
function Period({ month, setMonth, available }) {
  return <label className="period"><CalendarDays size={15}/><select aria-label="Reporting month" value={month} onChange={(e) => setMonth(e.target.value)}>{available.map((item) => <option key={item} value={item}>{monthLabel(item)}</option>)}</select><ChevronDown size={14}/></label>;
}
function Chart({ rows, month }) {
  const money = useMoney();
  const [active, setActive] = useState(null);
  const [year, number] = month.split('-').map(Number);
  const days = new Date(year, number, 0).getDate();
  const values = Array.from({ length: days }, (_, index) => sum(rows.filter((entry) => Number(entry.date.slice(-2)) === index + 1)));
  const step = Math.max(1, Math.ceil(Math.max(...values) / 4000)) * 1000;
  const dayLabel = (day) => new Date(year, number - 1, day).toLocaleDateString('en-GB', { day:'numeric', month:'short' });
  return <div className="chart" aria-label="Daily spending chart">
    <div className="chart-plot">
      {[4, 3, 2, 1, 0].map((unit) => <div className="grid-line" key={unit} style={{ bottom: unit * 25 + '%' }}><span>{unit ? '₹' + (unit * step / 1000) + 'k' : '₹0'}</span></div>)}
      <div className="bars" onMouseLeave={() => setActive(null)}>{values.map((value, index) => {
        const day = dayLabel(index + 1);
        return <button type="button" className={`bar-cell ${active === index ? 'bar-active' : ''}`} key={index} onMouseEnter={() => setActive(index)} onFocus={() => setActive(index)} onBlur={() => setActive(null)} onClick={() => setActive(index)} aria-label={day + ', ' + money(value)}><span className="bar" style={{ height: value / (step * 4) * 100 + '%' }}/>{active === index && <span className="bar-label">{day} · {money(value)}</span>}</button>;
      })}</div>
    </div>
    <div className="axis">{[1, 5, 10, 15, 20, 25, days].map((day) => <span key={day}>{dayLabel(day)}</span>)}</div>
  </div>;
}
function CategoryPanel({ rows, action }) {
  const money = useMoney();
  const groups = ranks(rows);
  const total = sum(rows);
  return <section className="card category-panel">
    <PanelHead title="Spending by category" subtitle="Share of monthly expenses" />
    {groups.length ? <div className="category-list">{(action ? groups.slice(0, 5) : groups).map(({ label, total: amount, color }) =>
      <div className="category-item" key={label}><div><span><i style={{ background:color }} />{label}</span><strong>{money(amount)}</strong></div><div className="track"><span style={{ width: amount / total * 100 + '%', background:color }} /></div></div>
    )}</div> : <p className="muted empty-inline">No category activity this month.</p>}
    {action && <button className="text-button category-link" onClick={action}>View insights <ArrowRight size={15}/></button>}
  </section>;
}
function LedgerTable({ rows, onSelect }) {
  const money = useMoney();
  return <div className="table-scroll" tabIndex={0} aria-label="Transactions table"><table>
    <thead><tr><th>Vendor</th><th>Date</th><th>Category</th><th className="amount">Amount</th><th>Status</th><th><span className="sr-only">Details</span></th></tr></thead>
    <tbody>{rows.map((row) => {
      const Mark = categoryIcons[categories.indexOf(row.category)] || ReceiptText;
      return <tr key={row.id} onClick={() => onSelect(row)}><td><div className="merchant"><span className="merchant-mark"><Mark size={17}/></span><div><strong>{row.merchant}</strong><small>{row.invoice || 'Manual entry'}</small></div></div></td><td>{dateLabel(row.date)}</td><td>{row.category}</td><td className="amount">{money(row.amount)}</td><td><Badge status={row.status}/></td><td><button className="row-button" aria-label={`Open ${row.merchant} transaction`} onClick={(event) => { event.stopPropagation(); onSelect(row); }}><ChevronRight size={15}/></button></td></tr>;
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
    ['Budget remaining', money(budget - total), ChartNoAxesColumnIncreasing, `of ${money(budget)} monthly budget`],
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
      <section className="card trend-panel"><PanelHead title="Spending trend" subtitle="Daily expenses for the selected month"><span className="chart-key"><i />Expenses</span></PanelHead><Chart key={month} month={month} rows={rows}/></section>
      <CategoryPanel rows={rows} action={() => go('insights')}/>
    </div>
    {pending > 0 && <aside className="review-callout"><span className="review-icon"><CircleAlert size={19}/></span><div><strong>{pending} {pending === 1 ? 'transaction needs' : 'transactions need'} review</strong><p>Verify flagged details to keep your ledger accurate.</p></div><Button onClick={review}>Review transactions <ArrowRight size={15}/></Button></aside>}
    <section className="card transactions-panel"><PanelHead title="Recent transactions" subtitle="Your latest recorded expenses"><button className="text-button" onClick={() => go('transactions')}>View all <ArrowRight size={15}/></button></PanelHead>
      {rows.length ? <LedgerTable rows={rows.slice(0, 5)} onSelect={onSelect}/> : <p className="empty-inline muted">No expenses recorded this month.</p>}
    </section>
    {rows.some((item) => item.sample) && <p className="sample-note">This workspace includes sample transactions.</p>}
  </>;
}
function Transactions({ rows, filters, update, onSelect, onAdd, exportRows }) {
  const { query, category, status, month } = filters;
  const visible = rows.filter((row) => `${row.merchant} ${row.invoice}`.toLowerCase().includes(query.trim().toLowerCase()) && (!category || row.category === category) && (!status || row.status === status) && (!month || row.date.startsWith(month)));
  return <>
    <Heading title="Transactions" subtitle="Search, filter, and review your recorded expenses"><Button icon={ArrowDownToLine} onClick={exportRows}>Export Excel</Button><Button icon={Plus} variant="primary" onClick={onAdd}>Add transaction</Button></Heading>
    <section className="card transactions-panel">
      <PanelHead title="Transaction ledger" subtitle={`Showing ${visible.length} of ${rows.length} transactions`} />
      <div className="filters">
        <label className="search"><Search size={16}/><input aria-label="Search transactions" placeholder="Search vendor or invoice" value={query} onChange={(e) => update({ query:e.target.value })}/></label>
        <select aria-label="Filter by category" value={category} onChange={(e) => update({ category:e.target.value })}><option value="">All categories</option>{categories.map((x) => <option key={x}>{x}</option>)}</select>
        <select aria-label="Filter by status" value={status} onChange={(e) => update({ status:e.target.value })}><option value="">Status</option>{statuses.map((x) => <option key={x}>{x}</option>)}</select>
        {month && <span className="muted">{monthLabel(month)}</span>}
        {(query || category || status || month) && <button className="text-button" onClick={() => update(initialFilters)}>Clear filters</button>}
      </div>
      {visible.length ? <LedgerTable rows={visible} onSelect={onSelect}/> : <div className="empty-state"><Search size={24}/><strong>No matching transactions</strong><span>Change the filters or add an expense.</span></div>}
    </section>
  </>;
}

function EntryForm({ initial, onSave, scan = false }) {
  const [form, setForm] = useState(initial);
  const set = (e) => setForm({ ...form, [e.target.name]:e.target.value });
  const submit = (e) => {
    e.preventDefault();
    if (!form.merchant.trim()) {
      const input = e.currentTarget.elements.merchant;
      input.setCustomValidity('Enter a vendor name');
      input.reportValidity();
      return;
    }
    onSave({ ...form, merchant:form.merchant.trim(), invoice:form.invoice.trim(), amount:Number(form.amount), status:'Verified' });
  };
  return <form className="entry-form" onSubmit={submit}>
    <label className="full">Vendor<input name="merchant" required maxLength="100" value={form.merchant} onChange={(e) => { e.target.setCustomValidity(''); set(e); }} placeholder="Vendor name"/></label>
    <label>Amount (INR)<input name="amount" type="number" min="0.01" step="0.01" required value={form.amount} onChange={set} placeholder="0.00"/></label>
    <label>Invoice date<input name="date" type="date" required value={form.date} onChange={set}/></label>
    <label>Category<select name="category" value={form.category} onChange={set}>{categories.map((item) => <option key={item}>{item}</option>)}</select></label>
    <label>Invoice ID<input name="invoice" maxLength="80" value={form.invoice} onChange={set} placeholder="Optional"/></label>
    <div className="form-actions full"><Button variant="primary" icon={Check} type="submit">{scan ? 'Confirm and add to ledger' : initial.status === statuses[1] ? 'Verify and save' : 'Save transaction'}</Button></div>
  </form>;
}

function Scan({ onSave }) {
  const input = useRef(null);
  const job = useRef(0);
  const [scan, setScan] = useState(null);
  const [drag, setDrag] = useState(false);
  const [error, setError] = useState('');
  const [preview, setPreview] = useState('');
  useEffect(() => {
    if (!scan?.file) { setPreview(''); return; }
    const url = URL.createObjectURL(scan.file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [scan?.file]);
  useEffect(() => () => { job.current += 1; }, []);

  async function upload(file) {
    if (!file) return;
    if (!/\.(jpe?g|png|pdf)$/i.test(file.name)) { setError('Choose a JPG, PNG, or PDF document'); return; }
    if (file.size > 10 * 1024 * 1024) { setError('Choose a file under 10 MB'); return; }
    setError('');
    const current = ++job.current;
    setScan({ file, progress:0, id:current });
    try {
      const { extractInvoice } = await import('./scanner.js');
      const values = await extractInvoice(file, (progress) => {
        if (job.current === current) setScan((state) => ({ ...state, progress }));
      });
      if (job.current === current) {
        if (!values.amount && !values.merchant) setError('No invoice details were detected. Enter them below using your source document');
        setScan({ file, values, id:current });
      }
    } catch {
      if (job.current === current) {
        setError('We couldn’t read this document. Enter the details manually or choose another file');
        setScan({ file, values:{ ...newRecord(), date:'' }, id:current });
      }
    }
  }
  function useSample() {
    setError('');
    setScan({ demo:true, id:++job.current, values:{ ...newRecord(), merchant:'Greenhouse Market', amount:'845.50', invoice:'DEMO-104', category:'Groceries' } });
  }
  const steps = [['Upload document','Choose a receipt or invoice'], ['Extract details','Read information from the document'], ['Review and save','Confirm the fields before recording']];
  const phase = scan?.values ? 2 : scan ? 1 : 0;
  return <>
    <Heading title="Scan a bill" subtitle="Review the details from an invoice before adding it to your ledger"/>
    <div className="dashboard-grid scan-grid">
      <section className="card info-panel">
        <PanelHead title="Upload your document" subtitle="JPG, PNG, or PDF · Up to 10 MB"/>
        <div className={`upload ${drag ? 'drag' : ''}`} onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setDrag(false); }} onDrop={(e) => { e.preventDefault(); setDrag(false); upload(e.dataTransfer.files[0]); }}>
          <span className="upload-icon"><CloudUpload size={25}/></span><h3>Drop your invoice here</h3><p>or choose a file from your device</p>
          <Button variant="primary" onClick={() => input.current.click()}>Choose file</Button>
          <input ref={input} type="file" accept=".jpg,.jpeg,.png,.pdf" hidden onChange={(e) => { upload(e.target.files[0]); e.target.value=''; }}/>
          <button className="text-button" onClick={useSample}>Try a sample invoice <ArrowRight size={14}/></button>
        </div>
        <ol className="steps">{steps.map(([name, detail], i) => <li className={phase === i ? 'current' : ''} aria-current={phase === i ? 'step' : undefined} key={name}><span>{phase > i ? <Check size={14}/> : i + 1}</span><div><strong>{name}</strong><small>{detail}</small></div></li>)}</ol>
      </section>
      <section className="card info-panel">
        <PanelHead title="Extraction preview" subtitle={scan?.demo ? 'Sample invoice' : scan?.file?.name || 'Waiting for a document'}/>
        {preview && scan?.file && <div className="source-preview">{/\.pdf$/i.test(scan.file.name) ? <a href={preview} target="_blank" rel="noreferrer"><FileText size={17}/> Open source PDF <ArrowUpRight size={14}/></a> : <img src={preview} alt="Uploaded invoice"/>}</div>}
        {error && <div className="inline-notice" role="status"><CircleAlert size={17}/>{error}</div>}
        {scan && !scan.values && <div className="empty-state" role="status"><ScanLine size={26}/><strong>Reading invoice…</strong><progress aria-label="Extraction progress" value={scan.progress || undefined} max="100"/></div>}
        {scan?.values && <><div className="inline-notice"><CircleAlert size={17}/>{scan.demo ? 'These details are sample data' : 'Check the extracted values against your invoice'}</div><EntryForm key={scan.id} initial={scan.values} onSave={(entry) => onSave({...entry, sample:scan.demo})} scan/></>}
        {!scan && <div className="empty-state"><FileText size={27}/><strong>No document selected</strong><span>Extracted fields will appear here for review</span></div>}
      </section>
    </div>
  </>;
}

function Insights({ rows, month, budget, period }) {
  const money = useMoney();
  const total = sum(rows);
  const groups = ranks(rows);
  const budgetUsed = Math.round(total / budget * 100);
  return <>
    <Heading title="Spending insights" subtitle="Understand where your money goes each month">{period}</Heading>
    <div className="insight-metrics">{[['Monthly expenses',money(total)],['Average transaction',money(rows.length ? Math.round(total / rows.length) : 0)],['Largest category',groups[0]?.label || '—']].map(([label, value]) => <div className="card metric" key={label}><span>{label}</span><strong>{value}</strong></div>)}</div>
    <div className="dashboard-grid"><section className="card trend-panel"><PanelHead title="Daily spending" subtitle={monthLabel(month)}/><Chart key={month} rows={rows} month={month}/></section><CategoryPanel rows={rows}/></div>
    <section className="card info-panel budget-card"><PanelHead title="Monthly budget" subtitle={`${money(total)} spent of ${money(budget)}`}><strong>{budgetUsed}% used</strong></PanelHead><div className="track"><span style={{ width:Math.min(budgetUsed, 100) + '%', background:budgetUsed > 100 ? 'var(--danger)' : colors[0] }}/></div></section>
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
  if (/budget|remain|left/.test(q)) return total > budget ? `Expenses are ${money(total - budget)} over your monthly budget` : `You have ${money(budget - total)} remaining in your ${money(budget)} monthly budget`;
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
      {messages.length === 0 && <div className="assistant-welcome"><span className="assistant-mark"><img src={assistant} alt="" /></span><h2>What would you like to know?</h2><p>Explore your expenses for {monthLabel(month)}</p></div>}
      {messages.length > 0 && <div className="messages" ref={messagesEl} aria-live="polite">{messages.map(({ question, answer }, i) => <React.Fragment key={i}><p className="bubble user">{question}</p><div className="assistant-answer"><Sparkles size={17}/><p>{answer}</p></div></React.Fragment>)}</div>}
      <form className="chat-form" onSubmit={(event) => { event.preventDefault(); ask(query); }}>
        <textarea aria-label="Ask a question" rows={2} value={query} onChange={(event) => setQuery(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) { event.preventDefault(); ask(query); } }} placeholder="Ask about your expenses…" maxLength={300}/>
        <button className="send-message" aria-label="Send message" disabled={!query.trim()}><Send size={17}/></button>
      </form>
      {!messages.length && <div className="suggestions">{['How much did I spend?', 'What is my largest category?', 'How much budget is left?'].map((prompt) => <Button key={prompt} onClick={() => ask(prompt)}>{prompt}</Button>)}</div>}
    </section>
  </>;
}
const languageOptions = [['en-IN','English (India)'],['en-US','English (US)'],['en-GB','English (UK)']].map(([value,label]) => <option key={value} value={value}>{label}</option>);

function ProfileCard({ notify, profile, setProfile }) {
  const [draft, setDraft] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const fileInput = useRef(null);
  const shown = draft || profile;

  async function choosePhoto(event) {
    const file = event.target.files[0];
    event.target.value = '';
    if (!file) return;
    setError('');
    setBusy(true);
    try {
      const image = await createImageBitmap(file);
      try {
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = 256;
        const side = Math.min(image.width, image.height);
        canvas.getContext('2d').drawImage(image, (image.width - side)/2, (image.height - side)/2, side, side, 0, 0, 256, 256);
        const photo = canvas.toDataURL('image/jpeg', 0.85);
        setDraft(current => ({ ...(current || profile), photo }));
      } finally { image.close(); }
    } catch { setError('Choose a readable JPG, PNG, or WebP photo'); }
    finally { setBusy(false); }
  }

  function save(event) {
    event.preventDefault();
    try {
      localStorage.setItem('folio.profile', JSON.stringify(draft));
      setProfile(draft);
      setDraft(null);
      setError('');
      notify('Profile saved in this browser');
    } catch { setError('Browser storage is full or unavailable. Your changes are still here'); }
  }

  return <section className="card profile-card" aria-label="Your profile">
    {!draft && <Button className="profile-edit-trigger" disabled={busy} onClick={() => setDraft({...profile})}>Edit profile</Button>}
    <div className="profile-body">
      <button className="profile-photo" aria-label="Change profile picture" disabled={busy} onClick={() => fileInput.current.click()}>
        {shown.photo ? <img src={shown.photo} alt=""/> : <UserRound size={32}/>}
        <span><Camera size={14}/></span>
      </button>
      <input ref={fileInput} type="file" hidden accept="image/jpeg,image/png,image/webp" onChange={choosePhoto}/>
      {error && <p role="alert">{error}</p>}
      {draft ? <form className="profile-edit" onSubmit={save}>
        {[['name','Name','text'],['email','Email','email'],['phone','Phone number','tel'],['birthday','Date of birth','date']].map(([key,label,type]) =>
          <label key={key}>{label}<input type={type} maxLength={key === 'phone' ? 40 : 254} value={draft[key] || ''} onChange={event => setDraft({...draft,[key]:event.target.value})}/></label>
        )}
        <label>Language<select value={draft.language || 'en-IN'} onChange={e => setDraft({...draft, language:e.target.value})}>{languageOptions}</select></label>
        <div><Button variant="primary" disabled={busy}>Save profile</Button> <Button type="button" disabled={busy} onClick={() => { setDraft(null); setError(''); }}>Cancel</Button></div>
      </form> : <>
        <h2>{profile.name || 'Your profile'}</h2>
        <dl><dt>Email</dt><dd>{profile.email || 'Not added'}</dd><dt>Phone number</dt><dd>{profile.phone || 'Not added'}</dd></dl>
        <label>Date of birth<input type="date" readOnly value={profile.birthday || ''}/></label>
        <label>Language<select disabled value={profile.language || 'en-IN'}>{languageOptions}</select></label>
      </>}
    </div>
  </section>;
}
function Preferences({ profile, setProfile, budget, setBudget, notify, exportRows, clearRows, format, setFormat }) {
  const [amount, setAmount] = useState(budget);
  const [feedback, setFeedback] = useStored('feedback-draft', '');
  const [alerts, setAlerts] = useStored('notification-preferences', { invoice:true, summary:true, email:false });
  const [editing, setEditing] = useState('');
  return <>
    <Heading title="Settings" subtitle="Manage your Folio preferences"/>
    <div className="settings-board">
      <ProfileCard {...{ notify, profile, setProfile }}/>
      <div className="settings-stack">
        <section className="card settings-box"><h2>Notification preferences</h2>
          {[['invoice','Invoice ready for review'],['summary','Monthly spending summary'],['email','Email notifications']].map(([key,label]) =>
            <div className="setting-line" key={key}><span>{label}</span><Button aria-label={label} aria-pressed={alerts[key]} variant={alerts[key] ? 'primary' : ''} onClick={() => setAlerts(prev => ({...prev,[key]:!prev[key]}))}>{alerts[key] ? 'On' : 'Off'}</Button></div>)}
        </section>
        <section className="card settings-box"><h2>Data management</h2><div className="settings-buttons"><Button onClick={exportRows}>Export Excel</Button><Button onClick={() => setEditing('Delete transactions')}>Delete data</Button></div></section>
        <section className="card settings-box"><h2>Currency settings</h2>
          <label>Default currency<input readOnly value="INR — Indian Rupee"/></label>
          <label>Number format<select value={format} onChange={e => setFormat(e.target.value)}><option value="en-IN">1,23,456.78</option><option value="en-US">123,456.78</option><option value="de-DE">123.456,78</option></select></label>
        </section>
      </div>
      <div className="settings-stack">
        <section className="card settings-box"><h2>Security and privacy</h2>
          <div className="setting-line"><span>Two-step verification</span><small>Unavailable</small></div>
          <div className="setting-line"><span>Keep original uploads</span><small>Off</small></div>
          <form onSubmit={e => { e.preventDefault(); setBudget(Number(amount)); notify('Monthly budget updated'); }}>
            <label htmlFor="monthly-limit">Monthly budget</label><div className="settings-buttons"><input id="monthly-limit" type="number" min="1" step="1" required value={amount} onChange={e => setAmount(e.target.value)}/><Button variant="primary">Save budget</Button></div>
          </form>
        </section>
        <section className="card settings-box account-actions"><div className="setting-line"><div><h2>Feedback</h2><p>Share feedback by email</p></div><Button onClick={() => setEditing('Feedback')}>Write feedback</Button></div>
          <div className="setting-line"><div><h2>Sign out</h2><p>End your Folio session</p></div><a className="button" href={import.meta.env.VITE_SIGN_OUT_URL || '/signout-with-chatgpt?return_to=%2F'} target="_top">Sign out</a></div>
        </section>
      </div>
    </div>
    {editing === 'Delete transactions' && <Dialog title={editing} close={() => setEditing('')}><p>Delete all transactions saved in this browser? This cannot be undone.</p><div className="settings-buttons"><Button onClick={() => setEditing('')}>Cancel</Button><Button variant="primary" onClick={() => { clearRows(); setEditing(''); notify('Transactions deleted'); }}>Delete transactions</Button></div></Dialog>}
    {editing === 'Feedback' && <Dialog title={editing} close={() => setEditing('')}>
        <div className="feedback-form"><label>Your feedback<textarea rows={5} maxLength={1500} value={feedback} onChange={event => setFeedback(event.target.value)}/></label><p>Choose a recipient in your email app.</p><a className="button" href={feedback.trim() ? 'mailto:' + encodeURIComponent(import.meta.env.VITE_FEEDBACK_EMAIL || '') + '?subject=Folio%20feedback&body=' + encodeURIComponent(feedback) : undefined} aria-disabled={!feedback.trim()}>Open email draft</a></div>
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

const initialFilters = { query:'', category:'', status:'', month:'' };
const readPage = () => location.hash === "#auth" ? "auth" : navigation.some(([id]) => '#' + id === location.hash) ? location.hash.slice(1) : 'overview';

function App() {
  const [format, setFormat] = useStored('number-format', 'en-IN');
  const [profile, setProfile] = useStored('profile', { name:'', email:'', phone:'', photo:'' });
  const displayName = profile.name?.trim() || 'Personal ledger';
  const [page, setPage] = useState(readPage);
  const [month, setMonth] = useState(months[0]);
  const [entries, setEntries] = useStored('records-v1', seed);
  const [theme, setTheme] = useStored('theme', 'light');
  const [collapsed, setCollapsed] = useStored('collapsed', false);
  const [budget, setBudget] = useStored('budget', 25000);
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
    const sync = () => { setPage(readPage()); setDrawer(false); };
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, []);
  useEffect(() => { window.scrollTo(0, 0); document.title = page === "auth" ? "Folio — Account access" : `Folio — ${navigation.find(([id]) => id === page)[1]}`; }, [page]);
  useEffect(() => {
    if (!drawer) return;
    const onKey = (event) => { if (event.key === 'Escape') { setDrawer(false); menuButton.current?.focus(); } };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [drawer]);

  function go(destination) {
    setDrawer(false);
    setPage(destination);
    if (location.hash !== '#' + destination) location.hash = destination;
    if (destination === 'transactions') setFilters(initialFilters);
    view.current?.focus({ preventScroll:true });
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
      notify('Excel export failed. Please try again.');
    }
  }
  function save(entry, fromScan = false) {
    setEntries((current) => entry.id ? current.map((old) => old.id === entry.id ? entry : old) : [{ ...entry, id:crypto.randomUUID() }, ...current]);
    setModal(null);
    notify(entry.id ? 'Transaction updated' : 'Transaction added to your ledger');
    if (fromScan) go('transactions');
  }
  const sorted = [...entries].sort((a, b) => b.date.localeCompare(a.date));
  const rows = sorted.filter((entry) => entry.date.startsWith(month));
  const previousDate = new Date(month + '-01T00:00:00');
  previousDate.setMonth(previousDate.getMonth() - 1);
  const previousMonth = `${previousDate.getFullYear()}-${String(previousDate.getMonth() + 1).padStart(2, '0')}`;
  const previous = sum(sorted.filter((entry) => entry.date.startsWith(previousMonth)));
  const available = [...new Set([...months, ...sorted.map((entry) => entry.date.slice(0, 7))])].sort().reverse();
  const period = <Period month={month} setMonth={setMonth} available={available}/>;
  const select = (entry) => setModal({ entry });
  const navLink = ([id, name, Icon]) => <a href={'#' + id} key={id} title={collapsed ? name : undefined} aria-current={page === id ? 'page' : undefined} onClick={(event) => { event.preventDefault(); go(id); }}>{Icon}<span>{name}</span></a>;

  if (page === "auth") return <AuthScreen/>;
  return <NumberFormatContext.Provider value={format}><div className={`app ${collapsed ? 'collapsed' : ''} ${drawer ? 'drawer-open' : ''}`}>
    <a href="#main" className="skip" onClick={(event) => { event.preventDefault(); view.current?.focus(); }}>Skip to content</a>
    {drawer && <button tabIndex={-1} className="scrim" aria-label="Close navigation" onClick={() => setDrawer(false)}/>}
    <aside className="sidebar" id="navigation">
      <div className="sidebar-heading"><a className="brand" href="#overview" onClick={(event) => { event.preventDefault(); if (collapsed) setCollapsed(false); else go('overview'); }} aria-label={collapsed ? "Open Folio sidebar" : "Folio overview"}><img className="brand-mark" src={folioLogo} alt="" width={42} height={42}/><span className="brand-text"><strong>Folio</strong><small>Expense workspace</small></span></a><IconButton icon={collapsed ? PanelLeftOpen : PanelLeftClose} label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} aria-expanded={!collapsed} onClick={() => setCollapsed(!collapsed)}/></div>
      <nav aria-label="Main navigation">{navigation.map(navLink)}</nav>
      <div className="sidebar-footer"><div className="workspace"><span className="avatar" aria-hidden="true">{profile.photo ? <img src={profile.photo} alt=""/> : displayName[0].toLocaleUpperCase()}</span><span className="workspace-text"><strong title={displayName}>{displayName}</strong><small>Private workspace</small></span></div></div>
    </aside>
    <div className="main-shell">
      <header className="topbar"><div className="breadcrumbs"><button ref={menuButton} className="icon-button mobile-menu" aria-label="Toggle navigation" aria-controls="navigation" aria-expanded={drawer} onClick={() => setDrawer(!drawer)}>{drawer ? <X size={18}/> : <BookOpenText size={18}/>}</button><button className="crumb-brand" aria-label="Open Folio sidebar" onClick={() => setCollapsed(false)}><BookOpenText size={15}/></button><span className="crumb-root">Workspace</span><ChevronRight size={13} className="crumb-root"/><strong>{navigation.find(([id]) => id === page)[1]}</strong></div><div className="top-actions"><IconButton icon={dark ? Sun : Moon} label={dark ? 'Switch to light theme' : 'Switch to dark theme'} onClick={() => setTheme(dark ? 'light' : 'dark')}/><Button icon={LogIn} variant="primary" onClick={() => go('auth')}>Log In</Button><Button icon={ScanLine} variant="primary" onClick={() => go('scan')}>Scan a bill</Button></div></header>
      <main id="main" ref={view} tabIndex={-1}><div className="page" key={page}>
        {page === 'overview' && <Overview {...{rows, month, previous, budget, period, go}} review={() => { go('transactions'); setFilters({ ...initialFilters, status:statuses[1], month }); }} onSelect={select} exportRows={() => download(rows)}/>}
        {page === 'transactions' && <Transactions rows={sorted} filters={filters} update={(change) => setFilters((current) => ({ ...current, ...change }))} onSelect={select} onAdd={() => select(newRecord())} exportRows={() => download(sorted)}/>}
        {page === 'scan' && <Scan onSave={(entry) => save(entry, true)}/>}
        {page === 'insights' && <Insights {...{rows, month, budget, period}}/>}
        {page === 'assistant' && <Assistant {...{rows, month, budget, period}}/>}
        {page === 'settings' && <Preferences clearRows={() => setEntries([])} {...{format, setFormat, profile, setProfile, budget, setBudget, notify}} exportRows={() => download(sorted)}/>}
      </div></main>
    </div>
    {exportUrl && <Dialog className="export-dialog" title="Your Ledger is ready" close={() => setExportUrl('')}>
      <a className="button primary" href={exportUrl} download="folio-transactions.xlsx">Download</a>
    </Dialog>}
    {modal && <Dialog title={modal.help ? 'Using Folio' : modal.entry.id ? 'Transaction details' : 'Add a transaction'} close={() => setModal(null)}>
      {modal.help ? <div className="help-copy"><p>Folio starts with sample transactions. Add an expense manually or scan a receipt, then verify the fields before saving.</p><p>Transactions and preferences are stored in this browser. Invoice text is read on your device.</p><Button variant="primary" onClick={() => setModal(null)}>Got it</Button></div> :
        <>{modal.entry.id && <div className="dialog-meta"><Badge status={modal.entry.status}/>{modal.entry.sample && <span>Sample transaction</span>}</div>}<EntryForm initial={modal.entry} onSave={save}/></>}
    </Dialog>}
    <div className={`toast ${toast ? 'visible' : ''}`} role="status"><Check size={17}/>{toast}</div>
  </div></NumberFormatContext.Provider>;
}

createRoot(document.getElementById('root')).render(<App/>);
