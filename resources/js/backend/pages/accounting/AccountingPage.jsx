import React, { useEffect, useState } from 'react';
import { Head } from '@inertiajs/react';
import Link from '@/shared/CachedLink';
import { apiRequest, getAccessToken } from '@/shared/apiClient';

const BASE = '/api/accounting';
const names = { overview: 'Accounting & Expenses', items: 'Accounting Items', heads: 'Expense Heads', 'purchase-orders': 'Purchase Orders', bills: 'Payable Bills', payments: 'Supplier Payments & Advances', ious: 'IOU / Advance Vouchers', sales: 'Monthly Sales', 'cash-entries': 'Cash Receipts & Opening Balances', ledger: 'General Ledger', 'supplier-ledger': 'Supplier Ledger', 'profit-loss': 'Profit & Loss', 'cash-flow': 'Cash Flow' };
const types = { 'purchase-orders': 'purchase_order', bills: 'bill', ious: 'iou' };
const statuses = { 'purchase-orders': ['open', 'billed'], bills: ['unpaid', 'partially_paid', 'paid'], ious: ['open', 'settled'], payments: ['pending', 'cleared', 'cancelled'] };
const today = () => new Date().toLocaleDateString('en-CA');
const money = value => Number(value || 0).toLocaleString('en-BD', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const label = value => String(value || '').replaceAll('_', ' ').replace(/\b\w/g, c => c.toUpperCase());
const call = (path, options) => apiRequest(BASE + path, { auth: true, ...options });
const blankLine = () => ({ item_id: '', head_id: '', description: '', quantity: '1', rate: '' });
const pathFor = section => types[section] ? `/documents/${types[section]}` : ['items', 'heads'].includes(section) ? `/catalog/${section}` : ['profit-loss', 'cash-flow', 'ledger', 'supplier-ledger'].includes(section) ? `/reports/${section}` : `/${section}`;

function Field({ title, value, onChange, options, type = 'text', required = true, ...props }) {
    return <label className="grid gap-1 text-sm"><span>{title}</span>{options ? <select className="select select-bordered w-full" value={value ?? ''} onChange={e => onChange(e.target.value)} required={required} {...props}><option value="">Select…</option>{options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</select> : <input className="input input-bordered w-full" type={type} value={value ?? ''} onChange={e => onChange(e.target.value)} required={required} {...props} />}</label>;
}

function Lines({ lines, setLines, lookups, expense, allowEmpty = false }) {
    const update = (index, key, value) => setLines(lines.map((line, i) => i === index ? { ...line, [key]: value } : line));
    return <div className="col-span-full space-y-3"><h3 className="font-bold">Itemized details</h3>{lines.map((line, i) => <div key={i} className="grid gap-2 rounded-box border border-base-300 p-3 md:grid-cols-3 xl:grid-cols-6">
        <Field title="Item (optional)" required={false} value={line.item_id} onChange={v => { const item = lookups.items.find(item => String(item.id) === v); setLines(lines.map((l, n) => n === i ? { ...l, item_id: v, description: item?.name || l.description } : l)); }} options={lookups.items.map(item => ({ value: item.id, label: `${item.code} — ${item.name} (${item.unit})` }))} />
        {expense && <Field title="Expense head" value={line.head_id} onChange={v => update(i, 'head_id', v)} options={lookups.heads.map(h => ({ value: h.id, label: `${label(h.group)} / ${h.name}` }))} />}
        <Field title="Description" value={line.description} onChange={v => update(i, 'description', v)} maxLength={255} />
        <Field title="Quantity" type="number" min="0.0001" step="0.0001" value={line.quantity} onChange={v => update(i, 'quantity', v)} />
        <Field title="Rate (BDT)" type="number" min="0.01" step="0.01" value={line.rate} onChange={v => update(i, 'rate', v)} />
        <div className="flex items-end justify-between gap-2"><span className="py-3">{money(Math.round(Number(line.quantity) * Number(line.rate) * 100) / 100)}</span><button type="button" className="btn btn-ghost btn-sm" disabled={!allowEmpty && lines.length === 1} onClick={() => setLines(lines.filter((_, n) => n !== i))}>Remove</button></div>
    </div>)}<div className="flex justify-between"><button type="button" className="btn btn-outline btn-sm" onClick={() => setLines([...lines, blankLine()])}>Add line</button><strong>Total BDT {money(lines.reduce((sum, l) => sum + Math.round(Number(l.quantity) * Number(l.rate) * 100) / 100, 0))}</strong></div></div>;
}

function EntryForm({ section, lookups, edit, onSave, onClose, busy }) {
    const [form, setForm] = useState(edit || { date: today(), year: new Date().getFullYear(), month: new Date().getMonth() + 1, kind: section === 'cash-entries' ? 'receipt' : 'payment', method: 'cash', direction: 'in', group: 'raw_material', returned_amount: '0', reimbursement_amount: '0', settled_date: today() });
    const [lines, setLines] = useState([blankLine()]);
    const set = (key, value) => setForm(f => ({ ...f, [key]: value, ...(key === 'supplier_id' || key === 'kind' ? { bill_id: '', advance_id: '', purchase_order_id: '' } : {}) }));
    const field = (key, title, extra = {}) => <Field key={key} title={title} value={form[key]} onChange={v => set(key, v)} {...extra} />;
    const amount = (key = 'amount', title = 'Amount (BDT)') => field(key, title, { type: 'number', min: key === 'amount' ? section === 'sales' ? '0' : '0.01' : '0', step: '0.01' });
    const supplierOptions = lookups.suppliers.map(s => ({ value: s.id, label: s.company_name }));
    const billOptions = lookups.bills.filter(b => String(b.supplier_id) === String(form.supplier_id) && Number(b.due) > 0).map(b => ({ value: b.id, label: `${b.number} — Due ${money(b.due)}` }));
    const advanceOptions = lookups.advances.filter(a => String(a.supplier_id) === String(form.supplier_id) && Number(a.available) > 0).map(a => ({ value: a.id, label: `#${a.id} — Available ${money(a.available)}` }));
    const isSettlement = section === 'settle';
    const submit = e => {
        e.preventDefault();
        const body = Object.fromEntries(Object.entries(form).filter(([k, v]) => v !== '' && !['id', 'created_at', 'updated_at'].includes(k)));
        if (['purchase-orders', 'bills', 'settle'].includes(section)) body.lines = lines.map(l => Object.fromEntries(Object.entries(l).filter(([, v]) => v !== '')));
        // Send only fields used by this transaction.
        if (section === 'ious') { delete body.supplier_id; delete body.purchase_order_id; }
        if (section === 'payments') { if (body.kind !== 'payment') delete body.bill_id; if (body.kind !== 'refund') delete body.advance_id; if (body.method !== 'cheque') delete body.cheque_date; }
        onSave(body);
    };
    return <form onSubmit={submit} className="card border border-base-300 bg-base-100 shadow-sm print:hidden"><div className="card-body grid gap-4 md:grid-cols-2 xl:grid-cols-3"><h2 className="col-span-full text-xl font-bold">{isSettlement ? `Settle ${edit.number} / Advance BDT ${money(edit.amount)}` : edit ? 'Edit record' : `New ${names[section] || 'advance adjustment'}`}</h2>
        {['items', 'heads'].includes(section) && <>{field('name', 'Name', { maxLength: 255 })}{section === 'items' ? <>{field('code', 'Code', { maxLength: 100 })}{field('category', 'Category')}{field('unit', 'Unit')}</> : field('group', 'Reporting group', { options: ['raw_material', 'factory_overhead', 'administration'].map(v => ({ value: v, label: label(v) })) })}</>}
        {types[section] && <>{field('number', 'Document / voucher number')}{field('date', 'Date', { type: 'date' })}{section === 'ious' ? <>{field('recipient', 'Employee / recipient')}{amount()}</> : field('supplier_id', 'Supplier', { options: supplierOptions })}{section === 'bills' && field('purchase_order_id', 'Purchase order (optional)', { required: false, options: lookups.purchase_orders.filter(p => String(p.supplier_id) === String(form.supplier_id)).map(p => ({ value: p.id, label: p.number })) })}{field('remarks', 'Remarks', { required: false })}</>}
        {section === 'payments' && <>{field('kind', 'Type', { options: ['payment', 'advance', 'refund'].map(v => ({ value: v, label: label(v) })) })}{field('supplier_id', 'Supplier', { options: supplierOptions })}{form.kind === 'payment' && field('bill_id', 'Bill', { options: billOptions })}{form.kind === 'refund' && field('advance_id', 'Original advance', { options: advanceOptions })}{field('date', 'Payment date', { type: 'date' })}{amount()}{field('method', 'Method', { options: ['cash', 'bank', 'mobile', 'cheque'].map(v => ({ value: v, label: label(v) })) })}{field('reference', 'Reference / cheque number', { required: form.method === 'cheque' })}{form.method === 'cheque' && field('cheque_date', 'Cheque date', { type: 'date' })}{field('remarks', 'Remarks', { required: false })}<p className="col-span-full text-sm text-base-content/70">Cheques remain pending until cleared. Pending amounts reserve the bill balance.</p></>}
        {section === 'adjustments' && <>{field('supplier_id', 'Supplier', { options: supplierOptions })}{field('advance_id', 'Cleared advance', { options: advanceOptions })}{field('bill_id', 'Bill', { options: billOptions })}{field('date', 'Adjustment date', { type: 'date' })}{amount()}</>}
        {isSettlement && <>{field('settled_date', 'Settlement date', { type: 'date' })}{amount('returned_amount', 'Cash returned (BDT)')}{amount('reimbursement_amount', 'Additional reimbursement (BDT)')}<p className="col-span-full text-sm">Enter the actual return or reimbursement. The voucher closes only when all amounts reconcile.</p></>}
        {['purchase-orders', 'bills', 'settle'].includes(section) && <Lines lines={lines} setLines={setLines} lookups={lookups} expense={section !== 'purchase-orders'} allowEmpty={isSettlement} />}
        {section === 'sales' && <>{field('year', 'Year', { type: 'number', min: 2000, max: 2100 })}{field('month', 'Month', { type: 'number', min: 1, max: 12 })}{field('category', 'Product category', { options: ['hook', 'wax_yarn', 'lock_string'].map(v => ({ value: v, label: label(v) })) })}{amount()}<p className="col-span-full text-sm">Saving the same month and category updates its sales total.</p></>}
        {section === 'cash-entries' && <>{field('date', 'Date', { type: 'date' })}{field('kind', 'Type', { options: ['receipt', 'opening_balance'].map(v => ({ value: v, label: label(v) })) })}{field('direction', 'Direction', { options: (form.kind === 'receipt' ? ['in'] : ['in', 'out']).map(v => ({ value: v, label: v === 'in' ? 'Inflow / positive balance' : 'Outflow / negative balance' })) })}{amount()}{field('reference', 'Reference')}<p className="col-span-full text-sm">Opening balances post against opening equity. Receipts post to Unallocated receipts; use a journal to allocate them to receivables or the appropriate account.</p></>}
        <div className="col-span-full flex gap-2"><button className="btn btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Save'}</button><button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button></div>
    </div></form>;
}

function DataTable({ columns, rows }) {
    return <div className="overflow-x-auto"><table className="table table-zebra table-sm"><thead><tr>{columns.map(c => <th key={c.key}>{c.title || label(c.key)}</th>)}</tr></thead><tbody>{rows.map((row, i) => <tr key={row.id ?? i}>{columns.map(c => <td key={c.key}>{c.render ? c.render(row) : row[c.key] ?? '—'}</td>)}</tr>)}{!rows.length && <tr><td colSpan={columns.length} className="py-8 text-center text-base-content/60">No records found.</td></tr>}</tbody></table></div>;
}

function Report({ section, data }) {
    if (!data) return null;
    if (section === 'profit-loss') {
        const rows = [];
        for (const category of ['hook', 'wax_yarn', 'lock_string']) rows.push({ metric: `${label(category)} sales`, values: data.months.map(m => money(m.sales[category])) });
        for (const key of ['total_sales', 'raw_material', 'factory_overhead', 'total_cost', 'gross_profit', 'administration', 'net_profit', 'raw_material_ratio']) rows.push({ metric: label(key), values: data.months.map(m => key === 'raw_material_ratio' ? m[key] === null ? '—' : `${m[key]}%` : money(m[key])) });
        for (const head of Object.keys(data.months[0].heads)) rows.push({ metric: head, values: data.months.map(m => money(m.heads[head])) });
        return <><p className="mb-4 text-sm">Year {data.year} · BDT · Includes all posted revenue and expense journals, including manual adjustments. Sales entries are independent of cash receipts.</p><DataTable rows={rows} columns={[{ key: 'metric' }, ...data.months.map((m, i) => ({ key: String(m.month), title: new Date(2000, i, 1).toLocaleString('en', { month: 'short' }), render: row => row.values[i] }))]} /></>;
    }
    return <><p className="mb-3 text-sm">{data.from} to {data.to} · BDT</p><div className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{Object.entries(data).filter(([k, v]) => !['from', 'to', 'rows'].includes(k) && !Array.isArray(v)).map(([k, v]) => <div key={k} className="rounded-box bg-base-200 p-4"><p className="text-sm">{label(k)}</p><strong className="text-xl">{money(v)}</strong></div>)}</div><DataTable rows={data.rows} columns={(section === 'supplier-ledger' ? ['supplier', 'date', 'type', 'reference', 'debit', 'credit', 'balance'] : ['date', 'kind', 'reference', 'inflow', 'outflow']).map(key => ({ key, render: row => ['debit', 'credit', 'balance', 'inflow', 'outflow'].includes(key) ? money(row[key]) : row[key] }))} />{section === 'supplier-ledger' && <p className="mt-3 text-sm">Positive balances are payable; negative balances represent supplier credit. Advance adjustments allocate existing credit and do not change the net balance.</p>}</>;
}

export default function AccountingPage({ section = 'overview' }) {
    const [lookups, setLookups] = useState({ items: [], heads: [], suppliers: [], purchase_orders: [], bills: [], advances: [] });
    const [filters, setFilters] = useState({ from: `${today().slice(0, 7)}-01`, to: today(), year: new Date().getFullYear(), supplier_id: '', status: '', search: '', month: '' });
    const [applied, setApplied] = useState(filters);
    const [page, setPage] = useState(1);
    const [data, setData] = useState(null);
    const [form, setForm] = useState(null);
    const [detail, setDetail] = useState(null);
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');
    const [loading, setLoading] = useState(true);
    const [busy, setBusy] = useState(false);
    const [revision, setRevision] = useState(0);
    const [cheque, setCheque] = useState(null);
    const isReport = ['profit-loss', 'cash-flow', 'ledger', 'supplier-ledger'].includes(section);
    const query = () => new URLSearchParams(Object.fromEntries(Object.entries({ ...applied, page }).filter(([, v]) => v !== ''))).toString();
    useEffect(() => { setForm(null); setDetail(null); setData(null); setPage(1); setError(''); setNotice(''); setFilters(f => ({ ...f, status: '', search: '', month: '' })); setApplied(f => ({ ...f, status: '', search: '', month: '' })); }, [section]);
    useEffect(() => {
        let active = true;
        setLoading(true);
        Promise.all([call('/bootstrap'), section === 'overview' ? Promise.resolve(null) : call(`${pathFor(section)}?${query()}`)])
            .then(([l, payload]) => { if (active) { setLookups(l.data); setData(payload?.data ?? null); } })
            .catch(err => { if (active) setError(err.message); })
            .finally(() => { if (active) setLoading(false); });
        return () => { active = false; };
    }, [section, applied, page, revision]);
    const mutate = async (path, body, method = 'POST') => {
        setBusy(true); setError(''); setNotice('');
        try { await call(path, { method, body }); setForm(null); setCheque(null); setDetail(null); setNotice('Saved successfully.'); setRevision(n => n + 1); }
        catch (err) { setError(err.message); }
        finally { setBusy(false); }
    };
    const save = body => {
        const current = form.section;
        const path = current === 'settle' ? `/document/${form.edit.id}/settle` : current === 'adjustments' ? '/adjustments' : `${pathFor(current)}${form.edit?.id && ['items', 'heads'].includes(current) ? `/${form.edit.id}` : ''}`;
        return mutate(path, body, form.edit?.id && ['items', 'heads'].includes(current) ? 'PUT' : 'POST');
    };
    const download = async () => {
        setBusy(true); setError('');
        try {
            const response = await fetch(`${BASE}${pathFor(section)}?${query()}&export=1`, { headers: { Authorization: `Bearer ${getAccessToken()}`, Accept: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' } });
            if (!response.ok) throw new Error('Export failed. Check your filters and try again.');
            const url = URL.createObjectURL(await response.blob()); const a = document.createElement('a'); a.href = url; a.download = `${section}.xlsx`; a.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
        } catch (err) { setError(err.message); } finally { setBusy(false); }
    };
    const rows = data?.data || [];
    const action = row => <div className="flex gap-1">{types[section] && <button className="btn btn-xs btn-outline" onClick={() => setDetail(row)}>Details</button>}{['items', 'heads', 'sales'].includes(section) && <button className="btn btn-xs" onClick={() => setForm({ section, edit: row })}>Edit</button>}{section === 'ious' && row.status === 'open' && <button className="btn btn-xs btn-primary" onClick={() => setForm({ section: 'settle', edit: row })}>Settle</button>}{section === 'payments' && row.status === 'pending' && <><button className="btn btn-xs btn-primary" onClick={() => setCheque({ ...row, cleared_date: today() })}>Clear</button><button className="btn btn-xs" disabled={busy} onClick={() => mutate(`/payments/${row.id}/status`, { status: 'cancelled' }, 'PATCH')}>Cancel cheque</button></>}</div>;
    const keys = section === 'items' ? ['name', 'code', 'category', 'unit'] : section === 'heads' ? ['name', 'group'] : types[section] ? ['number', 'date', section === 'ious' ? 'recipient' : 'supplier_name', 'amount', ...(section === 'bills' ? ['paid', 'due'] : []), 'status'] : section === 'payments' ? ['id', 'date', 'supplier_name', 'bill_number', 'kind', 'amount', 'method', 'reference', 'cheque_date', 'cleared_date', 'status'] : section === 'sales' ? ['year', 'month', 'category', 'amount'] : ['date', 'kind', 'direction', 'amount', 'reference'];
    return <div className="mx-auto max-w-[1600px] space-y-5"><Head title={names[section]} /><style>{`@media print { body * { visibility: hidden; } #accounting-report, #accounting-report * { visibility: visible; } #accounting-report { position: absolute; left: 0; top: 0; width: 100%; color: black; background: white; } #accounting-report .overflow-x-auto { overflow: visible; } @page { size: landscape; margin: 10mm; } }`}</style>
        <section className="card bg-base-100 shadow-sm print:hidden"><div className="card-body"><div className="flex flex-wrap items-center justify-between gap-3"><div><h1 className="text-2xl font-extrabold">{names[section]}</h1><p className="mt-1 text-sm text-base-content/60">Accounting & Expense Management · BDT</p></div><div className="flex flex-wrap gap-2">{section !== 'overview' && !isReport && <button className="btn btn-primary btn-sm" disabled={loading} onClick={() => setForm({ section })}>Add record</button>}{section === 'payments' && <button className="btn btn-outline btn-sm" onClick={() => setForm({ section: 'adjustments' })}>Adjust advance</button>}{(isReport || section === 'ious') && <button className="btn btn-outline btn-sm" disabled={busy || loading} onClick={download}>Export Excel</button>}{isReport && <button className="btn btn-outline btn-sm" disabled={loading} onClick={() => window.print()}>Print</button>}</div></div><nav className="mt-3 flex flex-wrap gap-1">{Object.entries(names).map(([key, title]) => <Link key={key} href={`/dashboard/accounting/${key}`} className={`btn btn-xs ${key === section ? 'btn-primary' : 'btn-ghost'}`}>{title}</Link>)}<Link href="/dashboard/suppliers" className="btn btn-xs btn-ghost">Suppliers</Link></nav></div></section>
        {error && <div role="alert" className="alert alert-error print:hidden">{error}</div>}{notice && <div role="status" className="alert alert-success print:hidden">{notice}</div>}
        {section !== 'overview' && <form className="flex flex-wrap items-end gap-3 rounded-box bg-base-100 p-4 print:hidden" onSubmit={e => { e.preventDefault(); setApplied({ ...filters }); setPage(1); setError(''); }}>{section === 'profit-loss' || section === 'sales' ? <><Field title="Year" type="number" min="2000" max="2100" value={filters.year} onChange={v => setFilters(f => ({ ...f, year: v }))} />{section === 'sales' && <Field title="Month (optional)" required={false} type="number" min="1" max="12" value={filters.month} onChange={v => setFilters(f => ({ ...f, month: v }))} />}</> : !['items', 'heads'].includes(section) && <><Field title="From" type="date" value={filters.from} onChange={v => setFilters(f => ({ ...f, from: v }))} /><Field title="To" type="date" value={filters.to} onChange={v => setFilters(f => ({ ...f, to: v }))} /></>}{['purchase-orders', 'bills', 'payments', 'supplier-ledger'].includes(section) && <Field title="Supplier" required={false} value={filters.supplier_id} onChange={v => setFilters(f => ({ ...f, supplier_id: v }))} options={lookups.suppliers.map(s => ({ value: s.id, label: s.company_name }))} />}{statuses[section] && <Field title="Status" required={false} value={filters.status} onChange={v => setFilters(f => ({ ...f, status: v }))} options={statuses[section].map(s => ({ value: s, label: label(s) }))} />}{(['items', 'heads'].includes(section) || types[section]) && <Field title="Search" required={false} value={filters.search} onChange={v => setFilters(f => ({ ...f, search: v }))} />}<button className="btn btn-sm" disabled={loading}>Apply filters</button></form>}
        {form && <EntryForm key={`${form.section}-${form.edit?.id || 'new'}`} section={form.section} edit={form.edit} lookups={lookups} onSave={save} onClose={() => setForm(null)} busy={busy} />}
        {cheque && <form className="flex flex-wrap items-end gap-3 rounded-box bg-base-100 p-4" onSubmit={e => { e.preventDefault(); mutate(`/payments/${cheque.id}/status`, { status: 'cleared', cleared_date: cheque.cleared_date }, 'PATCH'); }}><p>Clear cheque {cheque.reference} / BDT {money(cheque.amount)}</p><Field title="Actual clearance date" type="date" value={cheque.cleared_date} onChange={v => setCheque(c => ({ ...c, cleared_date: v }))} /><button className="btn btn-primary btn-sm" disabled={busy}>Confirm clearance</button><button type="button" className="btn btn-sm" onClick={() => setCheque(null)}>Close</button></form>}
        {detail && <section className="card bg-base-100 shadow-sm"><div className="card-body"><div className="flex justify-between"><h2 className="text-xl font-bold">{detail.number}</h2><button className="btn btn-xs" onClick={() => setDetail(null)}>Close</button></div><p>{detail.date} · {detail.supplier_name || detail.recipient} · {label(detail.status)} · BDT {money(detail.amount)}</p>{detail.remarks && <p>{detail.remarks}</p>}{detail.type === 'iou' && detail.status === 'settled' && <p>Settled {detail.settled_date} · Expenses {money(detail.expenses)} · Returned {money(detail.returned)} · Reimbursement {money(detail.reimbursement)}</p>}<DataTable rows={detail.lines} columns={['description', 'head_name', 'quantity', 'rate', 'amount'].map(key => ({ key }))} />{detail.bills && <p>Linked bills: {detail.bills.map(b => b.number).join(', ') || 'None'}</p>}</div></section>}
        {section === 'overview' ? <section className="card bg-base-100"><div className="card-body"><h2 className="text-xl font-bold">Purchases, payables, advances and reporting</h2><p>Start with suppliers, items and expense heads. Record purchase orders or direct bills, then record payments or apply supplier advances. Issue and settle IOUs with itemized expenses.</p><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{[['Open bills', lookups.bills.filter(b => Number(b.due) > 0).length], ['Outstanding bills (BDT)', money(lookups.bills.reduce((s, b) => s + Number(b.due), 0))], ['Available advances (BDT)', money(lookups.advances.reduce((s, a) => s + Number(a.available), 0))], ['Suppliers', lookups.suppliers.length]].map(([title, value]) => <div key={title} className="rounded-box bg-base-200 p-4"><p className="text-sm">{title}</p><strong className="text-2xl">{value}</strong></div>)}</div><p className="text-sm text-base-content/70">Monthly sales feed profit and loss. Cash receipts are recorded separately. Unpaid bills and uncleared cheques do not affect cash flow. Expense heads include the categories supplied in the proposal.</p></div></section> : <section id="accounting-report" className="card bg-base-100 shadow-sm"><div className="card-body"><h2 className="text-lg font-bold">{names[section]}</h2>{loading ? <p role="status">Loading…</p> : isReport ? <Report section={section} data={data} /> : <><DataTable rows={rows} columns={[...keys.map(key => ({ key, render: row => ['amount', 'paid', 'due'].includes(key) ? money(row[key]) : ['kind', 'status', 'group', 'category'].includes(key) ? label(row[key]) : row[key] })), ...(section !== 'cash-entries' ? [{ key: 'actions', render: action }] : [])]} /><div className="mt-3 flex items-center justify-between print:hidden"><span className="text-sm">{data?.total || 0} records · Page {page} of {data?.last_page || 1}</span><div className="join"><button className="btn btn-sm join-item" disabled={page <= 1} onClick={() => setPage(n => n - 1)}>Previous</button><button className="btn btn-sm join-item" disabled={page >= (data?.last_page || 1)} onClick={() => setPage(n => n + 1)}>Next</button></div></div></>}</div></section>}
    </div>;
}
