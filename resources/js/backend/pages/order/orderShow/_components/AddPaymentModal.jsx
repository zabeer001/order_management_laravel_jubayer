import React, { useMemo, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createPayment } from '../../../payment/api/paymentApi';
import { formatMoney } from '../_utils/orderShowFormatters';

const EMPTY_FORM = {
    invoice_id: '',
    payment_date: '',
    paid_amount: '',
    amount_in_words: '',
    payment_method: '',
    reference_number: '',
    payment_note: '',
};

function invoiceDueAmount(invoice) {
    if (!invoice) return '';

    const paidTotal = Number(invoice.paid_total || 0);
    const totalAmount = Number(invoice.total_amount || 0);
    const dueTotal = invoice.due_total ?? Math.max(totalAmount - paidTotal, 0);

    return String(Number(dueTotal || 0));
}

function normalizePayload(form) {
    return {
        invoice_id: Number(form.invoice_id),
        payment_date: form.payment_date || null,
        paid_amount: Number(form.paid_amount || 0),
        amount_in_words: form.amount_in_words || null,
        payment_method: form.payment_method || null,
        reference_number: form.reference_number || null,
        payment_note: form.payment_note || null,
    };
}

function AddPaymentModal({ isOpen, onClose, order, invoices, currency }) {
    const queryClient = useQueryClient();
    const [form, setForm] = useState(EMPTY_FORM);
    const [error, setError] = useState('');
    const selectedInvoice = useMemo(
        () => invoices.find((invoice) => String(invoice.id) === String(form.invoice_id)) || null,
        [form.invoice_id, invoices]
    );
    const payableInvoices = useMemo(
        () => invoices.filter((invoice) => Number(invoice.due_total || 0) > 0 && invoice.payment_status !== 'paid' && !invoice.is_paid),
        [invoices]
    );
    const selectedDue = Number(invoiceDueAmount(selectedInvoice) || 0);
    const createMutation = useMutation({
        mutationFn: () => createPayment(normalizePayload(form)),
        onSuccess: () => {
            setForm(EMPTY_FORM);
            setError('');
            queryClient.invalidateQueries({ queryKey: ['order-show', order.id] });
            onClose();
        },
        onError: (err) => setError(err.message || 'Failed to create payment.'),
    });

    if (!isOpen || !order) {
        return null;
    }

    const onFieldChange = (event) => {
        const { name, value } = event.target;
        if (name === 'invoice_id') {
            const invoice = invoices.find((item) => String(item.id) === String(value)) || null;

            setForm((current) => ({
                ...current,
                invoice_id: value,
                paid_amount: invoiceDueAmount(invoice),
            }));
            return;
        }

        setForm((current) => ({ ...current, [name]: value }));
    };

    const closeModal = () => {
        if (createMutation.isPending) {
            return;
        }

        setForm(EMPTY_FORM);
        setError('');
        onClose();
    };

    const onSubmit = (event) => {
        event.preventDefault();
        const paidAmount = Number(form.paid_amount || 0);

        if (!selectedInvoice) {
            setError('Select an invoice first.');
            return;
        }

        if (paidAmount <= 0) {
            setError('Payment amount must be greater than zero.');
            return;
        }

        if (paidAmount > selectedDue) {
            setError(`Payment cannot be greater than the invoice due of ${formatMoney(selectedDue, selectedInvoice.currency || currency)}.`);
            return;
        }

        setError('');
        createMutation.mutate();
    };

    return (
        <div className="modal modal-open">
            <div className="modal-box max-w-3xl">
                <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
                    <div>
                        <h3 className="text-lg font-bold">Add Payment</h3>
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
                    <label className="form-control w-full md:col-span-2">
                        <span className="label-text mb-2">Invoice</span>
                        <select name="invoice_id" className="select select-bordered w-full" value={form.invoice_id} onChange={onFieldChange} required>
                            <option value="">Select invoice</option>
                            {payableInvoices.map((invoice) => {
                                const invoiceCurrency = invoice.currency || currency;
                                const dueTotal = Number(invoice.due_total || 0);

                                return (
                                    <option key={invoice.id} value={invoice.id}>
                                        {invoice.invoice_number || `Invoice #${invoice.id}`} · Total {formatMoney(invoice.total_amount, invoiceCurrency)} · Paid{' '}
                                        {formatMoney(invoice.paid_total, invoiceCurrency)} · Due {formatMoney(dueTotal, invoiceCurrency)}
                                    </option>
                                );
                            })}
                        </select>
                    </label>
                    <label className="form-control w-full">
                        <span className="label-text mb-2">Payment Date</span>
                        <input type="date" name="payment_date" className="input input-bordered w-full" value={form.payment_date} onChange={onFieldChange} />
                    </label>
                    <label className="form-control w-full">
                        <span className="label-text mb-2">Paid Amount</span>
                        <input
                            type="number"
                            min="0"
                            max={selectedInvoice ? selectedDue : undefined}
                            step="any"
                            name="paid_amount"
                            className="input input-bordered w-full"
                            value={form.paid_amount}
                            onChange={onFieldChange}
                        />
                    </label>
                    {selectedInvoice ? (
                        <div className="rounded-lg border border-base-300 bg-base-200 p-3 text-sm md:col-span-2">
                            <span className="font-semibold">Remaining due:</span> {formatMoney(selectedDue, selectedInvoice.currency || currency)}
                        </div>
                    ) : null}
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
                    <label className="form-control w-full">
                        <span className="label-text mb-2">Reference Number</span>
                        <input type="text" name="reference_number" className="input input-bordered w-full" value={form.reference_number} onChange={onFieldChange} />
                    </label>
                    <label className="form-control w-full md:col-span-2">
                        <span className="label-text mb-2">Payment Note</span>
                        <textarea name="payment_note" className="textarea textarea-bordered min-h-24 w-full" value={form.payment_note} onChange={onFieldChange} />
                    </label>
                    <div className="modal-action md:col-span-2">
                        <button type="button" className="btn btn-ghost" onClick={closeModal} disabled={createMutation.isPending}>
                            Cancel
                        </button>
                        <button type="submit" className="btn btn-success" disabled={createMutation.isPending || !selectedInvoice || selectedDue <= 0}>
                            {createMutation.isPending ? 'Saving...' : 'Create Payment'}
                        </button>
                    </div>
                </form>
            </div>
            <button type="button" className="modal-backdrop" onClick={closeModal} aria-label="Close add payment modal" />
        </div>
    );
}

export default AddPaymentModal;
