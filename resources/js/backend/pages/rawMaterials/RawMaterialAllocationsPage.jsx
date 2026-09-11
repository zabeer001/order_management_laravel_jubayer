import React, { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import Link from '@/shared/CachedLink';
import { formatQuantity } from '@/shared/numberFormat';
import { Edit3, Eye, RotateCcw } from 'lucide-react';
import {
    fetchRawMaterialAllocations,
    fetchRawMaterials,
} from './api/rawMaterialApi';
import { PageHeader, Pagination, formatMoney } from './RawMaterialPageParts';

function RawMaterialAllocationsPage() {
    const didMountFilters = useRef(false);
    const initialParams = new URLSearchParams(window.location.search);
    const [message, setMessage] = useState(initialParams.get('created') === '1' ? 'Raw material allocation created successfully.' : '');
    const [page, setPage] = useState(Number(initialParams.get('page') || 1));
    const [rawMaterialId, setRawMaterialId] = useState(initialParams.get('raw_material_id') || '');
    const [status, setStatus] = useState(initialParams.get('status') || '');
    const perPage = 15;

    useEffect(() => {
        if (initialParams.get('updated') === '1') setMessage('Raw material allocation updated successfully.');
    }, []);

    const allocationsQuery = useQuery({
        queryKey: ['raw-material-allocations', page, perPage, rawMaterialId, status],
        queryFn: () => fetchRawMaterialAllocations({ page, per_page: perPage, raw_material_id: rawMaterialId, status }),
        retry: false,
        refetchOnWindowFocus: false,
    });
    const materialsQuery = useQuery({
        queryKey: ['raw-materials', 'allocation-filter'],
        queryFn: () => fetchRawMaterials({ per_page: 100 }),
        retry: false,
        refetchOnWindowFocus: false,
    });

    function syncUrl(nextPage, nextRawMaterialId, nextStatus) {
        const params = new URLSearchParams();
        if (nextPage > 1) params.set('page', String(nextPage));
        if (nextRawMaterialId) params.set('raw_material_id', nextRawMaterialId);
        if (nextStatus) params.set('status', nextStatus);
        const query = params.toString();
        window.history.replaceState({}, '', query ? `/dashboard/raw-material-allocations?${query}` : '/dashboard/raw-material-allocations');
    }

    useEffect(() => {
        if (!didMountFilters.current) {
            didMountFilters.current = true;
            return;
        }
        setPage(1);
        setMessage('');
        syncUrl(1, rawMaterialId, status);
    }, [rawMaterialId, status]);

    const onReset = () => {
        setRawMaterialId('');
        setStatus('');
        setPage(1);
        syncUrl(1, '', '');
    };

    const onPageChange = (nextPage) => {
        setPage(nextPage);
        syncUrl(nextPage, rawMaterialId, status);
    };

    const paginator = allocationsQuery.data?.data || {};
    const allocations = Array.isArray(paginator.data) ? paginator.data : [];
    const materials = materialsQuery.data?.data?.data || [];
    const isLoading = allocationsQuery.isLoading || allocationsQuery.isFetching;
    const displayError = allocationsQuery.error?.message || '';

    return (
        <div className="mx-auto max-w-7xl space-y-6">
            <PageHeader title="Raw Material Allocations" subtitle="Reserve, consume, and return material stock for orders." actions={<Link href="/dashboard/raw-material-allocations/create" className="btn btn-sm btn-neutral text-neutral-content">Add Allocation</Link>} />
            <section className="card bg-base-100 shadow-xl">
                <div className="card-body">
                    {message ? <div className="alert alert-success py-2 text-sm">{message}</div> : null}
                    {displayError ? <div className="alert alert-error py-2 text-sm">{displayError}</div> : null}
                    <div className="mb-4 grid gap-2 rounded-xl border border-base-300 bg-base-100 p-2 shadow-sm md:grid-cols-[1fr_180px_auto]">
                        <select className="select select-bordered select-sm h-9 min-h-9" value={rawMaterialId} onChange={(event) => setRawMaterialId(event.target.value)}>
                            <option value="">All materials</option>
                            {materials.map((material) => <option key={material.id} value={material.id}>{material.name}</option>)}
                        </select>
                        <select className="select select-bordered select-sm h-9 min-h-9" value={status} onChange={(event) => setStatus(event.target.value)}>
                            <option value="">All statuses</option>
                            <option value="reserved">Reserved</option>
                            <option value="partially_consumed">Partially Consumed</option>
                            <option value="consumed">Consumed</option>
                            <option value="returned">Returned</option>
                            <option value="cancelled">Cancelled</option>
                        </select>
                        <button type="button" className="btn btn-sm h-9 min-h-9 rounded-lg" onClick={onReset}><RotateCcw className="size-3.5" /> Reset</button>
                    </div>
                    {isLoading ? <p className="text-sm text-base-content/70">Loading allocations...</p> : null}
                    {!isLoading && !displayError ? (
                        <>
                            <div className="overflow-x-auto">
                                <table className="table w-full">
                                    <thead>
                                        <tr>
                                            <th>Material</th>
                                            <th>Order</th>
                                            <th>Purchase Source</th>
                                            <th>Status</th>
                                            <th className="text-right">Allocated</th>
                                            <th className="text-right">Consumed</th>
                                            <th className="text-right">Returned</th>
                                            <th className="text-right">Cost</th>
                                            <th className="text-right">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {allocations.length === 0 ? (
                                            <tr><td colSpan={9} className="py-8 text-center text-base-content/70">No allocations found.</td></tr>
                                        ) : allocations.map((allocation) => (
                                            <tr key={allocation.id}>
                                                <td className="font-medium">{allocation.raw_material?.name || '-'}</td>
                                                <td>{allocation.order?.order_number || '-'}</td>
                                                <td>{allocation.purchase_item?.purchase?.purchase_number || allocation.purchaseItem?.purchase?.purchase_number || '-'}</td>
                                                <td><span className="badge badge-outline">{allocation.status}</span></td>
                                                <td className="text-right">{formatQuantity(allocation.allocated_quantity)}</td>
                                                <td className="text-right">{formatQuantity(allocation.consumed_quantity)}</td>
                                                <td className="text-right">{formatQuantity(allocation.returned_quantity)}</td>
                                                <td className="text-right">{formatMoney(allocation.actual_cost || allocation.estimated_cost)}</td>
                                                <td>
                                                    <div className="flex flex-wrap justify-end gap-2">
                                                        <Link href={`/dashboard/raw-material-allocations/${allocation.id}`} className="btn btn-xs btn-outline"><Eye className="size-3.5" /></Link>
                                                        <Link href={`/dashboard/raw-material-allocations/${allocation.id}/edit`} className="btn btn-xs btn-info btn-outline"><Edit3 className="size-3.5" /></Link>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                            <Pagination paginator={paginator} page={page} onPageChange={onPageChange} />
                        </>
                    ) : null}
                </div>
            </section>
        </div>
    );
}

export default RawMaterialAllocationsPage;
