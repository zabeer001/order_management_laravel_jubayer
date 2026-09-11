import React, { useEffect, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { usePage } from '@inertiajs/react';
import Link from '@/shared/CachedLink';
import {
    fetchRawMaterialPurchase,
    updateRawMaterialPurchase,
} from './api/rawMaterialApi';
import { EMPTY_PURCHASE_FORM, RawMaterialPurchaseForm, normalizePurchasePayload } from './CreateRawMaterialPurchasePage';
import { PageHeader } from './RawMaterialPageParts';

function EditRawMaterialPurchasePage() {
    const { rawMaterialPurchaseId } = usePage().props;
    const [form, setForm] = useState(EMPTY_PURCHASE_FORM);
    const [error, setError] = useState('');
    const purchaseQuery = useQuery({
        queryKey: ['raw-material-purchase', rawMaterialPurchaseId],
        queryFn: () => fetchRawMaterialPurchase(rawMaterialPurchaseId),
        enabled: Boolean(rawMaterialPurchaseId),
        retry: false,
        refetchOnWindowFocus: false,
    });

    useEffect(() => {
        const purchase = purchaseQuery.data?.data;
        if (!purchase) return;
        setForm({
            ...EMPTY_PURCHASE_FORM,
            ...purchase,
            supplier_id: String(purchase.supplier_id || ''),
            order_id: purchase.order_id ? String(purchase.order_id) : '',
            exchange_rate: String(purchase.exchange_rate ?? ''),
            tax_amount: String(purchase.tax_amount ?? 0),
            shipping_cost: String(purchase.shipping_cost ?? 0),
            customs_cost: String(purchase.customs_cost ?? 0),
            other_cost: String(purchase.other_cost ?? 0),
            lc_value: purchase.lc_value ?? '',
            lc_margin_amount: String(purchase.lc_margin_amount ?? 0),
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
                : EMPTY_PURCHASE_FORM.items,
        });
    }, [purchaseQuery.data]);

    const mutation = useMutation({
        mutationFn: () => updateRawMaterialPurchase(rawMaterialPurchaseId, normalizePurchasePayload(form)),
        onSuccess: () => {
            window.location.href = '/dashboard/raw-material-purchases?updated=1';
        },
        onError: (err) => setError(err.message || 'Failed to update raw material purchase.'),
    });

    const onSubmit = (event) => {
        event.preventDefault();
        setError('');
        mutation.mutate();
    };

    const displayError = error || purchaseQuery.error?.message || '';
    const isLoading = purchaseQuery.isLoading || purchaseQuery.isFetching;

    return (
        <div className="mx-auto max-w-7xl space-y-6">
            <PageHeader title="Edit Raw Material Purchase" subtitle="Update purchase details before stock is allocated." actions={<div className="flex gap-2"><Link href="/dashboard/raw-material-purchases" className="btn btn-outline">Back</Link><Link href={`/dashboard/raw-material-purchases/${rawMaterialPurchaseId}`} className="btn btn-ghost">View</Link></div>} />
            <section className="card bg-base-100 shadow-xl">
                <div className="card-body">
                    {displayError ? <div className="alert alert-error mb-4 py-2 text-sm">{displayError}</div> : null}
                    {isLoading ? <p className="text-sm text-base-content/70">Loading purchase...</p> : null}
                    {!isLoading && !purchaseQuery.error ? <RawMaterialPurchaseForm form={form} setForm={setForm} onSubmit={onSubmit} isSaving={mutation.isPending} submitLabel="Save Changes" /> : null}
                </div>
            </section>
        </div>
    );
}

export default EditRawMaterialPurchasePage;
