import React, { useEffect, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import Link from '@/shared/CachedLink';
import { PAYMENT_TYPE_OPTIONS } from '@/backend/shared/paymentTypeOptions';
import { formatAmount } from '@/shared/numberFormat';
import { fetchCustomers } from '../customers/api/customerApi';
import { fetchInvoices } from '../invoice/api/invoiceApi';
import { fetchProformaInvoices } from '../proformaInvoices/api/proformaInvoiceApi';
import { createPayment } from './api/paymentApi';

const LOCKED_FIELD_CLASSES = 'cursor-not-allowed bg-base-300/60 text-base-content/60';

const EMPTY_FORM = {
    invoice_id: '',
    proforma_invoice_id: '',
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
        invoice_id: form.invoice_id ? Number(form.invoice_id) : null,
        proforma_invoice_id: Number(form.proforma_invoice_id),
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
    selectedInvoice = null,
    selectedProformaInvoice = null,
    onSelectCustomer = () => {},
    onSelectProformaInvoice = () => {},
    onSelectInvoice = () => {},
    onClearInvoice = () => {},
    autoComplete,
}) {
    const [selectedCustomerId, setSelectedCustomerId] = useState('');
    const [customerSearch, setCustomerSearch] = useState('');
    const [isCustomerMenuOpen, setIsCustomerMenuOpen] = useState(false);
    const [selectedProformaInvoiceId, setSelectedProformaInvoiceId] = useState('');
    const customersQuery = useQuery({
        queryKey: ['customers', 'payment-create-select', customerSearch],
        queryFn: () => fetchCustomers({ search: customerSearch, perPage: 20 }),
        enabled: isCustomerMenuOpen,
        retry: false,
        refetchOnWindowFocus: false,
    });
    const proformaInvoicesQuery = useQuery({
        queryKey: ['proforma-invoices', 'payment-create-select', selectedCustomerId],
        queryFn: () => fetchProformaInvoices({
            customerId: selectedCustomerId,
            payableOnly: true,
            perPage: 100,
        }),
        enabled: Boolean(selectedCustomerId),
        retry: false,
        refetchOnWindowFocus: false,
    });
    const invoicesQuery = useQuery({
        queryKey: ['invoices', 'payment-create-select', selectedCustomerId, selectedProformaInvoiceId],
        queryFn: () => fetchInvoices({
            customerId: selectedCustomerId,
            proformaInvoiceId: selectedProformaInvoiceId,
            payableOnly: true,
            perPage: 100,
        }),
        enabled: Boolean(selectedCustomerId && selectedProformaInvoiceId),
        retry: false,
        refetchOnWindowFocus: false,
    });

    useEffect(() => {
        if (!selectedInvoice && !selectedProformaInvoice) return;

        const customer = selectedInvoice?.customer || selectedProformaInvoice?.customer;
        setSelectedCustomerId(String(selectedInvoice?.customer_id || customer?.id || ''));
        setCustomerSearch(customer?.name || '');
        setSelectedProformaInvoiceId(String(
            selectedInvoice?.proforma_invoice_id
            || selectedInvoice?.proforma_invoice?.id
            || selectedProformaInvoice?.id
            || '',
        ));
    }, [selectedInvoice, selectedProformaInvoice]);

    const customers = customersQuery.data?.data?.data || [];
    const proformaInvoices = proformaInvoicesQuery.data?.data?.data || [];
    const invoices = invoicesQuery.data?.data?.data || [];
    const hasSelectedPiOption = proformaInvoices.some((pi) => String(pi.id) === selectedProformaInvoiceId);
    const hasSelectedInvoiceOption = invoices.some((invoice) => String(invoice.id) === String(form.invoice_id));

    const handleCustomerSelect = (customer) => {
        setSelectedCustomerId(String(customer.id));
        setCustomerSearch(customer.name || '');
        setIsCustomerMenuOpen(false);
        setSelectedProformaInvoiceId('');
        onSelectCustomer(customer);
    };

    const handleCustomerSearchChange = (event) => {
        setCustomerSearch(event.target.value);
        setIsCustomerMenuOpen(true);

        if (selectedCustomerId) {
            setSelectedCustomerId('');
            setSelectedProformaInvoiceId('');
            onSelectCustomer(null);
        }
    };

    const handleProformaInvoiceChange = (event) => {
        setSelectedProformaInvoiceId(event.target.value);
        const proformaInvoice = proformaInvoices.find((entry) => String(entry.id) === event.target.value)
            || (String(selectedProformaInvoice?.id) === event.target.value ? selectedProformaInvoice : null);
        onClearInvoice();
        onSelectProformaInvoice(proformaInvoice);
    };

    const handleInvoiceChange = (event) => {
        const invoice = invoices.find((entry) => String(entry.id) === event.target.value)
            || (String(selectedInvoice?.id) === event.target.value ? selectedInvoice : null);

        if (invoice) {
            onSelectInvoice(invoice);
        } else {
            onClearInvoice();
        }
    };

    return (
        <form className="grid gap-4 md:grid-cols-2" onSubmit={onSubmit} autoComplete={autoComplete}>
            <div className="form-control relative w-full">
                <span className="label-text mb-2">Customer</span>
                <input
                    type="text"
                    className="input input-bordered w-full"
                    value={customerSearch}
                    onChange={handleCustomerSearchChange}
                    onFocus={() => setIsCustomerMenuOpen(true)}
                    onBlur={() => window.setTimeout(() => setIsCustomerMenuOpen(false), 150)}
                    placeholder="Search customer by name, contact, mobile, or payment type"
                    role="combobox"
                    aria-expanded={isCustomerMenuOpen}
                    aria-autocomplete="list"
                    required
                />
                {isCustomerMenuOpen ? (
                    <div className="absolute left-0 right-0 top-full z-30 mt-1 max-h-64 overflow-auto rounded-lg border border-base-300 bg-base-100 shadow-xl">
                        {customersQuery.isFetching ? (
                            <div className="px-3 py-2 text-sm text-base-content/60">Searching customers...</div>
                        ) : customers.length ? customers.map((customer) => (
                            <button
                                key={customer.id}
                                type="button"
                                className="block w-full border-b border-base-200 px-3 py-2 text-left last:border-b-0 hover:bg-base-200"
                                onMouseDown={(event) => event.preventDefault()}
                                onClick={() => handleCustomerSelect(customer)}
                            >
                                <span className="block text-sm font-semibold">{customer.name}</span>
                                <span className="block text-xs text-base-content/60">
                                    {customer.contact_person || customer.mobile || customer.email || 'No contact details'}
                                </span>
                            </button>
                        )) : (
                            <div className="px-3 py-2 text-sm text-base-content/60">No matching customers found.</div>
                        )}
                    </div>
                ) : null}
            </div>
            <label className="form-control w-full">
                <span className="label-text mb-2">Proforma Invoice</span>
                <select className="select select-bordered w-full" value={selectedProformaInvoiceId} onChange={handleProformaInvoiceChange} required disabled={!selectedCustomerId || proformaInvoicesQuery.isFetching}>
                    <option value="">
                        {!selectedCustomerId
                            ? 'Select customer first'
                            : (proformaInvoicesQuery.isFetching ? 'Loading unpaid PIs...' : 'Select unpaid PI')}
                    </option>
                    {!hasSelectedPiOption && selectedProformaInvoiceId ? (
                        <option value={selectedProformaInvoiceId}>
                            {selectedProformaInvoice?.pi_number || `PI #${selectedProformaInvoiceId}`}
                        </option>
                    ) : null}
                    {proformaInvoices.map((proformaInvoice) => (
                        <option key={proformaInvoice.id} value={proformaInvoice.id}>
                            {proformaInvoice.pi_number || `PI #${proformaInvoice.id}`} · Due {formatAmount(proformaInvoice.due_total ?? proformaInvoice.grand_total ?? 0, proformaInvoice.currency || 'BDT')}
                        </option>
                    ))}
                </select>
                {selectedCustomerId && !proformaInvoicesQuery.isFetching && !proformaInvoices.length && !selectedProformaInvoiceId ? (
                    <span className="mt-2 text-xs text-warning">No unpaid PI was found for this customer.</span>
                ) : null}
            </label>
            <label className="form-control w-full md:col-span-2">
                <span className="label-text mb-2">Invoice (Optional)</span>
                <select className="select select-bordered w-full" name="invoice_id" value={form.invoice_id} onChange={handleInvoiceChange} disabled={!selectedProformaInvoiceId || invoicesQuery.isFetching}>
                    <option value="">
                        {!selectedProformaInvoiceId
                            ? 'Select PI first'
                            : (invoicesQuery.isFetching ? 'Loading unpaid invoices...' : 'No invoice / Pay PI directly')}
                    </option>
                    {!hasSelectedInvoiceOption && form.invoice_id && selectedInvoice ? (
                        <option value={form.invoice_id}>{invoiceLabel(selectedInvoice)}</option>
                    ) : null}
                    {invoices.map((invoice) => (
                        <option key={invoice.id} value={invoice.id}>
                            {invoice.invoice_number || `Invoice #${invoice.id}`} · Due {formatAmount(invoice.due_total ?? invoiceDueAmount(invoice), invoice.currency || 'BDT')}
                        </option>
                    ))}
                </select>
                {selectedProformaInvoiceId && !invoicesQuery.isFetching && !invoices.length && !form.invoice_id ? (
                    <span className="mt-2 text-xs text-base-content/60">No invoice is required; this payment will be connected directly to the PI.</span>
                ) : null}
            </label>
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
                <select name="payment_method" className={`select select-bordered w-full ${selectedCustomerId ? LOCKED_FIELD_CLASSES : ''}`} value={form.payment_method} onChange={onFieldChange} disabled={Boolean(selectedCustomerId)}>
                    {PAYMENT_TYPE_OPTIONS.map((option) => (
                        <option key={option.value || 'empty'} value={option.value}>{option.label}</option>
                    ))}
                </select>
                {selectedCustomerId ? <span className="mt-2 text-xs text-base-content/60">Fixed from the selected customer.</span> : null}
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
                <button type="submit" className="btn btn-success" disabled={isSaving || !form.proforma_invoice_id}>
                    {isSaving ? 'Saving...' : submitLabel}
                </button>
            </div>
        </form>
    );
}

function CreatePaymentPage() {
    const [error, setError] = useState('');
    const [form, setForm] = useState(EMPTY_FORM);
    const [selectedInvoice, setSelectedInvoice] = useState(null);
    const [selectedProformaInvoice, setSelectedProformaInvoice] = useState(null);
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

    const onSelectCustomer = (customer) => {
        setSelectedInvoice(null);
        setSelectedProformaInvoice(null);
        setForm((current) => ({
            ...current,
            invoice_id: '',
            proforma_invoice_id: '',
            paid_amount: '0',
            payment_method: customer?.payment_type || '',
        }));
    };

    const onSelectProformaInvoice = (proformaInvoice) => {
        setSelectedProformaInvoice(proformaInvoice);
        setForm((current) => ({
            ...current,
            proforma_invoice_id: String(proformaInvoice?.id || ''),
            paid_amount: String(Number(proformaInvoice?.due_total ?? proformaInvoice?.grand_total ?? 0)),
        }));
    };

    const onSelectInvoice = (invoice) => {
        setSelectedInvoice(invoice);
        setForm((current) => ({
            ...current,
            invoice_id: String(invoice.id || ''),
            paid_amount: invoiceDueAmount(invoice),
        }));
    };

    const onClearInvoice = () => {
        setSelectedInvoice(null);
        setForm((current) => ({
            ...current,
            invoice_id: '',
            paid_amount: String(Number(selectedProformaInvoice?.due_total ?? selectedProformaInvoice?.grand_total ?? 0)),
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
                            <p className="mt-2 text-sm text-base-content/70">Record a payment against a proforma invoice, with an optional invoice link.</p>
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
                        selectedInvoice={selectedInvoice}
                        selectedProformaInvoice={selectedProformaInvoice}
                        onSelectCustomer={onSelectCustomer}
                        onSelectProformaInvoice={onSelectProformaInvoice}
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
