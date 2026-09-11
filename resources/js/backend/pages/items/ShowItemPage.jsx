import React from 'react';
import { usePage } from '@inertiajs/react';
import { useQuery } from '@tanstack/react-query';
import Link from '@/shared/CachedLink';
import { formatItemAmount, formatNumber } from '@/shared/numberFormat';
import { CompactDetailRow as DetailStat } from '@/backend/shared/CompactDetails';
import { fetchItem } from './api/itemApi';

function ShowItemPage() {
    const { itemId } = usePage().props;
    const itemQuery = useQuery({
        queryKey: ['item', itemId],
        queryFn: () => fetchItem(itemId),
        enabled: Boolean(itemId),
        retry: false,
        refetchOnWindowFocus: false,
    });

    const item = itemQuery.data?.data || null;
    const isLoading = itemQuery.isLoading || itemQuery.isFetching;
    const error = itemQuery.error?.message || '';
    const formattedPrice = item ? formatItemAmount(item.price, item.currency || 'BDT') : '-';
    const formattedWeight = item?.weight === null || item?.weight === undefined ? '-' : formatNumber(item.weight);

    return (
        <div className="mx-auto max-w-7xl space-y-6">
            <section className="card bg-base-100 shadow-xl">
                <div className="card-body">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <h1 className="text-3xl font-extrabold">Item Details</h1>
                            <p className="mt-2 text-sm text-base-content/70">Review item master information.</p>
                        </div>
                        <div className="flex gap-2">
                            <Link href="/dashboard/items" className="btn btn-outline">Back</Link>
                            <Link href={`/dashboard/items/${itemId}/edit`} className="btn btn-info btn-outline">Edit</Link>
                        </div>
                    </div>
                </div>
            </section>
            <section className="card bg-base-100 shadow-xl">
                <div className="card-body">
                    {isLoading ? <p className="text-sm text-base-content/70">Loading item...</p> : null}
                    {error ? <div className="alert alert-error py-2 text-sm">{error}</div> : null}
                    {!isLoading && !error && item ? (
                        <div className="grid gap-4 md:grid-cols-2">
                            <DetailStat title="Item Code" value={item.item_code} />
                            <DetailStat title="Item Name" value={item.item_name} />
                            <DetailStat title="Item Type" value={item.item_type} />
                            <DetailStat title="Unit Measurement" value={item.unit_measurement} />
                            <DetailStat title="Size" value={item.size} />
                            <DetailStat title="Color" value={item.color} />
                            <DetailStat title="Price" value={formattedPrice} />
                            <DetailStat title="HS Code" value={item.hh_code} />
                            <DetailStat title="Weight" value={formattedWeight} />
                        </div>
                    ) : null}
                </div>
            </section>
        </div>
    );
}

export default ShowItemPage;
