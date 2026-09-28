import React, { useEffect, useState } from 'react';
import { usePage } from '@inertiajs/react';
import { useMutation, useQuery } from '@tanstack/react-query';
import Link from '@/shared/CachedLink';
import { normalizeUnitValue } from '@/backend/shared/unitOptions';
import { fetchItem, updateItem } from './api/itemApi';
import { EMPTY_ITEM_FORM, ItemForm, normalizeItemPayload } from './CreateItemPage';

function EditItemPage() {
    const { itemId } = usePage().props;
    const [form, setForm] = useState(EMPTY_ITEM_FORM);
    const [error, setError] = useState('');
    const itemQuery = useQuery({
        queryKey: ['item', itemId],
        queryFn: () => fetchItem(itemId),
        enabled: Boolean(itemId),
        retry: false,
        refetchOnWindowFocus: false,
    });

    useEffect(() => {
        const item = itemQuery.data?.data;
        if (!item) return;

        setForm({
            item_code: item.item_code || '',
            item_name: item.item_name || '',
            item_type: item.item_type || '',
            size: item.size || '',
            color: item.color || '',
            unit_measurement: normalizeUnitValue(item.unit_measurement),
            price: String(item.price ?? '0'),
            currency: item.currency || 'BDT',
            hh_code: item.hh_code || '',
            weight: item.weight === null || item.weight === undefined ? '' : String(item.weight),
        });
    }, [itemQuery.data]);

    const updateMutation = useMutation({
        mutationFn: () => updateItem(itemId, normalizeItemPayload(form)),
        onSuccess: () => {
            window.location.href = '/dashboard/items?updated=1';
        },
        onError: (err) => setError(err.message || 'Failed to update item.'),
    });

    const onFieldChange = (event) => {
        const { name, value } = event.target;
        setForm((current) => ({ ...current, [name]: value }));
    };

    const onSubmit = (event) => {
        event.preventDefault();
        setError('');
        updateMutation.mutate();
    };

    const isLoading = itemQuery.isLoading || itemQuery.isFetching;
    const displayError = error || itemQuery.error?.message || '';

    return (
        <div className="mx-auto max-w-7xl space-y-6">
            <section className="card bg-base-100 shadow-xl">
                <div className="card-body">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <h1 className="text-3xl font-extrabold">Edit Item</h1>
                            <p className="mt-2 text-sm text-base-content/70">Update item master details.</p>
                        </div>
                        <div className="flex gap-2">
                            <Link href="/dashboard/items" className="btn btn-outline">Back</Link>
                            <Link href={`/dashboard/items/${itemId}`} className="btn btn-ghost">View</Link>
                        </div>
                    </div>
                </div>
            </section>
            <section className="card bg-base-100 shadow-xl">
                <div className="card-body">
                    {isLoading ? <p className="text-sm text-base-content/70">Loading item...</p> : null}
                    {displayError ? <div className="alert alert-error mb-4 py-2 text-sm">{displayError}</div> : null}
                    {!isLoading && !itemQuery.error ? (
                        <ItemForm form={form} onFieldChange={onFieldChange} onSubmit={onSubmit} isSaving={updateMutation.isPending} submitLabel="Save Changes" />
                    ) : null}
                </div>
            </section>
        </div>
    );
}

export default EditItemPage;
