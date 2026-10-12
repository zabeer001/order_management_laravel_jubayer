import React, { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { PAYMENT_TYPE_OPTIONS } from '@/backend/shared/paymentTypeOptions';
import { createInvoice } from '../../../invoice/api/invoiceApi';
import { generateInvoiceNumber } from '../../../invoice/CreateInvoicePage';

const EMPTY_FORM = {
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

function normalizePayload(form, order, proformaInvoice) {
    return {
        ...form,
        customer_id: Number(order.customer_id || order.customer?.id),
        order_id: Number(order.id),
        proforma_invoice_id: proformaInvoice?.id ? Number(proformaInvoice.id) : null,
        conversion_rate: form.conversion_rate === '' ? null : Number(form.conversion_rate),
        total_amount: Number(form.total_amount || 0),
    };
}

function AddInvoiceModal({ isOpen, onClose, order, proformaInvoice, invalidateQueryKey }) {
    const queryClient = useQueryClient();
    const initialCurrency = ['BDT', 'USD'].includes(order?.currency) ? order.currency : 'BDT';
    const initialPaymentType = proformaInvoice?.payment_type || order?.payment_type || order?.customer?.payment_type || '';
    const [form, setForm] = useState(() => ({ ...EMPTY_FORM, currency: initialCurrency, payment_type: initialPaymentType }));
    const [error, setError] = useState('');
    const createMutation = useMutation({
        mutationFn: () => createInvoice(normalizePayload(form, order, proformaInvoice)),
        onSuccess: () => {
            setForm({ ...EMPTY_FORM, currency: initialCurrency, payment_type: initialPaymentType });
            setError('');
            queryClient.invalidateQueries({ queryKey: invalidateQueryKey || ['order-show', order.id] });
            onClose();
        },
        onError: (err) => setError(err.message || 'Failed to create invoice.'),
    });

    if (!isOpen || !order) {
        return null;
    }

    const onFieldChange = (event) => {
        const { name, value } = event.target;
        setForm((current) => ({ ...current, [name]: value }));
    };
    const onGenerateInvoiceNumber = () => {
        setForm((current) => ({ ...current, invoice_number: generateInvoiceNumber() }));
    };

    const closeModal = () => {
        if (createMutation.isPending) {
            return;
        }

        setForm({ ...EMPTY_FORM, currency: initialCurrency, payment_type: initialPaymentType });
        setError('');
        onClose();
    };

    const onSubmit = (event) => {
        event.preventDefault();
        setError('');
        createMutation.mutate();
    };

    return (
        <div className="modal modal-open">
            <div className="modal-box max-w-3xl">
                <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
                    <div>
                        <h3 className="text-lg font-bold">Add Invoice</h3>
                        <p className="mt-1 text-sm text-base-content/70">
                            {order.order_number || `Order #${order.id}`} · {order.customer?.name || 'Customer'}
                        </p>
                    </div>
                    <button type="button" className="btn btn-sm btn-circle btn-ghost" onClick={closeModal} disabled={createMutation.isPending}>
                        x
                    </button>
                </div>

                {error ? <div className="alert alert-error mb-4 py-2 text-sm">{error}</div> : null}
                <form className="grid gap-4 md:grid-cols-2" onSubmit={onSubmit} autoComplete="off">
                    <label className="form-control w-full">
                        <span className="label-text mb-2">Invoice Number</span>
                        <div className="join w-full">
                            <input type="text" name="invoice_number" className="input input-bordered join-item min-w-0 flex-1" value={form.invoice_number} onChange={onFieldChange} />
                            <button type="button" className="btn btn-outline join-item" onClick={onGenerateInvoiceNumber}>
                                Auto Generate
                            </button>
                        </div>
                    </label>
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
                    <label className="form-control w-full">
                        <span className="label-text mb-2">Document Type</span>
                        <input type="text" name="document_type" className="input input-bordered w-full" value={form.document_type} onChange={onFieldChange} />
                    </label>
                    <label className="form-control w-full">
                        <span className="label-text mb-2">Currency</span>
                        <select name="currency" className="select select-bordered w-full" value={form.currency} onChange={onFieldChange}>
                            <option value="BDT">BDT</option>
                            <option value="USD">USD</option>
                        </select>
                    </label>
                    <label className="form-control w-full">
                        <span className="label-text mb-2">Payment Type</span>
                        <select name="payment_type" className="select select-bordered w-full" value={form.payment_type} onChange={onFieldChange}>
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
                            <input type="number" min="0" step="any" name="total_amount" className="input input-bordered join-item min-w-0 flex-1" value={form.total_amount} onChange={onFieldChange} />
                            <span className="join-item flex items-center border border-base-300 bg-base-200 px-4 font-semibold">{form.currency}</span>
                        </div>
                    </label>
                    <label className="form-control w-full md:col-span-2">
                        <span className="label-text mb-2">Total Amount in Words</span>
                        <textarea name="amount_in_words" className="textarea textarea-bordered min-h-20 w-full" value={form.amount_in_words} onChange={onFieldChange} />
                    </label>
                    <div className="modal-action md:col-span-2">
                        <button type="button" className="btn btn-ghost" onClick={closeModal} disabled={createMutation.isPending}>
                            Cancel
                        </button>
                        <button type="submit" className="btn btn-success" disabled={createMutation.isPending}>
                            {createMutation.isPending ? 'Saving...' : 'Create Invoice'}
                        </button>
                    </div>
                </form>
            </div>
            <button type="button" className="modal-backdrop" onClick={closeModal} aria-label="Close add invoice modal" />
        </div>
    );
}

export default AddInvoiceModal;
