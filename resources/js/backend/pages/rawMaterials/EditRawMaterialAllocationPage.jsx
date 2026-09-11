import React, { useEffect, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { usePage } from '@inertiajs/react';
import Link from '@/shared/CachedLink';
import {
    fetchRawMaterialAllocation,
    updateRawMaterialAllocation,
} from './api/rawMaterialApi';
import { EMPTY_ALLOCATION_FORM, RawMaterialAllocationForm, normalizeAllocationPayload } from './CreateRawMaterialAllocationPage';
import { PageHeader } from './RawMaterialPageParts';

function EditRawMaterialAllocationPage() {
    const { rawMaterialAllocationId } = usePage().props;
    const [form, setForm] = useState(EMPTY_ALLOCATION_FORM);
    const [error, setError] = useState('');
    const allocationQuery = useQuery({
        queryKey: ['raw-material-allocation', rawMaterialAllocationId],
        queryFn: () => fetchRawMaterialAllocation(rawMaterialAllocationId),
        enabled: Boolean(rawMaterialAllocationId),
        retry: false,
        refetchOnWindowFocus: false,
    });

    useEffect(() => {
        const allocation = allocationQuery.data?.data;
        if (!allocation) return;
        setForm({
            ...EMPTY_ALLOCATION_FORM,
            ...allocation,
            allocated_quantity: String(allocation.allocated_quantity ?? ''),
            consumed_quantity: String(allocation.consumed_quantity ?? 0),
            returned_quantity: String(allocation.returned_quantity ?? 0),
            estimated_cost: String(allocation.estimated_cost ?? 0),
            actual_cost: String(allocation.actual_cost ?? 0),
            remarks: allocation.remarks || '',
        });
    }, [allocationQuery.data]);

    const mutation = useMutation({
        mutationFn: () => updateRawMaterialAllocation(rawMaterialAllocationId, normalizeAllocationPayload(form, true)),
        onSuccess: () => {
            window.location.href = '/dashboard/raw-material-allocations?updated=1';
        },
        onError: (err) => setError(err.message || 'Failed to update raw material allocation.'),
    });

    const onSubmit = (event) => {
        event.preventDefault();
        setError('');
        mutation.mutate();
    };

    const displayError = error || allocationQuery.error?.message || '';
    const isLoading = allocationQuery.isLoading || allocationQuery.isFetching;

    return (
        <div className="mx-auto max-w-7xl space-y-6">
            <PageHeader title="Edit Raw Material Allocation" subtitle="Update consumption, returns, and status." actions={<div className="flex gap-2"><Link href="/dashboard/raw-material-allocations" className="btn btn-outline">Back</Link><Link href={`/dashboard/raw-material-allocations/${rawMaterialAllocationId}`} className="btn btn-ghost">View</Link></div>} />
            <section className="card bg-base-100 shadow-xl">
                <div className="card-body">
                    {displayError ? <div className="alert alert-error mb-4 py-2 text-sm">{displayError}</div> : null}
                    {isLoading ? <p className="text-sm text-base-content/70">Loading allocation...</p> : null}
                    {!isLoading && !allocationQuery.error ? <RawMaterialAllocationForm form={form} setForm={setForm} onSubmit={onSubmit} isSaving={mutation.isPending} submitLabel="Save Changes" editing /> : null}
                </div>
            </section>
        </div>
    );
}

export default EditRawMaterialAllocationPage;
