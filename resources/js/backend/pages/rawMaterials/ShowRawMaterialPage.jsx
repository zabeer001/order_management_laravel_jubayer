import React from 'react';
import { usePage } from '@inertiajs/react';
import { useQuery } from '@tanstack/react-query';
import Link from '@/shared/CachedLink';
import { formatQuantity } from '@/shared/numberFormat';
import { CompactDetailRow as DetailStat } from '@/backend/shared/CompactDetails';
import { fetchRawMaterial } from './api/rawMaterialApi';

function ShowRawMaterialPage() {
    const { rawMaterialId } = usePage().props;
    const rawMaterialQuery = useQuery({
        queryKey: ['raw-material', rawMaterialId],
        queryFn: () => fetchRawMaterial(rawMaterialId),
        enabled: Boolean(rawMaterialId),
        retry: false,
        refetchOnWindowFocus: false,
    });

    const rawMaterial = rawMaterialQuery.data?.data || null;
    const isLoading = rawMaterialQuery.isLoading || rawMaterialQuery.isFetching;
    const error = rawMaterialQuery.error?.message || '';

    return (
        <div className="mx-auto max-w-7xl space-y-6">
            <section className="card bg-base-100 shadow-xl">
                <div className="card-body">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <h1 className="text-3xl font-extrabold">Raw Material Details</h1>
                            <p className="mt-2 text-sm text-base-content/70">Review material identity and stock summary.</p>
                        </div>
                        <div className="flex gap-2">
                            <Link href="/dashboard/raw-materials" className="btn btn-outline">Back</Link>
                            <Link href={`/dashboard/raw-materials/${rawMaterialId}/edit`} className="btn btn-info btn-outline">Edit</Link>
                        </div>
                    </div>
                </div>
            </section>

            <section className="card bg-base-100 shadow-xl">
                <div className="card-body">
                    {isLoading ? <p className="text-sm text-base-content/70">Loading raw material...</p> : null}
                    {error ? <div className="alert alert-error py-2 text-sm">{error}</div> : null}
                    {!isLoading && !error && rawMaterial ? (
                        <div className="grid gap-4 md:grid-cols-2">
                            <DetailStat title="Name" value={rawMaterial.name} />
                            <DetailStat title="Current Stock" value={formatQuantity(rawMaterial.current_stock)} />
                            <div className="rounded-box border border-base-300 bg-base-200 p-4 md:col-span-2">
                                <p className="text-sm font-semibold text-base-content/60">Image</p>
                                <p className="mt-2 whitespace-pre-wrap">{rawMaterial.image || '-'}</p>
                            </div>
                            <div className="rounded-box border border-base-300 bg-base-200 p-4 md:col-span-2">
                                <p className="text-sm font-semibold text-base-content/60">Description</p>
                                <p className="mt-2 whitespace-pre-wrap">{rawMaterial.description || '-'}</p>
                            </div>
                        </div>
                    ) : null}
                </div>
            </section>
        </div>
    );
}

export default ShowRawMaterialPage;
