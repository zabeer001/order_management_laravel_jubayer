import React, { useEffect, useState } from 'react';
import { AlertTriangle, Edit3 } from 'lucide-react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { UNIT_OPTIONS } from '@/backend/shared/unitOptions';
import { updateDeliveryChallan } from '../../../deliveryChallan/api/deliveryChallanApi';
import { generateChallanNumber } from '../../../deliveryChallan/CreateDeliveryChallanPage';
import VariantAllocationEditor, { computedVariantTotal, variantLinesFromChallan } from '../../../deliveryChallan/VariantAllocationEditor';
import { formatDate, formatNumber, formatQuantityWithUnit, titleize } from '../_utils/orderShowFormatters';
import { fetchOrder } from '../../api/orderApi';

function buildForm(challan) {
    return {
        challan_number: challan?.challan_number || '',
        proforma_invoice_id: String(challan?.proforma_invoice_id || ''),
        challan_date: challan?.challan_date || '',
        delivery_qty: String(challan?.delivery_qty || 0),
        delivery_unit: challan?.delivery_unit || '',
        delivery_person_name: challan?.delivery_person_name || '',
        package_info: challan?.package_info || '',
        gross_weight: challan?.gross_weight ?? '',
        net_weight: challan?.net_weight ?? '',
        remarks: challan?.remarks || '',
        status: challan?.status || 'draft',
        variant_lines: variantLinesFromChallan(challan),
    };
}

function normalizePayload(form, challan, order) {
    const variantLines = form.variant_lines
        .filter((line) => Number(line.quantity || 0) > 0)
        .map((line) => ({
            order_item_style_id: Number(line.order_item_style_id),
            quantity: Number(line.quantity),
        }));

    return {
        ...form,
        customer_id: Number(challan.customer_id || challan.customer?.id || order?.customer_id || order?.customer?.id),
        order_id: Number(challan.order_id || challan.order?.id || order?.id),
        proforma_invoice_id: form.proforma_invoice_id ? Number(form.proforma_invoice_id) : null,
        delivery_qty: variantLines.length ? computedVariantTotal(variantLines) : Number(form.delivery_qty || 0),
        gross_weight: form.gross_weight === '' ? null : Number(form.gross_weight),
        net_weight: form.net_weight === '' ? null : Number(form.net_weight),
        variant_lines: variantLines,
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

function DeliveryChallanDetailsModal({ challan, order, onClose, invalidateQueryKey }) {
    const queryClient = useQueryClient();
    const [isEditing, setIsEditing] = useState(false);
    const [isConfirmingEdit, setIsConfirmingEdit] = useState(false);
    const [form, setForm] = useState(() => buildForm(challan));
    const [error, setError] = useState('');
    const orderId = Number(order?.id || challan?.order_id || challan?.order?.id);
    const orderInventoryQuery = useQuery({
        queryKey: ['order-delivery-inventory', orderId],
        queryFn: () => fetchOrder(orderId),
        enabled: Boolean(challan && orderId),
        retry: false,
        refetchOnWindowFocus: false,
    });
    const variantInventory = orderInventoryQuery.data?.data?.variant_delivery_inventory
        || challan?.variant_inventory
        || { variants: [], legacy_unallocated: [] };
    const hasVariants = variantInventory.variants.length > 0;
    const isInventoryLoading = Boolean(orderId) && orderInventoryQuery.isFetching && !challan?.variant_inventory;
    const updateMutation = useMutation({
        mutationFn: () => updateDeliveryChallan(challan.id, normalizePayload(form, challan, order)),
        onSuccess: () => {
            setError('');
            setIsEditing(false);
            queryClient.invalidateQueries({ queryKey: invalidateQueryKey || ['order-show', Number(order?.id || challan.order_id || challan.order?.id)] });
            queryClient.invalidateQueries({ queryKey: ['order-delivery-inventory', orderId] });
            onClose();
        },
        onError: (err) => setError(err.message || 'Failed to update delivery challan.'),
    });

    useEffect(() => {
        setForm(buildForm(challan));
        setIsEditing(false);
        setIsConfirmingEdit(false);
        setError('');
    }, [challan]);

    if (!challan) {
        return null;
    }

    const orderNumber = order?.order_number || challan.order?.order_number || `Order ${challan.order_id}`;

    const onFieldChange = (event) => {
        const { name, value } = event.target;
        setForm((current) => ({ ...current, [name]: value }));
    };

    const onGenerateChallanNumber = () => {
        setForm((current) => ({ ...current, challan_number: generateChallanNumber() }));
    };

    const onEditClick = () => {
        setIsConfirmingEdit(true);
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

    const closeModal = () => {
        if (updateMutation.isPending) {
            return;
        }

        setIsConfirmingEdit(false);
        onClose();
    };

    return (
        <>
            <div className="modal modal-open">
            <div className="modal-box max-w-6xl">
                <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
                    <div>
                        <h3 className="text-lg font-bold">Delivery Challan Details</h3>
                        <p className="mt-1 text-sm text-base-content/70">{challan.challan_number || `Challan #${challan.id}`}</p>
                    </div>
                    <div className="flex items-center gap-2">
                        {!isEditing ? (
                            <button type="button" className="btn btn-sm btn-outline" onClick={onEditClick}>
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
                            <span className="label-text mb-2">Challan Number</span>
                            <div className="join w-full">
                                <input type="text" name="challan_number" className="input input-bordered join-item min-w-0 flex-1" value={form.challan_number} onChange={onFieldChange} />
                                <button type="button" className="btn btn-outline join-item" onClick={onGenerateChallanNumber}>
                                    Auto Generate
                                </button>
                            </div>
                        </div>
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
                                currentChallanId={challan.id}
                                currentChallanDate={form.challan_date}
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
                            <button type="button" className="btn btn-ghost" onClick={() => setIsEditing(false)} disabled={updateMutation.isPending}>
                                Cancel
                            </button>
                            <button type="submit" className="btn btn-success" disabled={updateMutation.isPending || isInventoryLoading}>
                                {updateMutation.isPending ? 'Saving...' : 'Update Delivery Challan'}
                            </button>
                        </div>
                    </form>
                ) : (
                    <>
                        <div className="grid gap-3 md:grid-cols-2">
                            <DetailStat title="Challan Number" value={challan.challan_number} />
                            <DetailStat title="Status" value={titleize(challan.status)} />
                            <DetailStat title="Challan Date" value={formatDate(challan.challan_date)} />
                            <DetailStat title="Delivery Qty" value={formatQuantityWithUnit(challan.delivery_qty, challan.delivery_unit)} />
                            <DetailStat title="Gross Weight" value={challan.gross_weight ? formatNumber(challan.gross_weight) : '-'} />
                            <DetailStat title="Net Weight" value={challan.net_weight ? formatNumber(challan.net_weight) : '-'} />
                            <div className="rounded-lg border border-base-300 bg-base-200 p-3 md:col-span-2">
                                <p className="text-xs font-medium uppercase text-base-content/60">Delivery Person</p>
                                <p className="mt-1 whitespace-pre-wrap text-sm font-semibold">{challan.delivery_person_name || '-'}</p>
                            </div>
                            {hasVariants ? (
                                <VariantAllocationEditor
                                    inventory={variantInventory}
                                    value={variantLinesFromChallan(challan)}
                                    onChange={() => {}}
                                    currentChallanId={challan.id}
                                    currentChallanDate={challan.challan_date}
                                    readOnly
                                />
                            ) : null}
                            <div className="rounded-lg border border-base-300 bg-base-200 p-3 md:col-span-2">
                                <p className="text-xs font-medium uppercase text-base-content/60">Package Info</p>
                                <p className="mt-1 whitespace-pre-wrap text-sm font-semibold">{challan.package_info || '-'}</p>
                            </div>
                            <div className="rounded-lg border border-base-300 bg-base-200 p-3 md:col-span-2">
                                <p className="text-xs font-medium uppercase text-base-content/60">Remarks</p>
                                <p className="mt-1 whitespace-pre-wrap text-sm font-semibold">{challan.remarks || '-'}</p>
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
            <button type="button" className="modal-backdrop" onClick={closeModal} aria-label="Close delivery challan details modal" />
            </div>

            {isConfirmingEdit ? (
                <div className="modal modal-open">
                    <div className="modal-box max-w-md">
                        <div className="flex items-start gap-4">
                            <div className="rounded-full bg-warning/15 p-3 text-warning">
                                <AlertTriangle className="size-6" />
                            </div>
                            <div className="min-w-0">
                                <h3 className="text-lg font-bold">Edit delivery challan?</h3>
                                <p className="mt-2 text-sm leading-6 text-base-content/70">
                                    You are about to edit the delivery challan for <span className="font-semibold text-base-content">{orderNumber}</span>.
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
                    <button type="button" className="modal-backdrop" onClick={() => setIsConfirmingEdit(false)} aria-label="Cancel edit confirmation" />
                </div>
            ) : null}
        </>
    );
}

export default DeliveryChallanDetailsModal;
