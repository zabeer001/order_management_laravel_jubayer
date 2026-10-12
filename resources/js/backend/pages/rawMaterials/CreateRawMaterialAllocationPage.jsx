import React, { useMemo, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import Link from '@/shared/CachedLink';
import { formatQuantity } from '@/shared/numberFormat';
import { fetchOrder, fetchOrders } from '../order/api/orderApi';
import {
    createRawMaterialAllocation,
    fetchRawMaterialPurchases,
    fetchRawMaterials,
} from './api/rawMaterialApi';
import { PageHeader, numberOrNull } from './RawMaterialPageParts';

const EMPTY_ALLOCATION_FORM = {
    raw_material_purchase_item_id: '',
    raw_material_id: '',
    order_id: '',
    order_item_id: '',
    allocated_quantity: '',
    consumed_quantity: '0',
    returned_quantity: '0',
    estimated_cost: '0',
    actual_cost: '0',
    status: 'reserved',
    remarks: '',
};

function normalizeAllocationPayload(form, editing = false) {
    const payload = {
        raw_material_purchase_item_id: numberOrNull(form.raw_material_purchase_item_id),
        raw_material_id: form.raw_material_purchase_item_id ? undefined : numberOrNull(form.raw_material_id),
        order_id: numberOrNull(form.order_id),
        order_item_id: numberOrNull(form.order_item_id),
        allocated_quantity: numberOrNull(form.allocated_quantity),
        consumed_quantity: Number(form.consumed_quantity || 0),
        returned_quantity: Number(form.returned_quantity || 0),
        estimated_cost: Number(form.estimated_cost || 0),
        actual_cost: Number(form.actual_cost || 0),
        status: form.status,
        remarks: form.remarks || null,
    };

    if (editing) {
        delete payload.raw_material_purchase_item_id;
        delete payload.raw_material_id;
        delete payload.order_id;
        delete payload.order_item_id;
    }

    return payload;
}

function RawMaterialAllocationForm({ form, setForm, onSubmit, isSaving, submitLabel, editing = false }) {
    const materialsQuery = useQuery({
        queryKey: ['raw-materials', 'allocation-select'],
        queryFn: () => fetchRawMaterials({ per_page: 100 }),
        enabled: !editing,
        retry: false,
        refetchOnWindowFocus: false,
    });
    const purchasesQuery = useQuery({
        queryKey: ['raw-material-purchases', 'allocation-select'],
        queryFn: () => fetchRawMaterialPurchases({ per_page: 100 }),
        enabled: !editing,
        retry: false,
        refetchOnWindowFocus: false,
    });
    const ordersQuery = useQuery({
        queryKey: ['orders', 'allocation-select'],
        queryFn: () => fetchOrders({ perPage: 100 }),
        enabled: !editing,
        retry: false,
        refetchOnWindowFocus: false,
    });
    const selectedOrderQuery = useQuery({
        queryKey: ['order', form.order_id, 'allocation-select'],
        queryFn: () => fetchOrder(form.order_id),
        enabled: Boolean(form.order_id) && !editing,
        retry: false,
        refetchOnWindowFocus: false,
    });

    const materials = materialsQuery.data?.data?.data || [];
    const orders = ordersQuery.data?.data?.data || [];
    const orderItems = selectedOrderQuery.data?.data?.sections?.items || selectedOrderQuery.data?.data?.items || [];
    const purchaseItems = useMemo(() => (purchasesQuery.data?.data?.data || []).flatMap((purchase) => (
        (purchase.items || []).map((item) => ({
            ...item,
            label: `${purchase.purchase_number} / ${item.raw_material?.name || 'Material'} / received ${formatQuantity(item.received_quantity)}`,
        }))
    )), [purchasesQuery.data]);

    const onFieldChange = (event) => {
        const { name, value } = event.target;
        setForm((current) => ({ ...current, [name]: value }));
    };

    return (
        <form className="grid gap-4 md:grid-cols-2" onSubmit={onSubmit} autoComplete={editing ? undefined : 'off'}>
            {!editing ? (
                <>
                    <label className="form-control w-full md:col-span-2">
                        <span className="label-text mb-2">Purchase Stock</span>
                        <select name="raw_material_purchase_item_id" className="select select-bordered w-full" value={form.raw_material_purchase_item_id} onChange={onFieldChange}>
                            <option value="">Use material without purchase source</option>
                            {purchaseItems.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
                        </select>
                    </label>
                    {!form.raw_material_purchase_item_id ? (
                        <label className="form-control w-full">
                            <span className="label-text mb-2">Material</span>
                            <select name="raw_material_id" className="select select-bordered w-full" value={form.raw_material_id} onChange={onFieldChange} required>
                                <option value="">Select material</option>
                                {materials.map((material) => <option key={material.id} value={material.id}>{material.name}</option>)}
                            </select>
                        </label>
                    ) : null}
                    <label className="form-control w-full">
                        <span className="label-text mb-2">Order</span>
                        <select name="order_id" className="select select-bordered w-full" value={form.order_id} onChange={onFieldChange} required>
                            <option value="">Select order</option>
                            {orders.map((order) => <option key={order.id} value={order.id}>{order.order_number || `Order #${order.id}`}</option>)}
                        </select>
                    </label>
                    <label className="form-control w-full">
                        <span className="label-text mb-2">Order Item</span>
                        <select name="order_item_id" className="select select-bordered w-full" value={form.order_item_id || ''} onChange={onFieldChange}>
                            <option value="">Whole order</option>
                            {orderItems.map((item) => <option key={item.id} value={item.id}>{item.item_name || item.title || `Item #${item.id}`}</option>)}
                        </select>
                    </label>
                    <label className="form-control w-full">
                        <span className="label-text mb-2">Allocated Quantity</span>
                        <input type="number" min="0.0000000001" step="any" name="allocated_quantity" className="input input-bordered w-full" value={form.allocated_quantity} onChange={onFieldChange} required />
                    </label>
                </>
            ) : (
                <label className="form-control w-full">
                    <span className="label-text mb-2">Allocated Quantity</span>
                    <input type="number" className="input input-bordered w-full" value={form.allocated_quantity} disabled />
                </label>
            )}
            <label className="form-control w-full">
                <span className="label-text mb-2">Consumed Quantity</span>
                <input type="number" min="0" step="any" name="consumed_quantity" className="input input-bordered w-full" value={form.consumed_quantity} onChange={onFieldChange} />
            </label>
            <label className="form-control w-full">
                <span className="label-text mb-2">Returned Quantity</span>
                <input type="number" min="0" step="any" name="returned_quantity" className="input input-bordered w-full" value={form.returned_quantity} onChange={onFieldChange} />
            </label>
            <label className="form-control w-full">
                <span className="label-text mb-2">Status</span>
                <select name="status" className="select select-bordered w-full" value={form.status} onChange={onFieldChange} required>
                    <option value="reserved">Reserved</option>
                    <option value="partially_consumed">Partially Consumed</option>
                    <option value="consumed">Consumed</option>
                    <option value="returned">Returned</option>
                    <option value="cancelled">Cancelled</option>
                </select>
            </label>
            {!form.raw_material_purchase_item_id ? (
                <>
                    <label className="form-control w-full">
                        <span className="label-text mb-2">Estimated Cost</span>
                        <input type="number" min="0" step="any" name="estimated_cost" className="input input-bordered w-full" value={form.estimated_cost} onChange={onFieldChange} />
                    </label>
                    <label className="form-control w-full">
                        <span className="label-text mb-2">Actual Cost</span>
                        <input type="number" min="0" step="any" name="actual_cost" className="input input-bordered w-full" value={form.actual_cost} onChange={onFieldChange} />
                    </label>
                </>
            ) : null}
            <label className="form-control w-full md:col-span-2">
                <span className="label-text mb-2">Remarks</span>
                <textarea name="remarks" className="textarea textarea-bordered min-h-24 w-full" value={form.remarks || ''} onChange={onFieldChange} />
            </label>
            <div className="md:col-span-2">
                <button type="submit" className="btn btn-success" disabled={isSaving}>{isSaving ? 'Saving...' : submitLabel}</button>
            </div>
        </form>
    );
}

function CreateRawMaterialAllocationPage() {
    const [form, setForm] = useState(EMPTY_ALLOCATION_FORM);
    const [error, setError] = useState('');
    const mutation = useMutation({
        mutationFn: () => createRawMaterialAllocation(normalizeAllocationPayload(form)),
        onSuccess: () => {
            window.location.href = '/dashboard/raw-material-allocations?created=1';
        },
        onError: (err) => setError(err.message || 'Failed to create raw material allocation.'),
    });

    const onSubmit = (event) => {
        event.preventDefault();
        setError('');
        mutation.mutate();
    };

    return (
        <div className="mx-auto max-w-7xl space-y-6">
            <PageHeader title="Add Raw Material Allocation" subtitle="Reserve material stock for an order or order item." actions={<Link href="/dashboard/raw-material-allocations" className="btn btn-outline">Back</Link>} />
            <section className="card bg-base-100 shadow-xl">
                <div className="card-body">
                    {error ? <div className="alert alert-error mb-4 py-2 text-sm">{error}</div> : null}
                    <RawMaterialAllocationForm form={form} setForm={setForm} onSubmit={onSubmit} isSaving={mutation.isPending} submitLabel="Create Allocation" />
                </div>
            </section>
        </div>
    );
}

export default CreateRawMaterialAllocationPage;
export { EMPTY_ALLOCATION_FORM, RawMaterialAllocationForm, normalizeAllocationPayload };
