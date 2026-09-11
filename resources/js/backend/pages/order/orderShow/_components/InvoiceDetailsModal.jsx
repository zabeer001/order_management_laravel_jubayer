import React, { useEffect, useState } from 'react';
import { AlertTriangle, Edit3 } from 'lucide-react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { PAYMENT_TYPE_OPTIONS } from '@/backend/shared/paymentTypeOptions';
import { updateInvoice } from '../../../invoice/api/invoiceApi';
import { generateInvoiceNumber } from '../../../invoice/CreateInvoicePage';
import { formatDate, formatMoney, formatNumber, titleize } from '../_utils/orderShowFormatters';

function buildForm(invoice) {
    const currency = ['BDT', 'USD'].includes(invoice?.currency) ? invoice.currency : 'BDT';

    return {
        invoice_number: invoice?.invoice_number || '',
        lc_no: invoice?.lc_no || '',
        lc_submission_date: invoice?.lc_submission_date || '',
        proforma_invoice_id: invoice?.proforma_invoice_id || '',
        document_type: invoice?.document_type || 'invoice',
        invoice_date: invoice?.invoice_date || '',
        currency,
        payment_type: invoice?.payment_type || '',
        conversion_rate: invoice?.conversion_rate ?? '',
        total_amount: String(invoice?.total_amount || 0),
        amount_in_words: invoice?.amount_in_words || '',
        payment_status: invoice?.payment_status || 'unpaid',
        status: invoice?.status || 'draft',
    };
}

function normalizePayload(form, invoice, order) {
    return {
        ...form,
        customer_id: Number(invoice.customer_id || invoice.customer?.id || order?.customer_id || order?.customer?.id),
        proforma_invoice_id: form.proforma_invoice_id ? Number(form.proforma_invoice_id) : null,
        conversion_rate: form.conversion_rate === '' ? null : Number(form.conversion_rate),
        total_amount: Number(form.total_amount || 0),
    };
}

function DetailStat({ title, value }) {
    return (
        <div className="rounded-lg border border-base-300 bg-base-200 p-3">
            <p className="text-xs font-medium uppercase text-base-content/60">{title}</p>
            <p className="mt-1 break-words text-sm font-semibold">{value || '-'}</p>
        </div>
    );
}

function InvoiceDetailsModal({ invoice, order, onClose, invalidateQueryKey }) {
    const queryClient = useQueryClient();
    const [isEditing, setIsEditing] = useState(false);
    const [isConfirmingEdit, setIsConfirmingEdit] = useState(false);
    const [form, setForm] = useState(() => buildForm(invoice));
    const [error, setError] = useState('');
    const updateMutation = useMutation({
        mutationFn: () => {
            if (!invoice) {
                throw new Error('Invoice is not available.');
            }

            return updateInvoice(invoice.id, normalizePayload(form, invoice, order));
        },
        onSuccess: () => {
            setError('');
            setIsEditing(false);
            queryClient.invalidateQueries({ queryKey: invalidateQueryKey || ['order-show', Number(order?.id)] });
            onClose();
        },
        onError: (err) => setError(err.message || 'Failed to update invoice.'),
    });

    useEffect(() => {
        setForm(buildForm(invoice));
        setIsEditing(false);
        setIsConfirmingEdit(false);
        setError('');
    }, [invoice]);

    if (!invoice) {
        return null;
    }

    const currency = invoice.currency || order?.currency || 'BDT';
    const orderNumber = order?.order_number || `Order ${order?.id || ''}`;

    const onFieldChange = (event) => {
        const { name, value } = event.target;
        setForm((current) => ({ ...current, [name]: value }));
    };

    const onGenerateInvoiceNumber = () => {
        setForm((current) => ({ ...current, invoice_number: generateInvoiceNumber() }));
    };

    const closeModal = () => {
        if (updateMutation.isPending) {
            return;
        }

        setIsConfirmingEdit(false);
        onClose();
    };

    const confirmEdit = () => {
        setIsConfirmingEdit(false);
        setIsEditing(true);
    };

    const onSubmit = (event) => {
        event.preventDefault();
        setError('');
        updateMutation.mutate();
    };

    return (
        <>
            <div className="modal modal-open">
                <div className="modal-box max-w-3xl">
                    <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
                        <div>
                            <h3 className="text-lg font-bold">Invoice Details</h3>
                            <p className="mt-1 text-sm text-base-content/70">{invoice.invoice_number || `Invoice #${invoice.id}`}</p>
                        </div>
                        <div className="flex items-center gap-2">
                            {!isEditing ? (
                                <button type="button" className="btn btn-sm btn-outline" onClick={() => setIsConfirmingEdit(true)}>
                                    <Edit3 className="size-3.5" />
                                    Edit
                                </button>
                            ) : null}
                            <button type="button" className="btn btn-sm btn-circle btn-ghost" onClick={closeModal} disabled={updateMutation.isPending}>
                                x
                            </button>
                        </div>
                    </div>

                    {error ? <div className="alert alert-error mb-4 py-2 text-sm">{error}</div> : null}

                    {isEditing ? (
                        <form className="grid gap-4 md:grid-cols-2" onSubmit={onSubmit}>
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
                                <button type="button" className="btn btn-ghost" onClick={() => setIsEditing(false)} disabled={updateMutation.isPending}>
                                    Cancel
                                </button>
                                <button type="submit" className="btn btn-success" disabled={updateMutation.isPending}>
                                    {updateMutation.isPending ? 'Saving...' : 'Update Invoice'}
                                </button>
                            </div>
                        </form>
                    ) : (
                        <>
                            <div className="grid gap-3 md:grid-cols-2">
                                <DetailStat title="Invoice Number" value={invoice.invoice_number} />
                                <DetailStat title="Status" value={titleize(invoice.status)} />
                                <DetailStat title="Payment Status" value={titleize(invoice.payment_status)} />
                                <DetailStat title="Invoice Date" value={formatDate(invoice.invoice_date)} />
                                <DetailStat title="LC No." value={invoice.lc_no} />
                                <DetailStat title="LC Submission Date" value={formatDate(invoice.lc_submission_date)} />
                                <DetailStat title="Currency" value={currency} />
                                <DetailStat title="Total" value={formatMoney(invoice.total_amount, currency)} />
                                <DetailStat title="Conversion Rate" value={invoice.conversion_rate ? formatNumber(invoice.conversion_rate) : '-'} />
                                <DetailStat title="Payment Type" value={titleize(invoice.payment_type)} />
                                <div className="rounded-lg border border-base-300 bg-base-200 p-3 md:col-span-2">
                                    <p className="text-xs font-medium uppercase text-base-content/60">Total Amount in Words</p>
                                    <p className="mt-1 whitespace-pre-wrap text-sm font-semibold">{invoice.amount_in_words || '-'}</p>
                                </div>
                            </div>

                            <div className="modal-action">
                                <button type="button" className="btn btn-ghost" onClick={closeModal}>
                                    Close
                                </button>
                            </div>
                        </>
                    )}
                </div>
                <button type="button" className="modal-backdrop" onClick={closeModal} aria-label="Close invoice details modal" />
            </div>

            {isConfirmingEdit ? (
                <div className="modal modal-open">
                    <div className="modal-box max-w-md">
                        <div className="flex items-start gap-4">
                            <div className="rounded-full bg-warning/15 p-3 text-warning">
                                <AlertTriangle className="size-6" />
                            </div>
                            <div className="min-w-0">
                                <h3 className="text-lg font-bold">Edit invoice?</h3>
                                <p className="mt-2 text-sm leading-6 text-base-content/70">
                                    You are about to edit the invoice for <span className="font-semibold text-base-content">{orderNumber}</span>.
                                    Changes will update this order after saving.
                                </p>
                            </div>
                        </div>
                        <div className="modal-action">
                            <button type="button" className="btn btn-ghost" onClick={() => setIsConfirmingEdit(false)}>
                                Cancel
                            </button>
                            <button type="button" className="btn btn-warning" onClick={confirmEdit}>
                                Continue Editing
                            </button>
                        </div>
                    </div>
                    <button type="button" className="modal-backdrop" onClick={() => setIsConfirmingEdit(false)} aria-label="Cancel invoice edit confirmation" />
                </div>
            ) : null}
        </>
    );
}

export default InvoiceDetailsModal;
