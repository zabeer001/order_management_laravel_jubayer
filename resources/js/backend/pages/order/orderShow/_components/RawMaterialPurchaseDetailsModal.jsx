import React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, Edit3, Plus, Trash2 } from 'lucide-react';
import {
    createSupplier,
    fetchRawMaterialPurchase,
    fetchRawMaterials,
    fetchSuppliers,
    updateRawMaterialPurchase,
    updateSupplier,
} from '../../../rawMaterials/api/rawMaterialApi';
import { UNIT_OPTIONS } from '@/backend/shared/unitOptions';
import { formatMoney, formatNumber } from '../_utils/orderShowFormatters';
import { findSupplierByMobile } from './rawMaterialQuickActionUtils';

const EMPTY_EDIT_ITEM = {
    raw_material_id: '',
    received_quantity: '0',
    description: '',
    unit: '',
    quantity: '1',
    remarks: '',
};

const EMPTY_LIST = [];

function editFormFromPurchase(purchase) {
    const supplier = purchase.supplier || {};

    return {
        supplier_id: String(purchase.supplier_id || purchase.supplier?.id || ''),
        supplier_mobile: supplier.mobile || '',
        supplier_company_name: supplier.company_name || '',
        supplier_contact_person: supplier.contact_person || '',
        supplier_type: supplier.supplier_type || 'local',
        supplier_email: supplier.email || '',
        supplier_country: supplier.country || '',
        supplier_address: supplier.address || '',
        supplier_notes: supplier.notes || '',
        order_id: purchase.order_id || purchase.order?.id || null,
        purchase_number: purchase.purchase_number || '',
        source_type: purchase.source_type || 'local_purchase',
        payment_mode: purchase.payment_mode || 'cash',
        purchase_date: purchase.purchase_date || '',
        currency: purchase.currency || 'BDT',
        exchange_rate: String(purchase.exchange_rate ?? 1),
        tax_amount: String(purchase.tax_amount ?? 0),
        shipping_cost: String(purchase.shipping_cost ?? 0),
        customs_cost: String(purchase.customs_cost ?? 0),
        other_cost: String(purchase.other_cost ?? 0),
        status: purchase.status || 'draft',
        remarks: purchase.remarks || '',
        lc_number: purchase.lc_number || '',
        lc_bank_name: purchase.lc_bank_name || '',
        lc_value: purchase.lc_value ?? '',
        lc_currency: purchase.lc_currency || purchase.currency || 'BDT',
        lc_charges: String(purchase.lc_charges ?? 0),
        items: Array.isArray(purchase.items) && purchase.items.length
            ? purchase.items.map((item) => ({
                raw_material_id: String(item.raw_material_id || ''),
                received_quantity: String(item.received_quantity ?? 0),
                description: item.description || '',
                unit: item.unit || '',
                quantity: String(item.quantity ?? ''),
                remarks: item.remarks || '',
            }))
            : [{ ...EMPTY_EDIT_ITEM }],
    };
}

function supplierPayloadFromForm(form) {
    return {
        company_name: form.supplier_company_name,
        contact_person: form.supplier_contact_person || null,
        mobile: String(form.supplier_mobile || '').trim() || null,
        email: form.supplier_email || null,
        country: form.supplier_country || null,
        supplier_type: form.supplier_type || 'local',
        address: form.supplier_address || null,
        notes: form.supplier_notes || null,
        is_active: true,
    };
}

async function resolveSupplierForEdit(form, selectedSupplier = null) {
    const mobile = String(form.supplier_mobile || '').trim();
    const supplierPayload = supplierPayloadFromForm(form);
    let supplier = selectedSupplier || (mobile ? await findSupplierByMobile(fetchSuppliers, mobile) : null);

    if (supplier) {
        const response = await updateSupplier(supplier.id, supplierPayload);
        return response?.data || supplier;
    }

    if (mobile || !form.supplier_id) {
        const response = await createSupplier(supplierPayload);
        return response?.data;
    }

    const response = await updateSupplier(form.supplier_id, supplierPayload);
    return response?.data || { id: form.supplier_id };
}

function normalizeEditPayload(form, supplierId) {
    const isLc = form.payment_mode === 'lc';

    return {
        supplier_id: Number(supplierId || form.supplier_id),
        order_id: form.order_id ? Number(form.order_id) : null,
        purchase_number: form.purchase_number,
        source_type: form.source_type,
        payment_mode: form.payment_mode,
        lc_type: isLc ? 'own_lc' : null,
        purchase_date: form.purchase_date || null,
        currency: form.currency || 'BDT',
        exchange_rate: Number(form.exchange_rate || 1),
        tax_amount: Number(form.tax_amount || 0),
        shipping_cost: Number(form.shipping_cost || 0),
        customs_cost: Number(form.customs_cost || 0),
        other_cost: Number(form.other_cost || 0),
        status: form.status || 'draft',
        remarks: form.remarks || null,
        lc_number: isLc ? form.lc_number : null,
        lc_bank_name: isLc ? form.lc_bank_name : null,
        lc_value: isLc ? Number(form.lc_value || 0) : null,
        lc_currency: isLc ? form.lc_currency || form.currency : null,
        lc_charges: isLc ? Number(form.lc_charges || 0) : 0,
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

function DetailStat({ title, value }) {
    return (
        <div className="rounded-lg border border-base-300 bg-base-200 p-3">
            <p className="text-xs font-medium uppercase text-base-content/60">{title}</p>
            <p className="mt-1 break-words text-sm font-semibold">{value || '-'}</p>
        </div>
    );
}

function RawMaterialPurchaseDetailsModal({ purchaseId, onClose }) {
    const queryClient = useQueryClient();
    const [isEditing, setIsEditing] = React.useState(false);
    const [isConfirmingEdit, setIsConfirmingEdit] = React.useState(false);
    const [form, setForm] = React.useState(null);
    const [editError, setEditError] = React.useState('');
    const [supplierSearch, setSupplierSearch] = React.useState('');
    const [selectedSupplier, setSelectedSupplier] = React.useState(null);
    const purchaseQuery = useQuery({
        queryKey: ['raw-material-purchase', purchaseId],
        queryFn: () => fetchRawMaterialPurchase(purchaseId),
        enabled: Boolean(purchaseId),
        retry: false,
        refetchOnWindowFocus: false,
    });
    const materialsQuery = useQuery({
        queryKey: ['raw-materials', 'purchase-edit-modal-options'],
        queryFn: () => fetchRawMaterials({ per_page: 100 }),
        enabled: Boolean(purchaseId) && isEditing,
        retry: false,
    });
    const supplierMobile = String(form?.supplier_mobile || '').trim();
    const suppliersQuery = useQuery({
        queryKey: ['suppliers', 'purchase-edit-mobile-search', supplierSearch],
        queryFn: () => fetchSuppliers({ search: supplierSearch, per_page: 10 }),
        enabled: Boolean(purchaseId) && isEditing && supplierSearch.length > 0 && !selectedSupplier,
        retry: false,
        refetchOnWindowFocus: false,
    });
    const purchase = purchaseQuery.data?.data || null;
    const materials = materialsQuery.data?.data?.data || EMPTY_LIST;
    const matchedSuppliers = suppliersQuery.data?.data?.data || EMPTY_LIST;
    const isLoading = purchaseQuery.isLoading || purchaseQuery.isFetching;
    const error = purchaseQuery.error?.message || '';
    const updateMutation = useMutation({
        mutationFn: async () => {
            const supplier = await resolveSupplierForEdit(form, selectedSupplier);
            return updateRawMaterialPurchase(purchaseId, normalizeEditPayload(form, supplier?.id));
        },
        onSuccess: () => {
            setEditError('');
            setIsEditing(false);
            queryClient.invalidateQueries({ queryKey: ['raw-material-purchase', purchaseId] });
            queryClient.invalidateQueries({ queryKey: ['raw-material-purchases'] });
            queryClient.invalidateQueries({ queryKey: ['order-show'] });
            queryClient.invalidateQueries({ queryKey: ['suppliers'] });
        },
        onError: (err) => setEditError(err.message || 'Failed to update purchase.'),
    });

    React.useEffect(() => {
        if (!purchase) return;
        setForm(editFormFromPurchase(purchase));
        setIsEditing(false);
        setIsConfirmingEdit(false);
        setEditError('');
        setSelectedSupplier(null);
        setSupplierSearch('');
    }, [purchaseId, purchase]);

    React.useEffect(() => {
        if (!isEditing) return undefined;

        const timeoutId = window.setTimeout(() => {
            setSupplierSearch(supplierMobile);
        }, 300);

        return () => window.clearTimeout(timeoutId);
    }, [isEditing, supplierMobile]);

    React.useEffect(() => {
        if (!supplierMobile || selectedSupplier) return;

        const exactSupplier = matchedSuppliers.find((supplier) => String(supplier.mobile || '').trim() === supplierMobile);
        if (!exactSupplier) return;

        setSelectedSupplier(exactSupplier);
        setSupplierSearch('');
        setForm((current) => ({
            ...current,
            supplier_id: String(exactSupplier.id || ''),
            supplier_mobile: exactSupplier.mobile || '',
            supplier_company_name: exactSupplier.company_name || '',
            supplier_contact_person: exactSupplier.contact_person || '',
            supplier_type: exactSupplier.supplier_type || 'local',
            supplier_email: exactSupplier.email || '',
            supplier_country: exactSupplier.country || '',
            supplier_address: exactSupplier.address || '',
            supplier_notes: exactSupplier.notes || '',
        }));
    }, [matchedSuppliers, selectedSupplier, supplierMobile]);

    if (!purchaseId) return null;

    const closeModal = () => {
        if (updateMutation.isPending) return;
        setIsEditing(false);
        setIsConfirmingEdit(false);
        setEditError('');
        setSelectedSupplier(null);
        setSupplierSearch('');
        onClose();
    };
    const startEditing = () => {
        setIsConfirmingEdit(true);
    };
    const confirmEdit = () => {
        if (purchase) setForm(editFormFromPurchase(purchase));
        setIsConfirmingEdit(false);
        setEditError('');
        setSelectedSupplier(null);
        setSupplierSearch('');
        setIsEditing(true);
    };
    const onFieldChange = (event) => {
        const { name, value } = event.target;
        setForm((current) => ({ ...current, [name]: value }));

        if (name === 'supplier_mobile') {
            setSelectedSupplier((current) => (
                current && String(value || '').trim() !== String(current.mobile || '').trim() ? null : current
            ));
        }
    };
    const updateItem = (index, field, value) => {
        setForm((current) => ({
            ...current,
            items: current.items.map((item, itemIndex) => (itemIndex === index ? { ...item, [field]: value } : item)),
        }));
    };
    const addItem = () => setForm((current) => ({ ...current, items: [...current.items, { ...EMPTY_EDIT_ITEM }] }));
    const removeItem = (index) => setForm((current) => ({
        ...current,
        items: current.items.length === 1 ? current.items : current.items.filter((_, itemIndex) => itemIndex !== index),
    }));
    const onSubmit = (event) => {
        event.preventDefault();
        setEditError('');
        updateMutation.mutate();
    };

    const orderNumber = purchase?.order?.order_number || `Order ${form?.order_id || purchase?.order_id || ''}`.trim();
    const showSupplierMatches = supplierMobile.length > 0 && !selectedSupplier && (suppliersQuery.isFetching || matchedSuppliers.length > 0);

    return (
        <>
        <div className="modal modal-open">
            <div className="modal-box max-w-5xl">
                <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
                    <div>
                        <h3 className="text-lg font-bold">Purchase Details</h3>
                        <p className="mt-1 text-sm text-base-content/70">{purchase?.purchase_number || `Purchase #${purchaseId}`}</p>
                    </div>
                    <div className="flex items-center gap-2">
                        {!isEditing ? (
                        <button type="button" className="btn btn-sm btn-outline" onClick={startEditing} disabled={!purchase}>
                            <Edit3 className="size-4" />
                            Edit
                        </button>
                        ) : null}
                        <button type="button" className="btn btn-sm btn-circle btn-ghost" onClick={closeModal}>x</button>
                    </div>
                </div>

                {isLoading ? <p className="text-sm text-base-content/70">Loading purchase...</p> : null}
                {error ? <div className="alert alert-error py-2 text-sm">{error}</div> : null}
                {editError ? <div className="alert alert-error mb-4 py-2 text-sm">{editError}</div> : null}

                {!isLoading && !error && purchase && isEditing && form ? (
                    <form className="grid gap-4 md:grid-cols-3" onSubmit={onSubmit}>
                        <div className="md:col-span-3">
                            <h4 className="mb-3 font-bold">Supplier Information</h4>
                            <div className="grid gap-4 md:grid-cols-3">
                                <div className="form-control">
                                    <span className="label-text mb-2">Supplier Mobile</span>
                                    <input type="text" name="supplier_mobile" className="input input-bordered w-full" value={form.supplier_mobile} onChange={onFieldChange} />
                                    {selectedSupplier ? (
                                        <div className="mt-2 rounded-lg border border-success/30 bg-success/10 px-3 py-2 text-xs text-success">
                                            Selected: {selectedSupplier.company_name || form.supplier_company_name || '-'} / {selectedSupplier.mobile || form.supplier_mobile || '-'}
                                        </div>
                                    ) : null}
                                    {showSupplierMatches ? (
                                        <div className="mt-2 overflow-hidden rounded-lg border border-base-300 bg-base-100 shadow-sm">
                                            {suppliersQuery.isFetching ? <div className="px-3 py-2 text-sm text-base-content/60">Searching suppliers...</div> : null}
                                            {!suppliersQuery.isFetching && matchedSuppliers.map((supplier) => (
                                                <button
                                                    key={supplier.id}
                                                    type="button"
                                                    className="block w-full border-b border-base-200 px-3 py-2 text-left last:border-b-0 hover:bg-base-200"
                                                    onClick={() => {
                                                        setSelectedSupplier(supplier);
                                                        setSupplierSearch('');
                                                        setForm((current) => ({
                                                            ...current,
                                                            supplier_id: String(supplier.id || ''),
                                                            supplier_mobile: supplier.mobile || '',
                                                            supplier_company_name: supplier.company_name || '',
                                                            supplier_contact_person: supplier.contact_person || '',
                                                            supplier_type: supplier.supplier_type || 'local',
                                                            supplier_email: supplier.email || '',
                                                            supplier_country: supplier.country || '',
                                                            supplier_address: supplier.address || '',
                                                            supplier_notes: supplier.notes || '',
                                                        }));
                                                    }}
                                                >
                                                    <span className="block text-sm font-semibold">{supplier.mobile || '-'}</span>
                                                    <span className="block text-xs text-base-content/60">{supplier.company_name || '-'} · {supplier.email || supplier.contact_person || '-'}</span>
                                                </button>
                                            ))}
                                        </div>
                                    ) : null}
                                </div>
                                <label className="form-control">
                                    <span className="label-text mb-2">Supplier Company</span>
                                    <input type="text" name="supplier_company_name" className="input input-bordered w-full" value={form.supplier_company_name} onChange={onFieldChange} />
                                </label>
                                <label className="form-control">
                                    <span className="label-text mb-2">Supplier Type</span>
                                    <select name="supplier_type" className="select select-bordered w-full" value={form.supplier_type} onChange={onFieldChange}>
                                        <option value="local">Local</option>
                                        <option value="foreign">Foreign</option>
                                        <option value="both">Both</option>
                                    </select>
                                </label>
                                <label className="form-control">
                                    <span className="label-text mb-2">Contact Person</span>
                                    <input type="text" name="supplier_contact_person" className="input input-bordered w-full" value={form.supplier_contact_person} onChange={onFieldChange} />
                                </label>
                                <label className="form-control">
                                    <span className="label-text mb-2">Email</span>
                                    <input type="email" name="supplier_email" className="input input-bordered w-full" value={form.supplier_email} onChange={onFieldChange} />
                                </label>
                                <label className="form-control">
                                    <span className="label-text mb-2">Country</span>
                                    <input type="text" name="supplier_country" className="input input-bordered w-full" value={form.supplier_country} onChange={onFieldChange} />
                                </label>
                                <label className="form-control md:col-span-3">
                                    <span className="label-text mb-2">Address</span>
                                    <textarea name="supplier_address" className="textarea textarea-bordered min-h-20 w-full" value={form.supplier_address} onChange={onFieldChange} />
                                </label>
                                <label className="form-control md:col-span-3">
                                    <span className="label-text mb-2">Supplier Notes</span>
                                    <textarea name="supplier_notes" className="textarea textarea-bordered min-h-20 w-full" value={form.supplier_notes} onChange={onFieldChange} />
                                </label>
                            </div>
                        </div>
                        <label className="form-control">
                            <span className="label-text mb-2">Purchase Number</span>
                            <input type="text" name="purchase_number" className="input input-bordered w-full" value={form.purchase_number} onChange={onFieldChange} />
                        </label>
                        <label className="form-control">
                            <span className="label-text mb-2">Status</span>
                            <input type="text" name="status" className="input input-bordered w-full" value={form.status} onChange={onFieldChange} />
                        </label>
                        <label className="form-control">
                            <span className="label-text mb-2">Source</span>
                            <select name="source_type" className="select select-bordered w-full" value={form.source_type} onChange={onFieldChange}>
                                <option value="local_purchase">Local Purchase</option>
                                <option value="import">Import</option>
                            </select>
                        </label>
                        <label className="form-control">
                            <span className="label-text mb-2">Mode</span>
                            <select name="payment_mode" className="select select-bordered w-full" value={form.payment_mode} onChange={onFieldChange}>
                                <option value="cash">Cash</option>
                                <option value="lc">Own LC</option>
                            </select>
                        </label>
                        <label className="form-control">
                            <span className="label-text mb-2">Date</span>
                            <input type="date" name="purchase_date" className="input input-bordered w-full" value={form.purchase_date} onChange={onFieldChange} />
                        </label>
                        <label className="form-control">
                            <span className="label-text mb-2">Currency</span>
                            <select name="currency" className="select select-bordered w-full" value={form.currency} onChange={onFieldChange}>
                                <option value="BDT">BDT</option>
                                <option value="USD">USD</option>
                            </select>
                        </label>
                        <label className="form-control">
                            <span className="label-text mb-2">Exchange Rate</span>
                            <input type="number" min="0" step="any" name="exchange_rate" className="input input-bordered w-full" value={form.exchange_rate} onChange={onFieldChange} />
                        </label>
                        {form.payment_mode === 'lc' ? (
                            <>
                                <label className="form-control">
                                    <span className="label-text mb-2">LC Number</span>
                                    <input type="text" name="lc_number" className="input input-bordered w-full" value={form.lc_number} onChange={onFieldChange} />
                                </label>
                                <label className="form-control">
                                    <span className="label-text mb-2">LC Bank</span>
                                    <input type="text" name="lc_bank_name" className="input input-bordered w-full" value={form.lc_bank_name} onChange={onFieldChange} />
                                </label>
                                <label className="form-control">
                                    <span className="label-text mb-2">LC Value</span>
                                    <input type="number" min="0" step="any" name="lc_value" className="input input-bordered w-full" value={form.lc_value} onChange={onFieldChange} />
                                </label>
                            </>
                        ) : null}
                        <div className="grid gap-4 md:col-span-3 md:grid-cols-4">
                            {['tax_amount', 'shipping_cost', 'customs_cost', 'other_cost'].map((field) => (
                                <label key={field} className="form-control">
                                    <span className="label-text mb-2">{field.replaceAll('_', ' ')}</span>
                                    <input type="number" min="0" step="any" name={field} className="input input-bordered w-full" value={form[field]} onChange={onFieldChange} />
                                </label>
                            ))}
                        </div>
                        <div className="md:col-span-3">
                            <div className="mb-3 flex items-center justify-between">
                                <h4 className="font-bold">Items</h4>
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
                                            <button type="button" className="btn btn-error btn-outline w-full" onClick={() => removeItem(index)} disabled={form.items.length === 1}><Trash2 className="size-4" /></button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                        <label className="form-control md:col-span-3">
                            <span className="label-text mb-2">Remarks</span>
                            <textarea name="remarks" className="textarea textarea-bordered min-h-20 w-full" value={form.remarks} onChange={onFieldChange} />
                        </label>
                        <div className="modal-action md:col-span-3">
                            <button type="button" className="btn btn-ghost" onClick={() => setIsEditing(false)} disabled={updateMutation.isPending}>Cancel</button>
                            <button type="submit" className="btn btn-success" disabled={updateMutation.isPending}>{updateMutation.isPending ? 'Saving...' : 'Save Changes'}</button>
                        </div>
                    </form>
                ) : null}

                {!isLoading && !error && purchase && !isEditing ? (
                    <div className="space-y-5">
                        <div className="grid gap-3 md:grid-cols-4">
                            <DetailStat title="Purchase" value={purchase.purchase_number} />
                            <DetailStat title="Supplier" value={purchase.supplier?.company_name} />
                            <DetailStat title="Order" value={purchase.order?.order_number} />
                            <DetailStat title="Status" value={purchase.status} />
                            <DetailStat title="Date" value={purchase.purchase_date} />
                            <DetailStat title="Source" value={purchase.source_type} />
                            <DetailStat title="Mode" value={purchase.payment_mode === 'lc' ? purchase.lc_type : purchase.payment_mode} />
                            <DetailStat title="Grand Total" value={formatMoney(purchase.grand_total, purchase.currency)} />
                        </div>
                        {purchase.payment_mode === 'lc' ? (
                            <div className="grid gap-3 md:grid-cols-4">
                                <DetailStat title="LC Number" value={purchase.lc_number} />
                                <DetailStat title="Bank" value={purchase.lc_bank_name} />
                                <DetailStat title="LC Value" value={formatMoney(purchase.lc_value, purchase.lc_currency)} />
                                <DetailStat title="LC Charges" value={formatMoney(purchase.lc_charges, purchase.currency)} />
                            </div>
                        ) : null}
                        <div className="overflow-x-auto">
                            <table className="table table-sm">
                                <thead>
                                    <tr>
                                        <th>Material</th>
                                        <th>Description</th>
                                        <th>Unit</th>
                                        <th className="text-right">Qty</th>
                                        <th className="text-right">Received</th>
                                        <th>Remarks</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {(purchase.items || []).map((item) => (
                                        <tr key={item.id}>
                                            <td className="font-medium">{item.raw_material?.name || '-'}</td>
                                            <td>{item.description || '-'}</td>
                                            <td>{item.unit || '-'}</td>
                                            <td className="text-right">{formatNumber(item.quantity)}</td>
                                            <td className="text-right">{formatNumber(item.received_quantity)}</td>
                                            <td>{item.remarks || '-'}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        <div className="rounded-lg border border-base-300 bg-base-200 p-3">
                            <p className="text-xs font-medium uppercase text-base-content/60">Remarks</p>
                            <p className="mt-1 whitespace-pre-wrap text-sm font-semibold">{purchase.remarks || '-'}</p>
                        </div>
                    </div>
                ) : null}

                {!isEditing ? (
                    <div className="modal-action">
                        <button type="button" className="btn btn-ghost" onClick={closeModal}>Close</button>
                    </div>
                ) : null}
            </div>
            <button type="button" className="modal-backdrop" onClick={closeModal} aria-label="Close purchase details modal" />
        </div>

        {isConfirmingEdit ? (
            <div className="modal modal-open">
                <div className="modal-box max-w-md">
                    <div className="flex items-start gap-4">
                        <div className="rounded-full bg-warning/15 p-3 text-warning">
                            <AlertTriangle className="size-6" />
                        </div>
                        <div className="min-w-0">
                            <h3 className="text-lg font-bold">Edit raw material purchase?</h3>
                            <p className="mt-2 text-sm leading-6 text-base-content/70">
                                You are about to edit the raw material purchase for <span className="font-semibold text-base-content">{orderNumber}</span>.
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
                <button type="button" className="modal-backdrop" onClick={() => setIsConfirmingEdit(false)} aria-label="Cancel raw material purchase edit confirmation" />
            </div>
        ) : null}
        </>
    );
}

export default RawMaterialPurchaseDetailsModal;
