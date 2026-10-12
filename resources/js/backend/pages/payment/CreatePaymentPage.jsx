import React, { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import Link from '@/shared/CachedLink';
import { formatAmount } from '@/shared/numberFormat';
import { fetchInvoices } from '../invoice/api/invoiceApi';
import { createPayment } from './api/paymentApi';

const EMPTY_FORM = {
    invoice_id: '',
    payment_date: '',
    paid_amount: '0',
    amount_in_words: '',
    payment_method: '',
    reference_number: '',
    payment_note: '',
};

function normalizePayload(form) {
    return {
        ...form,
        invoice_id: Number(form.invoice_id),
        paid_amount: Number(form.paid_amount || 0),
        amount_in_words: form.amount_in_words || null,
        payment_method: form.payment_method || null,
        reference_number: form.reference_number || null,
        payment_note: form.payment_note || null,
    };
}

function invoiceLabel(invoice) {
    if (!invoice) return '';

    const invoiceNumber = invoice.invoice_number || `Invoice #${invoice.id}`;
    const customerName = invoice.customer?.name || 'No customer';
    const amount = invoice.due_total ?? invoice.total_amount ?? '0';
    const currency = invoice.currency || 'BDT';

    return `${invoiceNumber} · ${customerName} · ${formatAmount(amount, currency)}`;
}

function invoiceDueAmount(invoice) {
    if (!invoice) return '0';

    const paidTotal = Number(invoice.paid_total || 0);
    const totalAmount = Number(invoice.total_amount || 0);
    const dueTotal = invoice.due_total ?? Math.max(totalAmount - paidTotal, 0);

    return String(Number(dueTotal || 0));
}

function PaymentForm({
    form,
    onFieldChange,
    onSubmit,
    isSaving,
    submitLabel,
    invoiceSearch = '',
    selectedInvoice = null,
    onInvoiceSearchChange = () => {},
    onSelectInvoice = () => {},
    onClearInvoice = () => {},
    autoComplete,
}) {
    const invoicesQuery = useQuery({
        queryKey: ['invoices', 'payment-create-search', invoiceSearch],
        queryFn: () => fetchInvoices({ search: invoiceSearch, perPage: 10 }),
        enabled: String(invoiceSearch || '').trim().length > 0 && !form.invoice_id,
        retry: false,
        refetchOnWindowFocus: false,
    });

    const invoices = invoicesQuery.data?.data?.data || [];
    const showInvoiceMatches = String(invoiceSearch || '').trim().length > 0
        && !form.invoice_id
        && (invoicesQuery.isFetching || invoices.length > 0);

    return (
        <form className="grid gap-4 md:grid-cols-2" onSubmit={onSubmit} autoComplete={autoComplete}>
            <div className="form-control w-full md:col-span-2">
                <span className="label-text mb-2">Invoice</span>
                <input
                    type="text"
                    className="input input-bordered w-full"
                    value={invoiceSearch}
                    onChange={onInvoiceSearchChange}
                    placeholder="Type invoice number, customer, payment type, or status"
                />
                <input type="hidden" name="invoice_id" value={form.invoice_id} required readOnly />
                {form.invoice_id ? (
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-success/30 bg-success/10 px-3 py-2 text-xs text-success">
                        <span>Selected: {invoiceLabel(selectedInvoice) || invoiceSearch || `Invoice #${form.invoice_id}`}</span>
                        <button type="button" className="btn btn-ghost btn-xs" onClick={onClearInvoice}>
                            Change
                        </button>
                    </div>
                ) : null}
                {showInvoiceMatches ? (
                    <div className="mt-2 overflow-hidden rounded-lg border border-base-300 bg-base-100 shadow-sm">
                        {invoicesQuery.isFetching ? <div className="px-3 py-2 text-sm text-base-content/60">Searching invoices...</div> : null}
                        {!invoicesQuery.isFetching && invoices.map((invoice) => (
                            <button
                                key={invoice.id}
                                type="button"
                                className="block w-full border-b border-base-200 px-3 py-2 text-left last:border-b-0 hover:bg-base-200"
                                onClick={() => onSelectInvoice(invoice)}
                            >
                                <span className="block text-sm font-semibold">{invoice.invoice_number || `Invoice #${invoice.id}`}</span>
                                <span className="block text-xs text-base-content/60">
                                    {invoice.customer?.name || '-'} · Total {formatAmount(invoice.total_amount, invoice.currency || 'BDT')} · Due {formatAmount(invoice.due_total ?? invoiceDueAmount(invoice), invoice.currency || 'BDT')}
                                </span>
                            </button>
                        ))}
                    </div>
                ) : null}
            </div>
            <label className="form-control w-full">
                <span className="label-text mb-2">Payment Date</span>
                <input type="date" name="payment_date" className="input input-bordered w-full" value={form.payment_date} onChange={onFieldChange} />
            </label>
            <label className="form-control w-full">
                <span className="label-text mb-2">Paid Amount</span>
                <input type="number" min="0" step="any" name="paid_amount" className="input input-bordered w-full" value={form.paid_amount} onChange={onFieldChange} />
            </label>
            <label className="form-control w-full md:col-span-2">
                <span className="label-text mb-2">Total Amount in Words</span>
                <textarea name="amount_in_words" className="textarea textarea-bordered min-h-20 w-full" value={form.amount_in_words} onChange={onFieldChange} />
            </label>
            <label className="form-control w-full">
                <span className="label-text mb-2">Payment Method</span>
                <select name="payment_method" className="select select-bordered w-full" value={form.payment_method} onChange={onFieldChange}>
                    <option value="">Select method</option>
                    <option value="cash">Cash</option>
                    <option value="bank_transfer">Bank Transfer</option>
                    <option value="cheque">Cheque</option>
                    <option value="card">Card</option>
                    <option value="mobile_banking">Mobile Banking</option>
                    <option value="lc_30">LC 30</option>
                    <option value="lc_60">LC 60</option>
                    <option value="lc_90">LC 90</option>
                </select>
            </label>
            <label className="form-control w-full md:col-span-2">
                <span className="label-text mb-2">Reference Number</span>
                <input type="text" name="reference_number" className="input input-bordered w-full" value={form.reference_number} onChange={onFieldChange} />
            </label>
            <label className="form-control w-full md:col-span-2">
                <span className="label-text mb-2">Payment Note</span>
                <textarea name="payment_note" className="textarea textarea-bordered min-h-24 w-full" value={form.payment_note} onChange={onFieldChange} />
            </label>
            <div className="md:col-span-2">
                <button type="submit" className="btn btn-success" disabled={isSaving}>
                    {isSaving ? 'Saving...' : submitLabel}
                </button>
            </div>
        </form>
    );
}

function CreatePaymentPage() {
    const [error, setError] = useState('');
    const [form, setForm] = useState(EMPTY_FORM);
    const [invoiceSearch, setInvoiceSearch] = useState('');
    const [selectedInvoice, setSelectedInvoice] = useState(null);
    const createMutation = useMutation({
        mutationFn: () => createPayment(normalizePayload(form)),
        onSuccess: () => {
            window.location.href = '/dashboard/payments?created=1';
        },
        onError: (err) => setError(err.message || 'Failed to create payment.'),
    });

    const onFieldChange = (event) => {
        const { name, value } = event.target;
        setForm((current) => ({ ...current, [name]: value }));
    };

    const onInvoiceSearchChange = (event) => {
        setInvoiceSearch(event.target.value);
    };

    const onSelectInvoice = (invoice) => {
        setSelectedInvoice(invoice);
        setInvoiceSearch(invoiceLabel(invoice));
        setForm((current) => ({
            ...current,
            invoice_id: String(invoice.id || ''),
            paid_amount: invoiceDueAmount(invoice),
        }));
    };

    const onClearInvoice = () => {
        setSelectedInvoice(null);
        setInvoiceSearch('');
        setForm((current) => ({
            ...current,
            invoice_id: '',
            paid_amount: '0',
            payment_method: '',
        }));
    };

    const onSubmit = (event) => {
        event.preventDefault();
        setError('');
        createMutation.mutate();
    };

    return (
        <div className="mx-auto max-w-7xl space-y-6">
            <section className="card bg-base-100 shadow-xl">
                <div className="card-body">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <h1 className="text-3xl font-extrabold">Add Payment</h1>
                            <p className="mt-2 text-sm text-base-content/70">Record a payment against an invoice.</p>
                        </div>
                        <Link href="/dashboard/payments" className="btn btn-outline">Back</Link>
                    </div>
                </div>
            </section>
            <section className="card bg-base-100 shadow-xl">
                <div className="card-body">
                    {error ? <div className="alert alert-error mb-4 py-2 text-sm">{error}</div> : null}
                    <PaymentForm
                        form={form}
                        onFieldChange={onFieldChange}
                        onSubmit={onSubmit}
                        isSaving={createMutation.isPending}
                        submitLabel="Create Payment"
                        invoiceSearch={invoiceSearch}
                        selectedInvoice={selectedInvoice}
                        onInvoiceSearchChange={onInvoiceSearchChange}
                        onSelectInvoice={onSelectInvoice}
                        onClearInvoice={onClearInvoice}
                        autoComplete="off"
                    />
                </div>
            </section>
        </div>
    );
}

export default CreatePaymentPage;
export { PaymentForm, EMPTY_FORM, invoiceDueAmount, invoiceLabel, normalizePayload };
