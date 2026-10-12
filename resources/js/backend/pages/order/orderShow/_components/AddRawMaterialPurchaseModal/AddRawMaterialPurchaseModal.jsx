import React, { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
    createRawMaterialPurchase,
    createSupplier,
    fetchRawMaterials,
    fetchSuppliers,
} from '../../../../rawMaterials/api/rawMaterialApi';
import { findSupplierByMobile } from '../rawMaterialQuickActionUtils';
import PurchaseFields from './PurchaseFields';
import RawMaterialItemsFields from './RawMaterialItemsFields';
import SupplierFields from './SupplierFields';
import { normalizePurchase } from '../../_store/useOrderShowStore';

const EMPTY_LIST = [];
const EMPTY_PURCHASE_ITEM = {
    raw_material_id: '',
    received_quantity: '0',
    description: '',
    unit: '',
    quantity: '1',
    remarks: '',
};
const EMPTY_PURCHASE_FORM = {
    supplier_mobile: '',
    supplier_company_name: '',
    supplier_contact_person: '',
    supplier_type: 'local',
    supplier_email: '',
    supplier_country: '',
    supplier_address: '',
    supplier_notes: '',
    purchase_number: '',
    source_type: 'local_purchase',
    payment_mode: 'cash',
    purchase_date: '',
    currency: 'BDT',
    exchange_rate: '1',
    tax_amount: '0',
    shipping_cost: '0',
    customs_cost: '0',
    other_cost: '0',
    lc_number: '',
    lc_bank_name: '',
    lc_value: '',
    lc_currency: 'BDT',
    lc_charges: '0',
    remarks: '',
    items: [{ ...EMPTY_PURCHASE_ITEM }],
};

function freshPurchaseForm() {
    return {
        ...EMPTY_PURCHASE_FORM,
        items: [{ ...EMPTY_PURCHASE_ITEM }],
    };
}

function AddRawMaterialPurchaseModal({ isOpen, onClose, order }) {
    const queryClient = useQueryClient();
    const [form, setForm] = useState(() => freshPurchaseForm());
    const [error, setError] = useState('');
    const [supplierSearch, setSupplierSearch] = useState('');
    const [selectedSupplier, setSelectedSupplier] = useState(null);
    const supplierMobile = String(form.supplier_mobile || '').trim();
    const materialsQuery = useQuery({
        queryKey: ['raw-materials', 'purchase-modal-options'],
        queryFn: () => fetchRawMaterials({ per_page: 100 }),
        enabled: isOpen,
        retry: false,
    });
    const suppliersQuery = useQuery({
        queryKey: ['suppliers', 'purchase-modal-mobile-search', supplierSearch],
        queryFn: () => fetchSuppliers({ search: supplierSearch, per_page: 10 }),
        enabled: isOpen && supplierSearch.length > 0 && !selectedSupplier,
        retry: false,
        refetchOnWindowFocus: false,
    });
    const materials = materialsQuery.data?.data?.data || EMPTY_LIST;
    const matchedSuppliers = suppliersQuery.data?.data?.data || EMPTY_LIST;
    const mutation = useMutation({
        mutationFn: async () => {
            let supplier = selectedSupplier;

            if (!supplier) {
                supplier = await findSupplierByMobile(fetchSuppliers, form.supplier_mobile);
            }

            if (!supplier) {
                const response = await createSupplier({
                    company_name: form.supplier_company_name,
                    contact_person: form.supplier_contact_person || null,
                    mobile: supplierMobile || null,
                    email: form.supplier_email || null,
                    country: form.supplier_country || null,
                    supplier_type: form.supplier_type || 'local',
                    address: form.supplier_address || null,
                    notes: form.supplier_notes || null,
                    is_active: true,
                });
                supplier = response?.data;
            }

            return createRawMaterialPurchase(normalizePurchase(form, order, supplier.id));
        },
        onSuccess: () => {
            setForm(freshPurchaseForm());
            setError('');
            setSupplierSearch('');
            setSelectedSupplier(null);
            queryClient.invalidateQueries({ queryKey: ['order-show', order.id] });
            queryClient.invalidateQueries({ queryKey: ['raw-material-purchases'] });
            queryClient.invalidateQueries({ queryKey: ['suppliers'] });
            onClose();
        },
        onError: (err) => setError(err.message || 'Failed to create raw material purchase.'),
    });

    const updateField = (name, value) => {
        setForm((current) => ({ ...current, [name]: value }));

        if (name === 'supplier_mobile') {
            setSelectedSupplier((currentSupplier) => {
                if (!currentSupplier) return currentSupplier;

                return String(value || '').trim() === String(currentSupplier.mobile || '').trim()
                    ? currentSupplier
                    : null;
            });
        }
    };
    const updateItem = (index, field, value) => {
        setForm((current) => ({
            ...current,
            items: current.items.map((item, itemIndex) => (
                itemIndex === index ? { ...item, [field]: value } : item
            )),
        }));
    };
    const addItem = () => {
        setForm((current) => ({
            ...current,
            items: [...current.items, { ...EMPTY_PURCHASE_ITEM }],
        }));
    };
    const removeItem = (index) => {
        setForm((current) => ({
            ...current,
            items: current.items.length === 1
                ? current.items
                : current.items.filter((_, itemIndex) => itemIndex !== index),
        }));
    };
    const selectSupplier = (supplier) => {
        setSelectedSupplier(supplier);
        setSupplierSearch('');
        setForm((current) => ({
            ...current,
            supplier_mobile: supplier.mobile || '',
            supplier_company_name: supplier.company_name || '',
            supplier_contact_person: supplier.contact_person || '',
            supplier_type: supplier.supplier_type || 'local',
            supplier_email: supplier.email || '',
            supplier_country: supplier.country || '',
            supplier_address: supplier.address || '',
            supplier_notes: supplier.notes || '',
        }));
    };

    useEffect(() => {
        if (!isOpen) return undefined;

        const timeoutId = window.setTimeout(() => {
            setSupplierSearch(supplierMobile);
        }, 300);

        return () => window.clearTimeout(timeoutId);
    }, [isOpen, setSupplierSearch, supplierMobile]);

    useEffect(() => {
        if (!supplierMobile || selectedSupplier) return;

        const exactSupplier = matchedSuppliers.find((supplier) => String(supplier.mobile || '').trim() === supplierMobile);
        if (exactSupplier) {
            selectSupplier(exactSupplier);
        }
    }, [matchedSuppliers, selectSupplier, selectedSupplier, supplierMobile]);

    if (!isOpen || !order) return null;

    const closeModal = () => {
        if (mutation.isPending) return;
        setForm(freshPurchaseForm());
        setError('');
        setSupplierSearch('');
        setSelectedSupplier(null);
        onClose();
    };
    const onSubmit = (event) => {
        event.preventDefault();
        setError('');
        mutation.mutate();
    };

    return (
        <div className="modal modal-open">
            <div className="modal-box max-w-5xl">
                <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
                    <div>
                        <h3 className="text-lg font-bold">Purchase / Import Raw Materials</h3>
                        <p className="mt-1 text-sm text-base-content/70">{order.order_number || `Order #${order.id}`} · supplier mobile reuses existing supplier</p>
                    </div>
                    <button type="button" className="btn btn-sm btn-circle btn-ghost" onClick={closeModal} disabled={mutation.isPending}>x</button>
                </div>
                {error ? <div className="alert alert-error mb-4 py-2 text-sm">{error}</div> : null}
                <form className="grid gap-4 md:grid-cols-3" onSubmit={onSubmit} autoComplete="off">
                    <PurchaseFields form={form} updateField={updateField} />
                    <RawMaterialItemsFields
                        items={form.items}
                        materials={materials}
                        addItem={addItem}
                        removeItem={removeItem}
                        updateItem={updateItem}
                    />
                    <SupplierFields
                        form={form}
                        suppliers={matchedSuppliers}
                        isSearching={suppliersQuery.isFetching}
                        selectedSupplier={selectedSupplier}
                        updateField={updateField}
                        selectSupplier={selectSupplier}
                    />
                    <div className="modal-action md:col-span-3">
                        <button type="button" className="btn btn-ghost" onClick={closeModal} disabled={mutation.isPending}>Cancel</button>
                        <button type="submit" className="btn btn-success" disabled={mutation.isPending}>{mutation.isPending ? 'Saving...' : 'Create Purchase'}</button>
                    </div>
                </form>
            </div>
            <button type="button" className="modal-backdrop" onClick={closeModal} aria-label="Close raw material purchase modal" />
        </div>
    );
}

export default AddRawMaterialPurchaseModal;
