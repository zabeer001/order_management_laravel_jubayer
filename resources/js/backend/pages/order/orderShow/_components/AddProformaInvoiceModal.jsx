import React, { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CURRENCY_OPTIONS } from '@/backend/shared/currencyOptions';
import { PAYMENT_TYPE_OPTIONS } from '@/backend/shared/paymentTypeOptions';
import { createProformaInvoice } from '../../../proformaInvoices/api/proformaInvoiceApi';
import { generatePiNumber } from '../../../proformaInvoices/CreateProformaInvoicePage';
import { roundGlobalNumber } from '@/shared/numberFormat';
import { orderTotalAmount, proformaInvoiceGrandTotal } from '@/backend/shared/proformaInvoiceAmount';

const EMPTY_FORM = {
    pi_number: '',
    pi_date: '',
    delivery_date: '',
    currency: 'BDT',
    payment_type: '',
    conversion_rate: '',
    subtotal: '0',
    bank_document_charge: '0',
    freight_courier_charge: '0',
    grand_total: '0',
    amount_in_words: '',
    status: 'draft',
};

function normalizePayload(form, order) {
    const subtotal = orderTotalAmount(order);
    const bankDocumentCharge = roundGlobalNumber(form.bank_document_charge);
    const freightCourierCharge = roundGlobalNumber(form.freight_courier_charge);

    return {
        ...form,
        order_id: Number(order.id),
        customer_id: Number(order.customer_id || order.customer?.id),
        delivery_date: form.delivery_date || null,
        conversion_rate: form.conversion_rate === '' ? null : Number(form.conversion_rate),
        subtotal,
        bank_document_charge: bankDocumentCharge,
        freight_courier_charge: freightCourierCharge,
        grand_total: proformaInvoiceGrandTotal([order], bankDocumentCharge, freightCourierCharge),
    };
}

function AddProformaInvoiceModal({ isOpen, onClose, order }) {
    const queryClient = useQueryClient();
    const initialCurrency = order?.currency || 'BDT';
    const [form, setForm] = useState(() => ({ ...EMPTY_FORM, currency: initialCurrency, delivery_date: order?.delivery_date || '' }));
    const [error, setError] = useState('');
    const createMutation = useMutation({
        mutationFn: () => createProformaInvoice(normalizePayload(form, order)),
        onSuccess: () => {
            setForm({ ...EMPTY_FORM, currency: initialCurrency, delivery_date: order?.delivery_date || '' });
            setError('');
            queryClient.invalidateQueries({ queryKey: ['order-show', order.id] });
            onClose();
        },
        onError: (err) => setError(err.message || 'Failed to create proforma invoice.'),
    });

    if (!isOpen || !order) return null;

    const onFieldChange = (event) => {
        const { name, value } = event.target;
        setForm((current) => ({ ...current, [name]: value }));
    };
    const onGeneratePiNumber = () => {
        setForm((current) => ({ ...current, pi_number: generatePiNumber() }));
    };
    const closeModal = () => {
        if (createMutation.isPending) return;
        setForm({ ...EMPTY_FORM, currency: initialCurrency, delivery_date: order?.delivery_date || '' });
        setError('');
        onClose();
    };
    const onSubmit = (event) => {
        event.preventDefault();
        setError('');
        createMutation.mutate();
    };
    const subtotal = orderTotalAmount(order);
    const grandTotal = proformaInvoiceGrandTotal(
        [order],
        form.bank_document_charge,
        form.freight_courier_charge,
    );

    return (
        <div className="modal modal-open">
            <div className="modal-box max-w-3xl">
                <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
                    <div>
                        <h3 className="text-lg font-bold">Add Proforma Invoice</h3>
                        <p className="mt-1 text-sm text-base-content/70">
                            {order.order_number || `Order #${order.id}`} · {order.customer?.name || 'Customer'}
                        </p>
                    </div>
                    <button type="button" className="btn btn-sm btn-circle btn-ghost" onClick={closeModal} disabled={createMutation.isPending}>x</button>
                </div>

                {error ? <div className="alert alert-error mb-4 py-2 text-sm">{error}</div> : null}

                <form className="grid gap-4 md:grid-cols-2" onSubmit={onSubmit} autoComplete="off">
                    <div className="form-control w-full">
                        <span className="label-text mb-2">PI Number</span>
                        <div className="join w-full">
                            <input type="text" name="pi_number" className="input input-bordered join-item min-w-0 flex-1" value={form.pi_number} onChange={onFieldChange} />
                            <button type="button" className="btn btn-outline join-item" onClick={onGeneratePiNumber}>
                                Auto Generate
                            </button>
                        </div>
                    </div>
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
                        <button type="button" className="btn btn-ghost" onClick={closeModal} disabled={createMutation.isPending}>Cancel</button>
                        <button type="submit" className="btn btn-success" disabled={createMutation.isPending}>
                            {createMutation.isPending ? 'Saving...' : 'Create Proforma Invoice'}
                        </button>
                    </div>
                </form>
            </div>
            <button type="button" className="modal-backdrop" onClick={closeModal} aria-label="Close add proforma invoice modal" />
        </div>
    );
}

export default AddProformaInvoiceModal;
