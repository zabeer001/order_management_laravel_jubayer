import React, { useEffect, useState } from 'react';
import { AlertTriangle, Edit3 } from 'lucide-react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CURRENCY_OPTIONS } from '@/backend/shared/currencyOptions';
import { PAYMENT_TYPE_OPTIONS } from '@/backend/shared/paymentTypeOptions';
import { updateProformaInvoice } from '../../../proformaInvoices/api/proformaInvoiceApi';
import { formatDate, formatMoney, formatNumber, titleize } from '../_utils/orderShowFormatters';
import { roundGlobalNumber } from '@/shared/numberFormat';
import { orderTotalAmount, proformaInvoiceGrandTotal } from '@/backend/shared/proformaInvoiceAmount';

function buildForm(proformaInvoice) {
    return {
        pi_number: proformaInvoice?.pi_number || '',
        pi_date: proformaInvoice?.pi_date || '',
        delivery_date: proformaInvoice?.delivery_date || '',
        currency: proformaInvoice?.currency || 'BDT',
        payment_type: proformaInvoice?.payment_type || '',
        conversion_rate: proformaInvoice?.conversion_rate ?? '',
        subtotal: String(roundGlobalNumber(proformaInvoice?.subtotal)),
        bank_document_charge: String(roundGlobalNumber(proformaInvoice?.bank_document_charge)),
        freight_courier_charge: String(roundGlobalNumber(proformaInvoice?.freight_courier_charge)),
        grand_total: String(roundGlobalNumber(proformaInvoice?.grand_total)),
        amount_in_words: proformaInvoice?.amount_in_words || '',
        status: proformaInvoice?.status || 'draft',
    };
}

function normalizePayload(form, proformaInvoice, order) {
    const subtotal = orderTotalAmount(order);
    const bankDocumentCharge = roundGlobalNumber(form.bank_document_charge);
    const freightCourierCharge = roundGlobalNumber(form.freight_courier_charge);

    return {
        ...form,
        order_id: Number(proformaInvoice.order_id || order?.id),
        customer_id: Number(proformaInvoice.customer_id || proformaInvoice.customer?.id || order?.customer_id || order?.customer?.id),
        delivery_date: form.delivery_date || null,
        conversion_rate: form.conversion_rate === '' ? null : Number(form.conversion_rate),
        subtotal,
        bank_document_charge: bankDocumentCharge,
        freight_courier_charge: freightCourierCharge,
        grand_total: proformaInvoiceGrandTotal([order], bankDocumentCharge, freightCourierCharge),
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

function ProformaInvoiceDetailsModal({ proformaInvoice, order, onClose }) {
    const queryClient = useQueryClient();
    const [isEditing, setIsEditing] = useState(false);
    const [isConfirmingEdit, setIsConfirmingEdit] = useState(false);
    const [form, setForm] = useState(() => buildForm(proformaInvoice));
    const [error, setError] = useState('');
    const updateMutation = useMutation({
        mutationFn: () => {
            if (!proformaInvoice) {
                throw new Error('Proforma invoice is not available.');
            }

            return updateProformaInvoice(proformaInvoice.id, normalizePayload(form, proformaInvoice, order));
        },
        onSuccess: () => {
            setError('');
            setIsEditing(false);
            queryClient.invalidateQueries({ queryKey: ['order-show', Number(order?.id)] });
            onClose();
        },
        onError: (err) => setError(err.message || 'Failed to update proforma invoice.'),
    });

    useEffect(() => {
        setForm(buildForm(proformaInvoice));
        setIsEditing(false);
        setIsConfirmingEdit(false);
        setError('');
    }, [proformaInvoice]);

    if (!proformaInvoice) return null;

    const currency = proformaInvoice.currency || order?.currency || 'BDT';
    const orderNumber = order?.order_number || `Order ${order?.id || ''}`;
    const onFieldChange = (event) => {
        const { name, value } = event.target;
        setForm((current) => ({ ...current, [name]: value }));
    };
    const closeModal = () => {
        if (updateMutation.isPending) return;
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
    const subtotal = orderTotalAmount(order);
    const grandTotal = proformaInvoiceGrandTotal(
        [order],
        form.bank_document_charge,
        form.freight_courier_charge,
    );

    return (
        <>
            <div className="modal modal-open">
                <div className="modal-box max-w-3xl">
                    <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
                        <div>
                            <h3 className="text-lg font-bold">Proforma Invoice Details</h3>
                            <p className="mt-1 text-sm text-base-content/70">{proformaInvoice.pi_number || `PI #${proformaInvoice.id}`}</p>
                        </div>
                        <div className="flex items-center gap-2">
                            {!isEditing ? (
                                <button type="button" className="btn btn-sm btn-outline" onClick={() => setIsConfirmingEdit(true)}>
                                    <Edit3 className="size-3.5" />
                                    Edit
                                </button>
                            ) : null}
                            <button type="button" className="btn btn-sm btn-circle btn-ghost" onClick={closeModal} disabled={updateMutation.isPending}>x</button>
                        </div>
                    </div>

                    {error ? <div className="alert alert-error mb-4 py-2 text-sm">{error}</div> : null}

                    {isEditing ? (
                        <form className="grid gap-4 md:grid-cols-2" onSubmit={onSubmit}>
                            <label className="form-control w-full">
                                <span className="label-text mb-2">PI Number</span>
                                <input type="text" name="pi_number" className="input input-bordered w-full" value={form.pi_number} onChange={onFieldChange} />
                            </label>
                            <label className="form-control w-full">
                                <span className="label-text mb-2">PI Date</span>
                                <input type="date" name="pi_date" className="input input-bordered w-full" value={form.pi_date} onChange={onFieldChange} />
                            </label>
                            <label className="form-control w-full">
                                <span className="label-text mb-2">Delivery Date</span>
                                <input type="date" name="delivery_date" className="input input-bordered w-full" value={form.delivery_date} onChange={onFieldChange} />
                            </label>
                            <label className="form-control w-full">
                                <span className="label-text mb-2">Currency</span>
                                <select name="currency" className="select select-bordered w-full" value={form.currency} onChange={onFieldChange}>
                                    {CURRENCY_OPTIONS.map((option) => (
                                        <option key={option.value} value={option.value}>
                                            {option.label}
                                        </option>
                                    ))}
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
                                    <option value="approved">Approved</option>
                                    <option value="in_progress">In Progress</option>
                                    <option value="cancelled">Cancelled</option>
                                </select>
                            </label>
                            <label className="form-control w-full">
                                <span className="label-text mb-2">Subtotal</span>
                                <div className="join w-full">
                                    <input type="number" min="0" step="0.01" name="subtotal" className="input input-bordered join-item min-w-0 flex-1 bg-base-200" value={subtotal} readOnly />
                                    <span className="join-item flex items-center border border-base-300 bg-base-200 px-4 font-semibold">{form.currency}</span>
                                </div>
                            </label>
                            {['bank_document_charge', 'freight_courier_charge'].map((field) => (
                                <label key={field} className="form-control w-full">
                                    <span className="label-text mb-2">{field.replaceAll('_', ' ')}</span>
                                    <div className="join w-full">
                                        <input type="number" min="0" step="0.01" name={field} className="input input-bordered join-item min-w-0 flex-1" value={form[field]} onChange={onFieldChange} />
                                        <span className="join-item flex items-center border border-base-300 bg-base-200 px-4 font-semibold">{form.currency}</span>
                                    </div>
                                </label>
                            ))}
                            <label className="form-control w-full">
                                <span className="label-text mb-2">Grand Total</span>
                                <div className="join w-full">
                                    <input type="number" min="0" step="0.01" name="grand_total" className="input input-bordered join-item min-w-0 flex-1 bg-base-200" value={grandTotal} readOnly />
                                    <span className="join-item flex items-center border border-base-300 bg-base-200 px-4 font-semibold">{form.currency}</span>
                                </div>
                            </label>
                            <label className="form-control w-full md:col-span-2">
                                <span className="label-text mb-2">Total Amount in Words</span>
                                <textarea name="amount_in_words" className="textarea textarea-bordered min-h-20 w-full" value={form.amount_in_words} onChange={onFieldChange} />
                            </label>
                            <div className="modal-action md:col-span-2">
                                <button type="button" className="btn btn-ghost" onClick={() => setIsEditing(false)} disabled={updateMutation.isPending}>Cancel</button>
                                <button type="submit" className="btn btn-success" disabled={updateMutation.isPending}>
                                    {updateMutation.isPending ? 'Saving...' : 'Update Proforma Invoice'}
                                </button>
                            </div>
                        </form>
                    ) : (
                        <>
                            <div className="grid gap-3 md:grid-cols-2">
                                <DetailStat title="PI Number" value={proformaInvoice.pi_number} />
                                <DetailStat title="Status" value={titleize(proformaInvoice.status)} />
                                <DetailStat title="PI Date" value={formatDate(proformaInvoice.pi_date)} />
                                <DetailStat title="Delivery Date" value={formatDate(proformaInvoice.delivery_date)} />
                                <DetailStat title="Currency" value={currency} />
                                <DetailStat title="Subtotal" value={formatMoney(proformaInvoice.subtotal, currency)} />
                                <DetailStat title="Grand Total" value={formatMoney(proformaInvoice.grand_total, currency)} />
                                <DetailStat title="Bank Document Charge" value={formatMoney(proformaInvoice.bank_document_charge, currency)} />
                                <DetailStat title="Freight/Courier Charge" value={formatMoney(proformaInvoice.freight_courier_charge, currency)} />
                                <DetailStat title="Conversion Rate" value={proformaInvoice.conversion_rate ? formatNumber(proformaInvoice.conversion_rate) : '-'} />
                                <DetailStat title="Payment Type" value={titleize(proformaInvoice.payment_type)} />
                                <div className="rounded-lg border border-base-300 bg-base-200 p-3 md:col-span-2">
                                    <p className="text-xs font-medium uppercase text-base-content/60">Total Amount in Words</p>
                                    <p className="mt-1 whitespace-pre-wrap text-sm font-semibold">{proformaInvoice.amount_in_words || '-'}</p>
                                </div>
                            </div>
                            <div className="modal-action">
                                <button type="button" className="btn btn-ghost" onClick={closeModal}>Close</button>
                            </div>
                        </>
                    )}
                </div>
                <button type="button" className="modal-backdrop" onClick={closeModal} aria-label="Close proforma invoice details modal" />
            </div>

            {isConfirmingEdit ? (
                <div className="modal modal-open">
                    <div className="modal-box max-w-md">
                        <div className="flex items-start gap-4">
                            <div className="rounded-full bg-warning/15 p-3 text-warning">
                                <AlertTriangle className="size-6" />
                            </div>
                            <div className="min-w-0">
                                <h3 className="text-lg font-bold">Edit proforma invoice?</h3>
                                <p className="mt-2 text-sm leading-6 text-base-content/70">
                                    You are about to edit the proforma invoice for <span className="font-semibold text-base-content">{orderNumber}</span>.
                                    Changes will update this order after saving.
                                </p>
                            </div>
                        </div>
                        <div className="modal-action">
                            <button type="button" className="btn btn-ghost" onClick={() => setIsConfirmingEdit(false)}>Cancel</button>
                            <button type="button" className="btn btn-warning" onClick={confirmEdit}>Continue Editing</button>
                        </div>
                    </div>
                    <button type="button" className="modal-backdrop" onClick={() => setIsConfirmingEdit(false)} aria-label="Cancel proforma invoice edit confirmation" />
                </div>
            ) : null}
        </>
    );
}

export default ProformaInvoiceDetailsModal;
