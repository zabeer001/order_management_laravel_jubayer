import React, { useEffect, useState } from 'react';
import { usePage } from '@inertiajs/react';
import { useMutation, useQuery } from '@tanstack/react-query';
import Link from '@/shared/CachedLink';
import { fetchRawMaterial, updateRawMaterial } from './api/rawMaterialApi';
import { EMPTY_FORM, RawMaterialForm, normalizePayload } from './CreateRawMaterialPage';

function EditRawMaterialPage() {
    const { rawMaterialId } = usePage().props;
    const [error, setError] = useState('');
    const [form, setForm] = useState(EMPTY_FORM);
    const rawMaterialQuery = useQuery({
        queryKey: ['raw-material', rawMaterialId],
        queryFn: () => fetchRawMaterial(rawMaterialId),
        enabled: Boolean(rawMaterialId),
        retry: false,
        refetchOnWindowFocus: false,
    });

    useEffect(() => {
        const rawMaterial = rawMaterialQuery.data?.data;
        if (!rawMaterial) return;

        setForm({
            name: rawMaterial.name || '',
            description: rawMaterial.description || '',
            image: rawMaterial.image || '',
        });
    }, [rawMaterialQuery.data]);

    const updateMutation = useMutation({
        mutationFn: () => updateRawMaterial(rawMaterialId, normalizePayload(form)),
        onSuccess: () => {
            window.location.href = '/dashboard/raw-materials?updated=1';
        },
        onError: (err) => setError(err.message || 'Failed to update raw material.'),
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

    const isLoading = rawMaterialQuery.isLoading || rawMaterialQuery.isFetching;
    const displayError = error || rawMaterialQuery.error?.message || '';

    return (
        <div className="mx-auto max-w-7xl space-y-6">
            <section className="card bg-base-100 shadow-xl">
                <div className="card-body">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <h1 className="text-3xl font-extrabold">Edit Raw Material</h1>
                            <p className="mt-2 text-sm text-base-content/70">Update name, image, and description.</p>
                        </div>
                        <div className="flex gap-2">
                            <Link href="/dashboard/raw-materials" className="btn btn-outline">Back</Link>
                            <Link href={`/dashboard/raw-materials/${rawMaterialId}`} className="btn btn-ghost">View</Link>
                        </div>
                    </div>
                </div>
            </section>
            <section className="card bg-base-100 shadow-xl">
                <div className="card-body">
                    {isLoading ? <p className="text-sm text-base-content/70">Loading raw material...</p> : null}
                    {displayError ? <div className="alert alert-error mb-4 py-2 text-sm">{displayError}</div> : null}
                    {!isLoading && !rawMaterialQuery.error ? (
                        <RawMaterialForm form={form} onFieldChange={onFieldChange} onSubmit={onSubmit} isSaving={updateMutation.isPending} submitLabel="Save Changes" />
                    ) : null}
                </div>
            </section>
        </div>
    );
}

export default EditRawMaterialPage;
