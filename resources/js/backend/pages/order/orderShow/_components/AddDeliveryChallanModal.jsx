import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { UNIT_OPTIONS } from '@/backend/shared/unitOptions';
import { createDeliveryChallan } from '../../../deliveryChallan/api/deliveryChallanApi';
import { generateChallanNumber } from '../../../deliveryChallan/CreateDeliveryChallanPage';
import VariantAllocationEditor, { computedVariantTotal } from '../../../deliveryChallan/VariantAllocationEditor';
import { fetchOrder } from '../../api/orderApi';

const EMPTY_FORM = {
    challan_number: '',
    challan_date: '',
    delivery_qty: '0',
    delivery_unit: '',
    delivery_person_name: '',
    package_info: '',
    gross_weight: '',
    net_weight: '',
    remarks: '',
    // Match the full delivery-challan form: new shipments count immediately
    // unless the user explicitly changes their status to Draft.
    status: 'delivered',
    variant_lines: [],
};

function normalizePayload(form, order, proformaInvoice) {
    const variantLines = form.variant_lines
        .filter((line) => Number(line.quantity || 0) > 0)
        .map((line) => ({
            order_item_style_id: Number(line.order_item_style_id),
            quantity: Number(line.quantity),
        }));

    return {
        ...form,
        customer_id: Number(order.customer_id || order.customer?.id),
        order_id: Number(order.id),
        proforma_invoice_id: proformaInvoice?.id ? Number(proformaInvoice.id) : null,
        delivery_qty: variantLines.length ? computedVariantTotal(variantLines) : Number(form.delivery_qty || 0),
        gross_weight: form.gross_weight === '' ? null : Number(form.gross_weight),
        net_weight: form.net_weight === '' ? null : Number(form.net_weight),
        variant_lines: variantLines,
    };
}

function AddDeliveryChallanModal({ isOpen, onClose, order, proformaInvoice, invalidateQueryKey }) {
    const queryClient = useQueryClient();
    const [form, setForm] = useState(EMPTY_FORM);
    const [error, setError] = useState('');
    const orderInventoryQuery = useQuery({
        queryKey: ['order-delivery-inventory', order?.id],
        queryFn: () => fetchOrder(order.id),
        enabled: Boolean(isOpen && order?.id),
        retry: false,
        refetchOnWindowFocus: false,
    });
    const variantInventory = orderInventoryQuery.data?.data?.variant_delivery_inventory || { variants: [], legacy_unallocated: [] };
    const hasVariants = variantInventory.variants.length > 0;
    const isInventoryLoading = Boolean(order?.id) && orderInventoryQuery.isFetching;
    const createMutation = useMutation({
        mutationFn: () => createDeliveryChallan(normalizePayload(form, order, proformaInvoice)),
        onSuccess: () => {
            setForm(EMPTY_FORM);
            setError('');
            queryClient.invalidateQueries({ queryKey: invalidateQueryKey || ['order-show', order.id] });
            queryClient.invalidateQueries({ queryKey: ['order-delivery-inventory', order.id] });
            onClose();
        },
        onError: (err) => setError(err.message || 'Failed to create delivery challan.'),
    });

    if (!isOpen || !order) {
        return null;
    }

    const onFieldChange = (event) => {
        const { name, value } = event.target;
        setForm((current) => ({ ...current, [name]: value }));
    };
    const onGenerateChallanNumber = () => {
        setForm((current) => ({ ...current, challan_number: generateChallanNumber() }));
    };

    const onSubmit = (event) => {
        event.preventDefault();
        setError('');

        if (!proformaInvoice?.id) {
            setError('Create a proforma invoice before making a delivery challan.');
            return;
        }

        createMutation.mutate();
    };

    const closeModal = () => {
        if (createMutation.isPending) {
            return;
        }

        setForm(EMPTY_FORM);
        setError('');
        onClose();
    };

    return (
        <div className="modal modal-open">
            <div className="modal-box max-w-6xl">
                <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
                    <div>
                        <h3 className="text-lg font-bold">Add Delivery Challan</h3>
                        <p className="mt-1 text-sm text-base-content/70">
                            {order.order_number || `Order #${order.id}`} · {order.customer?.name || 'Customer'}
                        </p>
                    </div>
                    <button type="button" className="btn btn-sm btn-circle btn-ghost" onClick={closeModal} disabled={createMutation.isPending}>
                        x
                    </button>
                </div>

                {error ? <div className="alert alert-error mb-4 py-2 text-sm">{error}</div> : null}
                <div className="mb-4 rounded-lg border border-base-300 bg-base-200 p-3 text-sm">
                    PI: <span className="font-semibold">{proformaInvoice?.pi_number || 'Not created'}</span>
                </div>

                <form className="grid gap-4 md:grid-cols-2" onSubmit={onSubmit} autoComplete="off">
                    <label className="form-control w-full">
                        <span className="label-text mb-2">Challan Number</span>
                        <div className="join w-full">
                            <input type="text" name="challan_number" className="input input-bordered join-item min-w-0 flex-1" value={form.challan_number} onChange={onFieldChange} />
                            <button type="button" className="btn btn-outline join-item" onClick={onGenerateChallanNumber}>
                                Auto Generate
                            </button>
                        </div>
                    </label>
                    <label className="form-control w-full">
                        <span className="label-text mb-2">Challan Date</span>
                        <input type="date" name="challan_date" className="input input-bordered w-full" value={form.challan_date} onChange={onFieldChange} />
                    </label>
                    {isInventoryLoading ? (
                        <div className="rounded-lg border border-base-300 bg-base-200 p-4 text-sm md:col-span-2">Loading variant inventory...</div>
                    ) : hasVariants ? (
                        <VariantAllocationEditor
                            inventory={variantInventory}
                            value={form.variant_lines}
                            onChange={(variantLines) => setForm((current) => ({ ...current, variant_lines: variantLines }))}
                        />
                    ) : (
                        <>
                            <label className="form-control w-full">
                                <span className="label-text mb-2">Delivery Qty</span>
                                <input type="number" min="0" step="any" name="delivery_qty" className="input input-bordered w-full" value={form.delivery_qty} onChange={onFieldChange} />
                            </label>
                            <label className="form-control w-full">
                                <span className="label-text mb-2">Delivery Unit</span>
                                <select name="delivery_unit" className="select select-bordered w-full" value={form.delivery_unit} onChange={onFieldChange}>
                                    {UNIT_OPTIONS.map((option) => (
                                        <option key={option.value || 'empty'} value={option.value}>
                                            {option.label}
                                        </option>
                                    ))}
                                </select>
                            </label>
                        </>
                    )}
                    <label className="form-control w-full">
                        <span className="label-text mb-2">Status</span>
                        <select name="status" className="select select-bordered w-full" value={form.status} onChange={onFieldChange}>
                            <option value="draft">Draft</option>
                            <option value="delivered">Delivered</option>
                            <option value="cancelled">Cancelled</option>
                        </select>
                    </label>
                    <label className="form-control w-full">
                        <span className="label-text mb-2">Delivery Person</span>
                        <input type="text" name="delivery_person_name" className="input input-bordered w-full" value={form.delivery_person_name} onChange={onFieldChange} />
                    </label>
                    <label className="form-control w-full">
                        <span className="label-text mb-2">Package Info</span>
                        <input type="text" name="package_info" className="input input-bordered w-full" value={form.package_info} onChange={onFieldChange} />
                    </label>
                    <label className="form-control w-full">
                        <span className="label-text mb-2">Gross Weight</span>
                        <input type="number" min="0" step="any" name="gross_weight" className="input input-bordered w-full" value={form.gross_weight} onChange={onFieldChange} />
                    </label>
                    <label className="form-control w-full">
                        <span className="label-text mb-2">Net Weight</span>
                        <input type="number" min="0" step="any" name="net_weight" className="input input-bordered w-full" value={form.net_weight} onChange={onFieldChange} />
                    </label>
                    <label className="form-control w-full md:col-span-2">
                        <span className="label-text mb-2">Remarks</span>
                        <textarea name="remarks" className="textarea textarea-bordered min-h-24 w-full" value={form.remarks} onChange={onFieldChange} />
                    </label>
                    <div className="modal-action md:col-span-2">
                        <button type="button" className="btn btn-ghost" onClick={closeModal} disabled={createMutation.isPending}>
                            Cancel
                        </button>
                        <button type="submit" className="btn btn-success" disabled={createMutation.isPending || isInventoryLoading || !proformaInvoice?.id}>
                            {createMutation.isPending ? 'Saving...' : 'Create Delivery Challan'}
                        </button>
                    </div>
                </form>
            </div>
            <button type="button" className="modal-backdrop" onClick={closeModal} aria-label="Close add delivery challan modal" />
        </div>
    );
}

export default AddDeliveryChallanModal;
