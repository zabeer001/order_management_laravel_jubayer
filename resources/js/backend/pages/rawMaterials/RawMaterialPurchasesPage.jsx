import React, { useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from '@/shared/CachedLink';
import { Edit3, Eye, RotateCcw, Search, Trash2 } from 'lucide-react';
import {
    deleteRawMaterialPurchase,
    fetchRawMaterialPurchases,
} from './api/rawMaterialApi';
import { PageHeader, Pagination, formatMoney } from './RawMaterialPageParts';

function RawMaterialPurchasesPage() {
    const queryClient = useQueryClient();
    const didMountFilters = useRef(false);
    const initialParams = new URLSearchParams(window.location.search);
    const [message, setMessage] = useState(initialParams.get('created') === '1' ? 'Raw material purchase created successfully.' : '');
    const [error, setError] = useState('');
    const [page, setPage] = useState(Number(initialParams.get('page') || 1));
    const [searchValue, setSearchValue] = useState(initialParams.get('search') || '');
    const [activeSearch, setActiveSearch] = useState(initialParams.get('search') || '');
    const [status, setStatus] = useState(initialParams.get('status') || '');
    const [paymentMode, setPaymentMode] = useState(initialParams.get('payment_mode') || '');
    const perPage = 15;

    useEffect(() => {
        if (initialParams.get('updated') === '1') setMessage('Raw material purchase updated successfully.');
    }, []);

    const purchasesQuery = useQuery({
        queryKey: ['raw-material-purchases', page, perPage, activeSearch, status, paymentMode],
        queryFn: () => fetchRawMaterialPurchases({ page, per_page: perPage, search: activeSearch, status, payment_mode: paymentMode }),
        retry: false,
        refetchOnWindowFocus: false,
    });

    function syncUrl(nextPage, nextSearch, nextStatus, nextPaymentMode) {
        const params = new URLSearchParams();
        if (nextPage > 1) params.set('page', String(nextPage));
        if (nextSearch) params.set('search', nextSearch);
        if (nextStatus) params.set('status', nextStatus);
        if (nextPaymentMode) params.set('payment_mode', nextPaymentMode);
        const query = params.toString();
        window.history.replaceState({}, '', query ? `/dashboard/raw-material-purchases?${query}` : '/dashboard/raw-material-purchases');
    }

    useEffect(() => {
        if (!didMountFilters.current) {
            didMountFilters.current = true;
            return undefined;
        }
        const timeoutId = window.setTimeout(() => {
            const nextSearch = searchValue.trim();
            setPage(1);
            setActiveSearch(nextSearch);
            setMessage('');
            setError('');
            syncUrl(1, nextSearch, status, paymentMode);
        }, 300);
        return () => window.clearTimeout(timeoutId);
    }, [searchValue, status, paymentMode]);

    const deleteMutation = useMutation({
        mutationFn: (purchaseId) => deleteRawMaterialPurchase(purchaseId),
        onSuccess: (payload) => {
            setMessage(payload?.message || 'Raw material purchase deleted successfully.');
            queryClient.invalidateQueries({ queryKey: ['raw-material-purchases'] });
        },
        onError: (err) => setError(err.message || 'Failed to delete raw material purchase.'),
    });

    const onDelete = (purchase) => {
        if (!window.confirm(`Delete ${purchase.purchase_number}?`)) return;
        setError('');
        setMessage('');
        deleteMutation.mutate(purchase.id);
    };

    const onReset = () => {
        setSearchValue('');
        setActiveSearch('');
        setStatus('');
        setPaymentMode('');
        setPage(1);
        syncUrl(1, '', '', '');
    };

    const onPageChange = (nextPage) => {
        setPage(nextPage);
        syncUrl(nextPage, activeSearch, status, paymentMode);
    };

    const paginator = purchasesQuery.data?.data || {};
    const purchases = Array.isArray(paginator.data) ? paginator.data : [];
    const isLoading = purchasesQuery.isLoading || purchasesQuery.isFetching;
    const displayError = error || purchasesQuery.error?.message || '';

    return (
        <div className="mx-auto max-w-7xl space-y-6">
            <PageHeader title="Raw Material Purchases" subtitle="Track local and imported material purchases." actions={<Link href="/dashboard/raw-material-purchases/create" className="btn btn-sm btn-neutral text-neutral-content">Add Purchase</Link>} />
            <section className="card bg-base-100 shadow-xl">
                <div className="card-body">
                    {message ? <div className="alert alert-success py-2 text-sm">{message}</div> : null}
                    {displayError ? <div className="alert alert-error py-2 text-sm">{displayError}</div> : null}
                    <div className="mb-4 grid gap-2 rounded-xl border border-base-300 bg-base-100 p-2 shadow-sm md:grid-cols-[1fr_160px_160px_auto]">
                        <label className="input input-bordered input-sm flex h-9 min-h-9 items-center gap-1.5 rounded-lg border-base-300 bg-base-100 px-2">
                            <Search className="size-3.5 text-base-content/40" />
                            <input type="search" className="grow text-xs placeholder:text-base-content/40" placeholder="Search purchase, LC, document, supplier" value={searchValue} onChange={(event) => setSearchValue(event.target.value)} />
                        </label>
                        <input type="text" className="input input-bordered input-sm h-9 min-h-9" placeholder="Status" value={status} onChange={(event) => setStatus(event.target.value)} />
                        <select className="select select-bordered select-sm h-9 min-h-9" value={paymentMode} onChange={(event) => setPaymentMode(event.target.value)}>
                            <option value="">All payments</option>
                            <option value="cash">Cash</option>
                            <option value="lc">LC</option>
                        </select>
                        <button type="button" className="btn btn-sm h-9 min-h-9 rounded-lg" onClick={onReset}><RotateCcw className="size-3.5" /> Reset</button>
                    </div>
                    {isLoading ? <p className="text-sm text-base-content/70">Loading purchases...</p> : null}
                    {!isLoading && !displayError ? (
                        <>
                            <div className="overflow-x-auto">
                                <table className="table w-full">
                                    <thead>
                                        <tr>
                                            <th>Purchase</th>
                                            <th>Supplier</th>
                                            <th>Date</th>
                                            <th>Mode</th>
                                            <th>Status</th>
                                            <th className="text-right">Items</th>
                                            <th className="text-right">Total</th>
                                            <th className="text-right">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {purchases.length === 0 ? (
                                            <tr><td colSpan={8} className="py-8 text-center text-base-content/70">No purchases found.</td></tr>
                                        ) : purchases.map((purchase) => (
                                            <tr key={purchase.id}>
                                                <td className="font-medium">{purchase.purchase_number}</td>
                                                <td>{purchase.supplier?.company_name || '-'}</td>
                                                <td>{purchase.purchase_date || '-'}</td>
                                                <td><span className="badge badge-outline">{purchase.payment_mode}</span></td>
                                                <td><span className="badge badge-outline">{purchase.status}</span></td>
                                                <td className="text-right">{purchase.items_count || purchase.items?.length || 0}</td>
                                                <td className="text-right">{formatMoney(purchase.grand_total, purchase.currency)}</td>
                                                <td>
                                                    <div className="flex flex-wrap justify-end gap-2">
                                                        <Link href={`/dashboard/raw-material-purchases/${purchase.id}`} className="btn btn-xs btn-outline"><Eye className="size-3.5" /></Link>
                                                        <Link href={`/dashboard/raw-material-purchases/${purchase.id}/edit`} className="btn btn-xs btn-info btn-outline"><Edit3 className="size-3.5" /></Link>
                                                        <button type="button" className="btn btn-xs btn-error btn-outline" onClick={() => onDelete(purchase)}><Trash2 className="size-3.5" /></button>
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

export default RawMaterialPurchasesPage;
