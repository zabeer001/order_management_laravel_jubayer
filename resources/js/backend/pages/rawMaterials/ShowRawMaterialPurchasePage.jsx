import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { usePage } from '@inertiajs/react';
import Link from '@/shared/CachedLink';
import { formatQuantity } from '@/shared/numberFormat';
import { fetchRawMaterialPurchase } from './api/rawMaterialApi';
import { DetailStat, PageHeader, formatMoney } from './RawMaterialPageParts';

function ShowRawMaterialPurchasePage() {
    const { rawMaterialPurchaseId } = usePage().props;
    const purchaseQuery = useQuery({
        queryKey: ['raw-material-purchase', rawMaterialPurchaseId],
        queryFn: () => fetchRawMaterialPurchase(rawMaterialPurchaseId),
        enabled: Boolean(rawMaterialPurchaseId),
        retry: false,
        refetchOnWindowFocus: false,
    });
    const purchase = purchaseQuery.data?.data || null;
    const isLoading = purchaseQuery.isLoading || purchaseQuery.isFetching;
    const error = purchaseQuery.error?.message || '';

    return (
        <div className="mx-auto max-w-7xl space-y-6">
            <PageHeader title="Raw Material Purchase Details" subtitle="Purchase, costing, and stock receipt information." actions={<div className="flex gap-2"><Link href="/dashboard/raw-material-purchases" className="btn btn-outline">Back</Link><Link href={`/dashboard/raw-material-purchases/${rawMaterialPurchaseId}/edit`} className="btn btn-info btn-outline">Edit</Link></div>} />
            <section className="card bg-base-100 shadow-xl">
                <div className="card-body">
                    {isLoading ? <p className="text-sm text-base-content/70">Loading purchase...</p> : null}
                    {error ? <div className="alert alert-error py-2 text-sm">{error}</div> : null}
                    {!isLoading && !error && purchase ? (
                        <div className="space-y-6">
                            <div className="grid gap-4 md:grid-cols-4">
                                <DetailStat title="Purchase Number" value={purchase.purchase_number} />
                                <DetailStat title="Supplier" value={purchase.supplier?.company_name} />
                                <DetailStat title="Order" value={purchase.order?.order_number} />
                                <DetailStat title="Status" value={purchase.status} />
                                <DetailStat title="Date" value={purchase.purchase_date} />
                                <DetailStat title="Source" value={purchase.source_type} />
                                <DetailStat title="Payment" value={purchase.payment_mode} />
                                <DetailStat title="Grand Total" value={formatMoney(purchase.grand_total, purchase.currency)} />
                            </div>
                            {purchase.payment_mode === 'lc' ? (
                                <div className="grid gap-4 md:grid-cols-4">
                                    <DetailStat title="LC Number" value={purchase.lc_number} />
                                    <DetailStat title="Bank" value={purchase.lc_bank_name} />
                                    <DetailStat title="LC Value" value={formatMoney(purchase.lc_value, purchase.lc_currency)} />
                                    <DetailStat title="LC Charges" value={formatMoney(purchase.lc_charges, purchase.currency)} />
                                </div>
                            ) : null}
                            <div className="overflow-x-auto">
                                <table className="table w-full">
                                    <thead><tr><th>Material</th><th>Description</th><th>Unit</th><th className="text-right">Qty</th><th className="text-right">Received</th><th>Remarks</th></tr></thead>
                                    <tbody>
                                        {(purchase.items || []).map((item) => (
                                            <tr key={item.id}>
                                                <td className="font-medium">{item.raw_material?.name || '-'}</td>
                                                <td>{item.description || '-'}</td>
                                                <td>{item.unit || '-'}</td>
                                                <td className="text-right">{formatQuantity(item.quantity)}</td>
                                                <td className="text-right">{formatQuantity(item.received_quantity)}</td>
                                                <td>{item.remarks || '-'}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                            <div className="rounded-lg border border-base-300 p-4">
                                <p className="text-xs uppercase tracking-[0.16em] text-base-content/60">Remarks</p>
                                <p className="mt-2 whitespace-pre-wrap">{purchase.remarks || '-'}</p>
                            </div>
                        </div>
                    ) : null}
                </div>
            </section>
        </div>
    );
}

export default ShowRawMaterialPurchasePage;
