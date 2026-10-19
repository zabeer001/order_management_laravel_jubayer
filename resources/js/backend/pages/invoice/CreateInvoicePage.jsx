import React, { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import Link from '@/shared/CachedLink';
import { PAYMENT_TYPE_OPTIONS } from '@/backend/shared/paymentTypeOptions';
import { fetchCustomers } from '../customers/api/customerApi';
import { fetchProformaInvoices } from '../proformaInvoices/api/proformaInvoiceApi';
import { createInvoice } from './api/invoiceApi';

const LOCKED_FIELD_CLASSES = 'cursor-not-allowed bg-base-300/60 text-base-content/60';

const EMPTY_FORM = {
    customer_id: '',
    proforma_invoice_id: '',
    invoice_number: '',
    lc_no: '',
    lc_submission_date: '',
    document_type: 'invoice',
    invoice_date: '',
    currency: 'BDT',
    payment_type: '',
    conversion_rate: '',
    total_amount: '0',
    amount_in_words: '',
    payment_status: 'unpaid',
    status: 'draft',
};

function padDatePart(value, length = 2) {
    return String(value).padStart(length, '0');
}

function generateInvoiceNumber(date = new Date()) {
    const year = date.getFullYear();
    const month = padDatePart(date.getMonth() + 1);
    const day = padDatePart(date.getDate());
    const hours = padDatePart(date.getHours());
    const minutes = padDatePart(date.getMinutes());
    const seconds = padDatePart(date.getSeconds());
    const milliseconds = padDatePart(date.getMilliseconds(), 3);

    return `INV-${year}${month}${day}-${hours}${minutes}${seconds}${milliseconds}`;
}

function normalizePayload(form) {
    return {
        ...form,
        customer_id: Number(form.customer_id),
        proforma_invoice_id: form.proforma_invoice_id ? Number(form.proforma_invoice_id) : null,
        conversion_rate: form.conversion_rate === '' ? null : Number(form.conversion_rate),
        total_amount: Number(form.total_amount || 0),
    };
}

function proformaInvoiceLabel(proformaInvoice) {
    if (!proformaInvoice) return '';

    const customerName = proformaInvoice.customer?.name || 'No customer';
    const amount = proformaInvoice.grand_total ?? proformaInvoice.total_amount ?? '0';

    return `${proformaInvoice.pi_number || `PI #${proformaInvoice.id}`} · ${customerName} · ${amount}`;
}

function InvoiceForm({
    form,
    onFieldChange,
    onSubmit,
    isSaving,
    submitLabel,
    onGenerateInvoiceNumber,
    proformaSearch,
    selectedProformaLabel,
    onProformaSearchChange,
    onSelectProformaInvoice,
    onClearProformaInvoice,
    canSubmit = true,
    autoComplete,
}) {
    const customersQuery = useQuery({
        queryKey: ['customers', 'select'],
        queryFn: () => fetchCustomers({ perPage: 100 }),
        retry: false,
        refetchOnWindowFocus: false,
    });
    const proformaInvoicesQuery = useQuery({
        queryKey: ['proforma-invoices', 'invoice-create-search', proformaSearch],
        queryFn: () => fetchProformaInvoices({ search: proformaSearch, perPage: 10, withoutInvoice: true }),
        enabled: String(proformaSearch || '').trim().length > 0 && !form.proforma_invoice_id,
        retry: false,
        refetchOnWindowFocus: false,
    });
    const customers = customersQuery.data?.data?.data || [];
    const proformaInvoices = proformaInvoicesQuery.data?.data?.data || [];
    const piFieldsLocked = Boolean(form.proforma_invoice_id);
    const showProformaMatches = String(proformaSearch || '').trim().length > 0
        && !form.proforma_invoice_id
        && (proformaInvoicesQuery.isFetching || proformaInvoices.length > 0);

    return (
        <form className="grid gap-4 md:grid-cols-2" onSubmit={onSubmit} autoComplete={autoComplete}>
            <div className="form-control w-full">
                <span className="label-text mb-2">Invoice Number</span>
                <div className="join w-full">
                    <input type="text" name="invoice_number" className="input input-bordered join-item min-w-0 flex-1" value={form.invoice_number} onChange={onFieldChange} />
                    <button type="button" className="btn btn-outline join-item" onClick={onGenerateInvoiceNumber}>
                        Auto Generate
                    </button>
                </div>
            </div>
            <label className="form-control w-full">
                <span className="label-text mb-2">Invoice Date</span>
                <input type="date" name="invoice_date" className="input input-bordered w-full" value={form.invoice_date} onChange={onFieldChange} />
            </label>
            <label className="form-control w-full">
                <span className="label-text mb-2">LC No.</span>
                <input type="text" name="lc_no" className="input input-bordered w-full" value={form.lc_no} onChange={onFieldChange} />
            </label>
            <label className="form-control w-full">
                <span className="label-text mb-2">LC Submission Date</span>
                <input type="date" name="lc_submission_date" className="input input-bordered w-full" value={form.lc_submission_date} onChange={onFieldChange} />
            </label>
            <div className="form-control w-full md:col-span-2">
                <span className="label-text mb-2">Proforma Invoice</span>
                <input
                    type="text"
                    className={`input input-bordered w-full ${piFieldsLocked ? LOCKED_FIELD_CLASSES : ''}`}
                    value={proformaSearch}
                    onChange={onProformaSearchChange}
                    placeholder="Type PI number, customer, or order number"
                    readOnly={piFieldsLocked}
                />
                {form.proforma_invoice_id ? (
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-success/30 bg-success/10 px-3 py-2 text-xs text-success">
                        <span>
                            Selected: {selectedProformaLabel || proformaSearch || `PI #${form.proforma_invoice_id}`}
                            {' · PI-derived fields are locked'}
                        </span>
                        <button type="button" className="btn btn-ghost btn-xs" onClick={onClearProformaInvoice}>
                            Change
                        </button>
                    </div>
                ) : null}
                {showProformaMatches ? (
                    <div className="mt-2 overflow-hidden rounded-lg border border-base-300 bg-base-100 shadow-sm">
                        {proformaInvoicesQuery.isFetching ? <div className="px-3 py-2 text-sm text-base-content/60">Searching proforma invoices...</div> : null}
                        {!proformaInvoicesQuery.isFetching && proformaInvoices.map((proformaInvoice) => (
                                <button
                                    key={proformaInvoice.id}
                                    type="button"
                                    className="block w-full border-b border-base-200 px-3 py-2 text-left last:border-b-0 hover:bg-base-200"
                                    onClick={() => onSelectProformaInvoice(proformaInvoice)}
                                >
                                    <span className="block text-sm font-semibold">{proformaInvoice.pi_number || `PI #${proformaInvoice.id}`}</span>
                                    <span className="block text-xs text-base-content/60">
                                        {proformaInvoice.customer?.name || '-'} · {proformaInvoice.order?.order_number || proformaInvoice.order?.production_order_number || '-'} · {proformaInvoice.grand_total ?? proformaInvoice.total_amount ?? '0'}
                                    </span>
                                </button>
                        ))}
                    </div>
                ) : null}
            </div>
            <label className="form-control w-full">
                <span className="label-text mb-2">Customer</span>
                <select name="customer_id" className={`select select-bordered w-full ${piFieldsLocked ? LOCKED_FIELD_CLASSES : ''}`} value={form.customer_id} onChange={onFieldChange} required disabled={piFieldsLocked}>
                    <option value="">Select customer</option>
                    {customers.map((customer) => <option key={customer.id} value={customer.id}>{customer.name}</option>)}
                </select>
            </label>
            <label className="form-control w-full">
                <span className="label-text mb-2">Document Type</span>
                <input type="text" name="document_type" className="input input-bordered w-full" value={form.document_type} onChange={onFieldChange} />
            </label>
            <label className="form-control w-full">
                <span className="label-text mb-2">Currency</span>
                <select name="currency" className={`select select-bordered w-full ${piFieldsLocked ? LOCKED_FIELD_CLASSES : ''}`} value={form.currency} onChange={onFieldChange} disabled={piFieldsLocked}>
                    <option value="BDT">BDT</option>
                    <option value="USD">USD</option>
                </select>
            </label>
            <label className="form-control w-full">
                <span className="label-text mb-2">Payment Type</span>
                <select name="payment_type" className={`select select-bordered w-full ${piFieldsLocked ? LOCKED_FIELD_CLASSES : ''}`} value={form.payment_type} onChange={onFieldChange} disabled={piFieldsLocked}>
                    {PAYMENT_TYPE_OPTIONS.map((option) => (
                        <option key={option.value || 'empty'} value={option.value}>
                            {option.label}
                        </option>
                    ))}
                </select>
            </label>
            <label className="form-control w-full">
                <span className="label-text mb-2">Conversion Rate</span>
                <input type="number" min="0" step="any" name="conversion_rate" className="input input-bordered w-full" value={form.conversion_rate} onChange={onFieldChange} />
            </label>
            <label className="form-control w-full">
                <span className="label-text mb-2">Status</span>
                <select name="status" className="select select-bordered w-full" value={form.status} onChange={onFieldChange}>
                    <option value="draft">Draft</option>
                    <option value="issued">Issued</option>
                    <option value="in_progress">In Progress</option>
                    <option value="cancelled">Cancelled</option>
                </select>
            </label>
            <label className="form-control w-full">
                <span className="label-text mb-2">Payment Status</span>
                <select name="payment_status" className="select select-bordered w-full" value={form.payment_status} onChange={onFieldChange}>
                    <option value="unpaid">Unpaid</option>
                    <option value="partial">Partial</option>
                    <option value="in_progress">In Progress</option>
                    <option value="paid">Paid</option>
                </select>
            </label>
            <label className="form-control w-full">
                <span className="label-text mb-2">Total</span>
                <div className="join w-full">
                    <input type="number" min="0" step="any" name="total_amount" className={`input input-bordered join-item min-w-0 flex-1 ${piFieldsLocked ? LOCKED_FIELD_CLASSES : ''}`} value={form.total_amount} onChange={onFieldChange} readOnly={piFieldsLocked} />
                    <span className="join-item flex items-center border border-base-300 bg-base-200 px-4 font-semibold">{form.currency}</span>
                </div>
            </label>
            <label className="form-control w-full md:col-span-2">
                <span className="label-text mb-2">Total Amount in Words</span>
                <textarea name="amount_in_words" className="textarea textarea-bordered min-h-20 w-full" value={form.amount_in_words} onChange={onFieldChange} />
            </label>
            <div className="md:col-span-2">
                {!canSubmit ? (
                    <p className="mb-3 text-sm text-warning">
                        Select a proforma invoice before creating the invoice.
                    </p>
                ) : null}
                <button type="submit" className="btn btn-success" disabled={isSaving || !canSubmit}>
                    {isSaving ? 'Saving...' : submitLabel}
                </button>
            </div>
        </form>
    );
}

function CreateInvoicePage() {
    const [error, setError] = useState('');
    const [form, setForm] = useState(EMPTY_FORM);
    const [proformaSearch, setProformaSearch] = useState('');
    const [selectedProformaLabel, setSelectedProformaLabel] = useState('');
    const createMutation = useMutation({
        mutationFn: () => createInvoice(normalizePayload(form)),
        onSuccess: () => {
            window.location.href = '/dashboard/invoice?created=1';
        },
        onError: (err) => setError(err.message || 'Failed to create invoice.'),
    });

    const onFieldChange = (event) => {
        const { name, value } = event.target;
        setForm((current) => ({ ...current, [name]: value }));
    };

    const onProformaSearchChange = (event) => {
        setProformaSearch(event.target.value);
        setSelectedProformaLabel('');
        setForm((current) => ({ ...current, proforma_invoice_id: '' }));
    };

    const onSelectProformaInvoice = (proformaInvoice) => {
        const label = proformaInvoiceLabel(proformaInvoice);

        setProformaSearch(label);
        setSelectedProformaLabel(label);
        setForm((current) => ({
            ...current,
            proforma_invoice_id: String(proformaInvoice.id || ''),
            customer_id: String(proformaInvoice.customer_id || proformaInvoice.customer?.id || current.customer_id || ''),
            currency: proformaInvoice.currency || current.currency,
            payment_type: proformaInvoice.payment_type || current.payment_type,
            total_amount: String(proformaInvoice.grand_total ?? proformaInvoice.total_amount ?? current.total_amount ?? '0'),
        }));
    };

    const onClearProformaInvoice = () => {
        setProformaSearch('');
        setSelectedProformaLabel('');
        setForm((current) => ({ ...current, proforma_invoice_id: '' }));
    };

    const onGenerateInvoiceNumber = () => {
        setForm((current) => ({ ...current, invoice_number: generateInvoiceNumber() }));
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
                            <h1 className="text-3xl font-extrabold">Add Invoice</h1>
                            <p className="mt-2 text-sm text-base-content/70">Create a final invoice linked to a customer.</p>
                        </div>
                        <Link href="/dashboard/invoice" className="btn btn-outline">Back</Link>
                    </div>
                </div>
            </section>
            <section className="card bg-base-100 shadow-xl">
                <div className="card-body">
                    {error ? <div className="alert alert-error mb-4 py-2 text-sm">{error}</div> : null}
                    <InvoiceForm
                        form={form}
                        onFieldChange={onFieldChange}
                        onSubmit={onSubmit}
                        isSaving={createMutation.isPending}
                        submitLabel="Create Invoice"
                        onGenerateInvoiceNumber={onGenerateInvoiceNumber}
                        proformaSearch={proformaSearch}
                        selectedProformaLabel={selectedProformaLabel}
                        onProformaSearchChange={onProformaSearchChange}
                        onSelectProformaInvoice={onSelectProformaInvoice}
                        onClearProformaInvoice={onClearProformaInvoice}
                        canSubmit={Boolean(form.proforma_invoice_id)}
                        autoComplete="off"
                    />
                </div>
            </section>
        </div>
    );
}

export default CreateInvoicePage;
export { EMPTY_FORM, InvoiceForm, generateInvoiceNumber, normalizePayload };
