import React, { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import Link from '@/shared/CachedLink';
import { Plus, Trash2 } from 'lucide-react';
import { UNIT_OPTIONS } from '@/backend/shared/unitOptions';
import { fetchOrders } from '../order/api/orderApi';
import {
    createRawMaterialPurchase,
    fetchRawMaterials,
    fetchSuppliers,
} from './api/rawMaterialApi';
import { PageHeader, numberOrNull } from './RawMaterialPageParts';

const EMPTY_ITEM = {
    raw_material_id: '',
    received_quantity: '0',
    description: '',
    unit: '',
    quantity: '1',
    remarks: '',
};
const EMPTY_PURCHASE_FORM = {
    supplier_id: '',
    order_id: '',
    purchase_number: '',
    source_type: 'local_purchase',
    payment_mode: 'cash',
    lc_type: '',
    purchase_date: '',
    currency: 'BDT',
    exchange_rate: '1',
    tax_amount: '0',
    shipping_cost: '0',
    customs_cost: '0',
    other_cost: '0',
    status: 'draft',
    remarks: '',
    lc_number: '',
    lc_bank_name: '',
    lc_opening_date: '',
    lc_value: '',
    lc_currency: 'BDT',
    lc_margin_amount: '0',
    lc_charges: '0',
    shipment_date: '',
    expected_arrival_date: '',
    import_document_number: '',
    expiry_date: '',
    last_shipment_date: '',
    items: [{ ...EMPTY_ITEM }],
};

function normalizePurchasePayload(form) {
    const paymentMode = form.payment_mode;

    return {
        supplier_id: Number(form.supplier_id),
        order_id: numberOrNull(form.order_id),
        purchase_number: form.purchase_number,
        source_type: form.source_type,
        payment_mode: paymentMode,
        lc_type: paymentMode === 'lc' ? 'own_lc' : null,
        purchase_date: form.purchase_date || null,
        currency: form.currency || 'BDT',
        exchange_rate: numberOrNull(form.exchange_rate),
        tax_amount: Number(form.tax_amount || 0),
        shipping_cost: Number(form.shipping_cost || 0),
        customs_cost: Number(form.customs_cost || 0),
        other_cost: Number(form.other_cost || 0),
        status: form.status,
        remarks: form.remarks || null,
        lc_number: paymentMode === 'lc' ? form.lc_number : null,
        lc_bank_name: paymentMode === 'lc' ? form.lc_bank_name : null,
        lc_opening_date: paymentMode === 'lc' ? form.lc_opening_date || null : null,
        lc_value: paymentMode === 'lc' ? numberOrNull(form.lc_value) : null,
        lc_currency: paymentMode === 'lc' ? form.lc_currency || form.currency : null,
        lc_margin_amount: paymentMode === 'lc' ? Number(form.lc_margin_amount || 0) : null,
        lc_charges: paymentMode === 'lc' ? Number(form.lc_charges || 0) : 0,
        shipment_date: form.shipment_date || null,
        expected_arrival_date: form.expected_arrival_date || null,
        import_document_number: form.import_document_number || null,
        expiry_date: paymentMode === 'lc' ? form.expiry_date || null : null,
        last_shipment_date: paymentMode === 'lc' ? form.last_shipment_date || null : null,
        items: form.items.map((item) => ({
            raw_material_id: Number(item.raw_material_id),
            received_quantity: Number(item.received_quantity || 0),
            description: item.description || null,
            unit: item.unit || null,
            quantity: Number(item.quantity || 0),
            remarks: item.remarks || null,
        })),
    };
}

function RawMaterialPurchaseForm({ form, setForm, onSubmit, isSaving, submitLabel, autoComplete }) {
    const suppliersQuery = useQuery({
        queryKey: ['suppliers', 'purchase-select'],
        queryFn: () => fetchSuppliers({ per_page: 100 }),
        retry: false,
        refetchOnWindowFocus: false,
    });
    const materialsQuery = useQuery({
        queryKey: ['raw-materials', 'purchase-select'],
        queryFn: () => fetchRawMaterials({ per_page: 100 }),
        retry: false,
        refetchOnWindowFocus: false,
    });
    const ordersQuery = useQuery({
        queryKey: ['orders', 'purchase-select'],
        queryFn: () => fetchOrders({ perPage: 100 }),
        retry: false,
        refetchOnWindowFocus: false,
    });

    const suppliers = suppliersQuery.data?.data?.data || [];
    const materials = materialsQuery.data?.data?.data || [];
    const orders = ordersQuery.data?.data?.data || [];

    const onFieldChange = (event) => {
        const { name, value } = event.target;
        setForm((current) => ({ ...current, [name]: value }));
    };

    const updateItem = (index, field, value) => {
        setForm((current) => ({
            ...current,
            items: current.items.map((item, itemIndex) => (itemIndex === index ? { ...item, [field]: value } : item)),
        }));
    };

    const addItem = () => setForm((current) => ({ ...current, items: [...current.items, { ...EMPTY_ITEM }] }));
    const removeItem = (index) => setForm((current) => ({
        ...current,
        items: current.items.length === 1 ? current.items : current.items.filter((_, itemIndex) => itemIndex !== index),
    }));

    return (
        <form className="grid gap-4 md:grid-cols-2" onSubmit={onSubmit} autoComplete={autoComplete}>
            <label className="form-control w-full">
                <span className="label-text mb-2">Purchase Number</span>
                <input type="text" name="purchase_number" className="input input-bordered w-full" value={form.purchase_number} onChange={onFieldChange} />
            </label>
            <label className="form-control w-full">
                <span className="label-text mb-2">Purchase Date</span>
                <input type="date" name="purchase_date" className="input input-bordered w-full" value={form.purchase_date || ''} onChange={onFieldChange} />
            </label>
            <label className="form-control w-full">
                <span className="label-text mb-2">Supplier</span>
                <select name="supplier_id" className="select select-bordered w-full" value={form.supplier_id} onChange={onFieldChange} required>
                    <option value="">Select supplier</option>
                    {suppliers.map((supplier) => <option key={supplier.id} value={supplier.id}>{supplier.company_name}</option>)}
                </select>
            </label>
            <label className="form-control w-full">
                <span className="label-text mb-2">Order</span>
                <select name="order_id" className="select select-bordered w-full" value={form.order_id || ''} onChange={onFieldChange}>
                    <option value="">No order link</option>
                    {orders.map((order) => <option key={order.id} value={order.id}>{order.order_number || `Order #${order.id}`}</option>)}
                </select>
            </label>
            <label className="form-control w-full">
                <span className="label-text mb-2">Source Type</span>
                <select name="source_type" className="select select-bordered w-full" value={form.source_type} onChange={onFieldChange}>
                    <option value="local_purchase">Local Purchase</option>
                    <option value="import">Import</option>
                </select>
            </label>
            <label className="form-control w-full">
                <span className="label-text mb-2">Payment Mode</span>
                <select name="payment_mode" className="select select-bordered w-full" value={form.payment_mode} onChange={onFieldChange}>
                    <option value="cash">Cash</option>
                    <option value="lc">LC</option>
                </select>
            </label>
            <label className="form-control w-full">
                <span className="label-text mb-2">Currency</span>
                <select name="currency" className="select select-bordered w-full" value={form.currency} onChange={onFieldChange}>
                    <option value="BDT">BDT</option>
                    <option value="USD">USD</option>
                </select>
            </label>
            <label className="form-control w-full">
                <span className="label-text mb-2">Exchange Rate</span>
                <input type="number" min="0" step="any" name="exchange_rate" className="input input-bordered w-full" value={form.exchange_rate || ''} onChange={onFieldChange} />
            </label>
            <label className="form-control w-full">
                <span className="label-text mb-2">Status</span>
                <input type="text" name="status" className="input input-bordered w-full" value={form.status} onChange={onFieldChange} />
            </label>
            <div className="grid gap-4 md:col-span-2 md:grid-cols-4">
                {['tax_amount', 'shipping_cost', 'customs_cost', 'other_cost'].map((field) => (
                    <label key={field} className="form-control w-full">
                        <span className="label-text mb-2">{field.replaceAll('_', ' ')}</span>
                        <input type="number" min="0" step="any" name={field} className="input input-bordered w-full" value={form[field]} onChange={onFieldChange} />
                    </label>
                ))}
            </div>
            {form.payment_mode === 'lc' ? (
                <div className="grid gap-4 rounded-lg border border-base-300 p-4 md:col-span-2 md:grid-cols-3">
                    {['lc_number', 'lc_bank_name', 'lc_value'].map((field) => (
                        <label key={field} className="form-control w-full">
                            <span className="label-text mb-2">{field.replaceAll('_', ' ')}</span>
                            <input type={field === 'lc_value' ? 'number' : 'text'} min="0" step="any" name={field} className="input input-bordered w-full" value={form[field] || ''} onChange={onFieldChange} />
                        </label>
                    ))}
                    {['lc_opening_date', 'expiry_date', 'last_shipment_date'].map((field) => (
                        <label key={field} className="form-control w-full">
                            <span className="label-text mb-2">{field.replaceAll('_', ' ')}</span>
                            <input type="date" name={field} className="input input-bordered w-full" value={form[field] || ''} onChange={onFieldChange} />
                        </label>
                    ))}
                    <label className="form-control w-full">
                        <span className="label-text mb-2">LC Currency</span>
                        <select name="lc_currency" className="select select-bordered w-full" value={form.lc_currency || 'BDT'} onChange={onFieldChange}>
                            <option value="BDT">BDT</option>
                            <option value="USD">USD</option>
                        </select>
                    </label>
                    <label className="form-control w-full">
                        <span className="label-text mb-2">LC Margin</span>
                        <input type="number" min="0" step="any" name="lc_margin_amount" className="input input-bordered w-full" value={form.lc_margin_amount || ''} onChange={onFieldChange} />
                    </label>
                    <label className="form-control w-full">
                        <span className="label-text mb-2">LC Charges</span>
                        <input type="number" min="0" step="any" name="lc_charges" className="input input-bordered w-full" value={form.lc_charges || ''} onChange={onFieldChange} />
                    </label>
                </div>
            ) : null}
            <div className="grid gap-4 md:col-span-2 md:grid-cols-3">
                <label className="form-control w-full">
                    <span className="label-text mb-2">Shipment Date</span>
                    <input type="date" name="shipment_date" className="input input-bordered w-full" value={form.shipment_date || ''} onChange={onFieldChange} />
                </label>
                <label className="form-control w-full">
                    <span className="label-text mb-2">Expected Arrival</span>
                    <input type="date" name="expected_arrival_date" className="input input-bordered w-full" value={form.expected_arrival_date || ''} onChange={onFieldChange} />
                </label>
                <label className="form-control w-full">
                    <span className="label-text mb-2">Import Document</span>
                    <input type="text" name="import_document_number" className="input input-bordered w-full" value={form.import_document_number || ''} onChange={onFieldChange} />
                </label>
            </div>
            <div className="md:col-span-2">
                <div className="mb-3 flex items-center justify-between">
                    <h2 className="text-lg font-bold">Items</h2>
                    <button type="button" className="btn btn-sm btn-outline" onClick={addItem}><Plus className="size-4" /> Add Item</button>
                </div>
                <div className="space-y-3">
                    {form.items.map((item, index) => (
                        <div key={index} className="grid gap-3 rounded-lg border border-base-300 p-3 md:grid-cols-5">
                            <label className="form-control md:col-span-2">
                                <span className="label-text mb-1">Raw Material</span>
                                <select className="select select-bordered w-full" value={item.raw_material_id} onChange={(event) => updateItem(index, 'raw_material_id', event.target.value)} required>
                                    <option value="">Select material</option>
                                    {materials.map((material) => <option key={material.id} value={material.id}>{material.name}</option>)}
                                </select>
                            </label>
                            <label className="form-control">
                                <span className="label-text mb-1">Received Quantity</span>
                                <input type="number" min="0" step="any" className="input input-bordered w-full" value={item.received_quantity} onChange={(event) => updateItem(index, 'received_quantity', event.target.value)} />
                            </label>
                            <label className="form-control">
                                <span className="label-text mb-1">Unit</span>
                                <select className="select select-bordered w-full" value={item.unit} onChange={(event) => updateItem(index, 'unit', event.target.value)}>
                                    {UNIT_OPTIONS.map((option) => (
                                        <option key={option.value || 'empty'} value={option.value}>
                                            {option.label}
                                        </option>
                                    ))}
                                </select>
                            </label>
                            <label className="form-control">
                                <span className="label-text mb-1">Quantity</span>
                                <input type="number" min="0" step="any" className="input input-bordered w-full" value={item.quantity} onChange={(event) => updateItem(index, 'quantity', event.target.value)} />
                            </label>
                            <label className="form-control md:col-span-3">
                                <span className="label-text mb-1">Description</span>
                                <input type="text" className="input input-bordered w-full" value={item.description} onChange={(event) => updateItem(index, 'description', event.target.value)} />
                            </label>
                            <label className="form-control md:col-span-2">
                                <span className="label-text mb-1">Remarks</span>
                                <input type="text" className="input input-bordered w-full" value={item.remarks} onChange={(event) => updateItem(index, 'remarks', event.target.value)} />
                            </label>
                            <div className="flex items-end">
                                <button type="button" className="btn btn-error btn-outline w-full" onClick={() => removeItem(index)} disabled={form.items.length === 1}>
                                    <Trash2 className="size-4" />
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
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

function CreateRawMaterialPurchasePage() {
    const [form, setForm] = useState(EMPTY_PURCHASE_FORM);
    const [error, setError] = useState('');
    const mutation = useMutation({
        mutationFn: () => createRawMaterialPurchase(normalizePurchasePayload(form)),
        onSuccess: () => {
            window.location.href = '/dashboard/raw-material-purchases?created=1';
        },
        onError: (err) => setError(err.message || 'Failed to create raw material purchase.'),
    });

    const onSubmit = (event) => {
        event.preventDefault();
        setError('');
        mutation.mutate();
    };

    return (
        <div className="mx-auto max-w-7xl space-y-6">
            <PageHeader title="Add Raw Material Purchase" subtitle="Record purchased or imported materials and received stock." actions={<Link href="/dashboard/raw-material-purchases" className="btn btn-outline">Back</Link>} />
            <section className="card bg-base-100 shadow-xl">
                <div className="card-body">
                    {error ? <div className="alert alert-error mb-4 py-2 text-sm">{error}</div> : null}
                    <RawMaterialPurchaseForm form={form} setForm={setForm} onSubmit={onSubmit} isSaving={mutation.isPending} submitLabel="Create Purchase" autoComplete="off" />
                </div>
            </section>
        </div>
    );
}

export default CreateRawMaterialPurchasePage;
export { EMPTY_PURCHASE_FORM, RawMaterialPurchaseForm, normalizePurchasePayload };
