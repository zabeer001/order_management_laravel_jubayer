import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { usePage } from '@inertiajs/react';
import Link from '@/shared/CachedLink';
import { formatAmount } from '@/shared/numberFormat';
import { CompactDetailRow as DetailStat, CompactTextBlock } from '@/backend/shared/CompactDetails';
import { fetchSupplier } from '../rawMaterials/api/rawMaterialApi';

function ShowSupplierPage() {
    const { supplierId } = usePage().props;
    const supplierQuery = useQuery({
        queryKey: ['supplier', supplierId],
        queryFn: () => fetchSupplier(supplierId),
        enabled: Boolean(supplierId),
        retry: false,
        refetchOnWindowFocus: false,
    });

    const supplier = supplierQuery.data?.data || null;
    const purchases = Array.isArray(supplier?.purchases) ? supplier.purchases : [];
    const isLoading = supplierQuery.isLoading || supplierQuery.isFetching;
    const error = supplierQuery.error?.message || '';

    return (
        <div className="mx-auto max-w-7xl space-y-6">
            <section className="card bg-base-100 shadow-xl">
                <div className="card-body">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <h1 className="text-3xl font-extrabold">Supplier Details</h1>
                            <p className="mt-2 text-sm text-base-content/70">Supplier profile and purchase usage.</p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                            <Link href="/dashboard/suppliers" className="btn btn-outline">Back</Link>
                            <Link href={`/dashboard/suppliers/${supplierId}/edit`} className="btn btn-info btn-outline">Edit</Link>
                        </div>
                    </div>
                </div>
            </section>
            <section className="card bg-base-100 shadow-xl">
                <div className="card-body">
                    {isLoading ? <p className="text-sm text-base-content/70">Loading supplier...</p> : null}
                    {error ? <div className="alert alert-error py-2 text-sm">{error}</div> : null}
                    {!isLoading && !error && supplier ? (
                        <div className="space-y-6">
                            <div className="grid gap-x-6 gap-y-2 md:grid-cols-2">
                                <DetailStat title="Company" value={supplier.company_name} />
                                <DetailStat title="Contact" value={supplier.contact_person} />
                                <DetailStat title="Mobile" value={supplier.mobile} />
                                <DetailStat title="Email" value={supplier.email} />
                                <DetailStat title="Country" value={supplier.country} />
                                <DetailStat title="Type" value={supplier.supplier_type} />
                                <DetailStat title="Status" value={supplier.is_active === false ? 'Inactive' : 'Active'} />
                                <DetailStat title="Purchases" value={purchases.length} />
                            </div>
                            <div className="grid gap-3 md:grid-cols-2">
                                <CompactTextBlock title="Address" value={supplier.address} />
                                <CompactTextBlock title="Notes" value={supplier.notes} />
                            </div>
                            <div className="overflow-x-auto">
                                <table className="table w-full">
                                    <thead>
                                        <tr>
                                            <th>Purchase</th>
                                            <th>Date</th>
                                            <th>Status</th>
                                            <th className="text-right">Total</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {purchases.length === 0 ? (
                                            <tr>
                                                <td colSpan={4} className="py-8 text-center text-base-content/70">No purchases for this supplier.</td>
                                            </tr>
                                        ) : (
                                            purchases.map((purchase) => (
                                                <tr key={purchase.id}>
                                                    <td className="font-medium">{purchase.purchase_number}</td>
                                                    <td>{purchase.purchase_date || '-'}</td>
                                                    <td><span className="badge badge-outline">{purchase.status}</span></td>
                                                    <td className="text-right">{formatAmount(purchase.grand_total, purchase.currency || 'BDT')}</td>
                                                </tr>
                                            ))
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    ) : null}
                </div>
            </section>
        </div>
    );
}

export default ShowSupplierPage;
