import React, { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createOrderItem } from '../api/orderItemApi';
import { CURRENCY_OPTIONS } from '@/backend/shared/currencyOptions';
import { UNIT_OPTIONS } from '@/backend/shared/unitOptions';
import { calculateItemLineTotal } from '@/shared/numberFormat';

const EMPTY_FORM = {
    item_code: '',
    item_name: '',
    item_type: '',
    color: '',
    description: '',
    size_type: '',
    currency: '',
    hh_code: '',
    weight: '',
    quantity: '0',
    unit: '',
    unit_price: '0',
    line_total: '',
    remarks: '',
};

function normalizePayload(form, order) {
    const quantity = Number(form.quantity || 0);
    const unitPrice = Number(form.unit_price || 0);

    return {
        ...form,
        order_id: Number(order.id),
        quantity,
        unit_price: unitPrice,
        line_total: calculateItemLineTotal(quantity, unitPrice),
        weight: form.weight === '' ? null : Number(form.weight),
    };
}

function AddOrderItemModal({ isOpen, onClose, order }) {
    const queryClient = useQueryClient();
    const [form, setForm] = useState(EMPTY_FORM);
    const [error, setError] = useState('');
    const createMutation = useMutation({
        mutationFn: () => createOrderItem(normalizePayload(form, order)),
        onSuccess: () => {
            setForm(EMPTY_FORM);
            setError('');
            queryClient.invalidateQueries({ queryKey: ['order-show', order.id] });
            onClose();
        },
        onError: (err) => setError(err.message || 'Failed to create order item.'),
    });

    if (!isOpen || !order) {
        return null;
    }

    const onFieldChange = (event) => {
        const { name, value } = event.target;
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
        setError('');
        createMutation.mutate();
    };
    const lineTotal = calculateItemLineTotal(form.quantity, form.unit_price);

    return (
        <div className="modal modal-open">
            <div className="modal-box max-w-3xl">
                <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
                    <div>
                        <h3 className="text-lg font-bold">Add Order Item</h3>
                        <p className="mt-1 text-sm text-base-content/70">{order.order_number || `Order #${order.id}`}</p>
                    </div>
                    <button type="button" className="btn btn-sm btn-circle btn-ghost" onClick={closeModal} disabled={createMutation.isPending}>
                        x
                    </button>
                </div>

                {error ? <div className="alert alert-error mb-4 py-2 text-sm">{error}</div> : null}

                <form className="grid gap-4 md:grid-cols-2" onSubmit={onSubmit} autoComplete="off">
                    <label className="form-control w-full">
                        <span className="label-text mb-2">Item Code</span>
                        <input type="text" name="item_code" className="input input-bordered w-full" value={form.item_code} onChange={onFieldChange} />
                    </label>
                    <label className="form-control w-full">
                        <span className="label-text mb-2">Item Name</span>
                        <input type="text" name="item_name" className="input input-bordered w-full" value={form.item_name} onChange={onFieldChange} />
                    </label>
                    <label className="form-control w-full">
                        <span className="label-text mb-2">Item Type</span>
                        <input type="text" name="item_type" className="input input-bordered w-full" value={form.item_type} onChange={onFieldChange} />
                    </label>
                    <label className="form-control w-full">
                        <span className="label-text mb-2">Color</span>
                        <input type="text" name="color" className="input input-bordered w-full" value={form.color} onChange={onFieldChange} />
                    </label>
                    <label className="form-control w-full">
                        <span className="label-text mb-2">Size</span>
                        <input type="text" name="size_type" className="input input-bordered w-full" value={form.size_type} onChange={onFieldChange} />
                    </label>
                    <label className="form-control w-full">
                        <span className="label-text mb-2">HS Code</span>
                        <input type="text" name="hh_code" className="input input-bordered w-full" value={form.hh_code} onChange={onFieldChange} />
                    </label>
                    <label className="form-control w-full">
                        <span className="label-text mb-2">Quantity</span>
                        <input type="number" min="0" step="any" name="quantity" className="input input-bordered w-full" value={form.quantity} onChange={onFieldChange} />
                    </label>
                    <label className="form-control w-full">
                        <span className="label-text mb-2">Unit</span>
                        <select name="unit" className="select select-bordered w-full" value={form.unit} onChange={onFieldChange}>
                            {UNIT_OPTIONS.map((option) => (
                                <option key={option.value || 'empty'} value={option.value}>
                                    {option.label}
                                </option>
                            ))}
                        </select>
                    </label>
                    <label className="form-control w-full">
                        <span className="label-text mb-2">Unit Price</span>
                        <input type="number" min="0" step="any" name="unit_price" className="input input-bordered w-full" value={form.unit_price} onChange={onFieldChange} />
                    </label>
                    <label className="form-control w-full">
                        <span className="label-text mb-2">Item Currency</span>
                        <select name="currency" className="select select-bordered w-full" value={form.currency} onChange={onFieldChange}>
                            <option value="">Use Order Currency</option>
                            {CURRENCY_OPTIONS.map((option) => (
                                <option key={option.value} value={option.value}>{option.label}</option>
                            ))}
                        </select>
                    </label>
                    <label className="form-control w-full">
                        <span className="label-text mb-2">Line Total</span>
                        <input type="number" min="0" step="any" name="line_total" className="input input-bordered w-full bg-base-200" value={lineTotal} readOnly />
                    </label>
                    <label className="form-control w-full">
                        <span className="label-text mb-2">Weight per Piece (gm)</span>
                        <input type="number" min="0" step="any" name="weight" className="input input-bordered w-full" value={form.weight} onChange={onFieldChange} />
                    </label>
                    <label className="form-control w-full md:col-span-2">
                        <span className="label-text mb-2">Description</span>
                        <textarea name="description" className="textarea textarea-bordered min-h-20 w-full" value={form.description} onChange={onFieldChange} />
                    </label>
                    <label className="form-control w-full md:col-span-2">
                        <span className="label-text mb-2">Remarks</span>
                        <textarea name="remarks" className="textarea textarea-bordered min-h-20 w-full" value={form.remarks} onChange={onFieldChange} />
                    </label>
                    <div className="modal-action md:col-span-2">
                        <button type="button" className="btn btn-ghost" onClick={closeModal} disabled={createMutation.isPending}>
                            Cancel
                        </button>
                        <button type="submit" className="btn btn-success" disabled={createMutation.isPending}>
                            {createMutation.isPending ? 'Saving...' : 'Create Order Item'}
                        </button>
                    </div>
                </form>
            </div>
            <button type="button" className="modal-backdrop" onClick={closeModal} aria-label="Close add order item modal" />
        </div>
    );
}

export default AddOrderItemModal;
