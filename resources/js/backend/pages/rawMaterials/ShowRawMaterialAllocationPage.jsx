import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { usePage } from '@inertiajs/react';
import Link from '@/shared/CachedLink';
import { formatQuantity } from '@/shared/numberFormat';
import { fetchRawMaterialAllocation } from './api/rawMaterialApi';
import { DetailStat, PageHeader, formatMoney } from './RawMaterialPageParts';

function ShowRawMaterialAllocationPage() {
    const { rawMaterialAllocationId } = usePage().props;
    const allocationQuery = useQuery({
        queryKey: ['raw-material-allocation', rawMaterialAllocationId],
        queryFn: () => fetchRawMaterialAllocation(rawMaterialAllocationId),
        enabled: Boolean(rawMaterialAllocationId),
        retry: false,
        refetchOnWindowFocus: false,
    });
    const allocation = allocationQuery.data?.data || null;
    const purchase = allocation?.purchaseItem?.purchase || allocation?.purchase_item?.purchase;
    const isLoading = allocationQuery.isLoading || allocationQuery.isFetching;
    const error = allocationQuery.error?.message || '';

    return (
        <div className="mx-auto max-w-7xl space-y-6">
            <PageHeader title="Raw Material Allocation Details" subtitle="Reserved stock and consumption history for an order." actions={<div className="flex gap-2"><Link href="/dashboard/raw-material-allocations" className="btn btn-outline">Back</Link><Link href={`/dashboard/raw-material-allocations/${rawMaterialAllocationId}/edit`} className="btn btn-info btn-outline">Edit</Link></div>} />
            <section className="card bg-base-100 shadow-xl">
                <div className="card-body">
                    {isLoading ? <p className="text-sm text-base-content/70">Loading allocation...</p> : null}
                    {error ? <div className="alert alert-error py-2 text-sm">{error}</div> : null}
                    {!isLoading && !error && allocation ? (
                        <div className="space-y-6">
                            <div className="grid gap-4 md:grid-cols-4">
                                <DetailStat title="Material" value={allocation.raw_material?.name || allocation.rawMaterial?.name} />
                                <DetailStat title="Order" value={allocation.order?.order_number} />
                                <DetailStat title="Order Item" value={allocation.order_item?.item_name || allocation.orderItem?.item_name} />
                                <DetailStat title="Status" value={allocation.status} />
                                <DetailStat title="Purchase" value={purchase?.purchase_number} />
                                <DetailStat title="Supplier" value={purchase?.supplier?.company_name} />
                                <DetailStat title="Allocated" value={formatQuantity(allocation.allocated_quantity)} />
                                <DetailStat title="Consumed" value={formatQuantity(allocation.consumed_quantity)} />
                                <DetailStat title="Returned" value={formatQuantity(allocation.returned_quantity)} />
                                <DetailStat title="Estimated Cost" value={formatMoney(allocation.estimated_cost)} />
                                <DetailStat title="Actual Cost" value={formatMoney(allocation.actual_cost)} />
                                <DetailStat title="Created By" value={allocation.creator?.name} />
                            </div>
                            <div className="rounded-lg border border-base-300 p-4">
                                <p className="text-xs uppercase tracking-[0.16em] text-base-content/60">Remarks</p>
                                <p className="mt-2 whitespace-pre-wrap">{allocation.remarks || '-'}</p>
                            </div>
                        </div>
                    ) : null}
                </div>
            </section>
        </div>
    );
}

export default ShowRawMaterialAllocationPage;
