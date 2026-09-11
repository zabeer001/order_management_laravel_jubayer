import React, { useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from '@/shared/CachedLink';
import { formatAmount, formatInteger } from '@/shared/numberFormat';
import { ClipboardClock, Edit3, Eye, RotateCcw, Search, Trash2 } from 'lucide-react';
import { deleteProformaInvoice, fetchProformaInvoices } from './api/proformaInvoiceApi';

function ProformaInvoicesPage() {
    const queryClient = useQueryClient();
    const didMountFilters = useRef(false);
    const initialParams = new URLSearchParams(window.location.search);
    const [message, setMessage] = useState(initialParams.get('created') === '1' ? 'Proforma invoice created successfully.' : '');
    const [error, setError] = useState('');
    const [page, setPage] = useState(Number(initialParams.get('page') || 1));
    const [searchValue, setSearchValue] = useState(initialParams.get('search') || '');
    const [activeSearch, setActiveSearch] = useState(initialParams.get('search') || '');
    const perPage = 15;

    useEffect(() => {
        if (initialParams.get('updated') === '1') {
            setMessage('Proforma invoice updated successfully.');
        }
    }, []);

    const proformaInvoicesQuery = useQuery({
        queryKey: ['proforma-invoices', page, perPage, activeSearch],
        queryFn: () => fetchProformaInvoices({ page, perPage, search: activeSearch }),
        retry: false,
        refetchOnWindowFocus: false,
    });

    function syncUrl(nextPage, nextSearch) {
        const params = new URLSearchParams();
        if (nextPage > 1) params.set('page', String(nextPage));
        if (nextSearch) params.set('search', nextSearch);

        const query = params.toString();
        window.history.replaceState({}, '', query ? `/dashboard/proforma-invoices?${query}` : '/dashboard/proforma-invoices');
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
            syncUrl(1, nextSearch);
        }, 300);

        return () => window.clearTimeout(timeoutId);
    }, [searchValue]);

    const deleteMutation = useMutation({
        mutationFn: (proformaInvoiceId) => deleteProformaInvoice(proformaInvoiceId),
        onSuccess: (payload) => {
            setMessage(payload?.message || 'Proforma invoice deleted successfully.');
            queryClient.invalidateQueries({ queryKey: ['proforma-invoices'] });
        },
        onError: (err) => setError(err.message || 'Failed to delete proforma invoice.'),
    });

    const onDelete = (proformaInvoice) => {
        if (!window.confirm(`Delete ${proformaInvoice.pi_number}?`)) return;
        setError('');
        setMessage('');
        deleteMutation.mutate(proformaInvoice.id);
    };

    const onReset = () => {
        setSearchValue('');
        setActiveSearch('');
        setPage(1);
        syncUrl(1, '');
    };

    const onPageChange = (nextPage) => {
        const parsedPage = Number(nextPage);
        if (!Number.isInteger(parsedPage) || parsedPage < 1) return;
        setPage(parsedPage);
        syncUrl(parsedPage, activeSearch);
    };

    const paginator = proformaInvoicesQuery.data?.data || {};
    const proformaInvoices = Array.isArray(paginator.data) ? paginator.data : [];
    const currentPage = Number(paginator.current_page || page);
    const lastPage = Number(paginator.last_page || 1);
    const total = Number(paginator.total || 0);
    const pendingPiOrders = Number(paginator.pending_pi_orders || 0);
    const isLoading = proformaInvoicesQuery.isLoading || proformaInvoicesQuery.isFetching;
    const displayError = error || proformaInvoicesQuery.error?.message || '';

    return (
        <div className="mx-auto max-w-7xl space-y-6">
            <section className="card bg-base-100 shadow-xl">
                <div className="card-body">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <h1 className="text-3xl font-extrabold">Proforma Invoices</h1>
                            <p className="mt-2 text-sm text-base-content/70">Manage PI documents before final invoicing.</p>
                        </div>
                        <Link href="/dashboard/proforma-invoices/create" className="btn btn-sm btn-neutral text-neutral-content">
                            Add Proforma Invoice
                        </Link>
                    </div>
                </div>
            </section>

            <section className="stats w-full border border-base-300 bg-base-100 shadow-xl">
                <div className="stat">
                    <div className="stat-figure text-warning">
                        <ClipboardClock className="size-8" />
                    </div>
                    <div className="stat-title">Orders Pending for PI Creation</div>
                    <div className="stat-value">{formatInteger(pendingPiOrders)}</div>
                    <div className="stat-desc">Orders with no proforma invoice</div>
                </div>
            </section>

            <section className="card bg-base-100 shadow-xl">
                <div className="card-body">
                    {message ? <div className="alert alert-success py-2 text-sm">{message}</div> : null}
                    {displayError ? <div className="alert alert-error py-2 text-sm">{displayError}</div> : null}

                    <div className="mb-4 flex flex-col gap-2 rounded-xl border border-base-300 bg-base-100 p-2 shadow-sm sm:flex-row">
                        <label className="input input-bordered input-sm flex h-9 min-h-9 flex-1 items-center gap-1.5 rounded-lg border-base-300 bg-base-100 px-2">
                            <Search className="size-3.5 text-base-content/40" />
                            <input
                                type="search"
                                className="grow text-xs placeholder:text-base-content/40"
                                placeholder="Search by PI number, customer, order, payment type, or status"
                                value={searchValue}
                                onChange={(event) => setSearchValue(event.target.value)}
                            />
                        </label>
                        <button type="button" className="btn btn-sm h-9 min-h-9 rounded-lg" onClick={onReset}>
                            <RotateCcw className="size-3.5" />
                            Reset
                        </button>
                    </div>

                    {isLoading ? <p className="text-sm text-base-content/70">Loading proforma invoices...</p> : null}

                    {!isLoading && !displayError ? (
                        <>
                            <div className="overflow-x-auto">
                                <table className="table w-full">
                                    <thead>
                                        <tr>
                                            <th>PI Number</th>
                                            <th>Customer</th>
                                            <th>Order</th>
                                            <th>Date</th>
                                            <th>Status</th>
                                            <th className="text-right">Grand Total</th>
                                            <th className="text-right">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {proformaInvoices.length === 0 ? (
                                            <tr>
                                                <td colSpan={7} className="py-8 text-center text-base-content/70">No proforma invoices found.</td>
                                            </tr>
                                        ) : (
                                            proformaInvoices.map((proformaInvoice) => (
                                                <tr key={proformaInvoice.id}>
                                                    <td className="font-medium">{proformaInvoice.pi_number}</td>
                                                    <td>{proformaInvoice.customer?.name || '-'}</td>
                                                    <td>{proformaInvoice.order?.order_number || '-'}</td>
                                                    <td>{proformaInvoice.pi_date || '-'}</td>
                                                    <td><span className="badge badge-outline">{proformaInvoice.status}</span></td>
                                                    <td className="text-right">{formatAmount(proformaInvoice.grand_total, proformaInvoice.currency)}</td>
                                                    <td>
                                                        <div className="flex flex-wrap justify-end gap-2">
                                                            <Link href={`/dashboard/proforma-invoices/${proformaInvoice.id}`} className="btn btn-xs btn-outline">
                                                                <Eye className="size-3.5" />
                                                            </Link>
                                                            <Link href={`/dashboard/proforma-invoices/${proformaInvoice.id}/edit`} className="btn btn-xs btn-info btn-outline">
                                                                <Edit3 className="size-3.5" />
                                                            </Link>
                                                            <button type="button" className="btn btn-xs btn-error btn-outline" onClick={() => onDelete(proformaInvoice)}>
                                                                <Trash2 className="size-3.5" />
                                                            </button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))
                                        )}
                                    </tbody>
                                </table>
                            </div>

                            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                                <p className="text-sm text-base-content/70">Showing {paginator.from || 0}-{paginator.to || 0} of {total}</p>
                                <div className="join">
                                    <button type="button" className="btn join-item btn-sm" disabled={currentPage <= 1} onClick={() => onPageChange(currentPage - 1)}>Previous</button>
                                    <button type="button" className="btn join-item btn-sm" disabled>Page {currentPage} of {lastPage}</button>
                                    <button type="button" className="btn join-item btn-sm" disabled={currentPage >= lastPage} onClick={() => onPageChange(currentPage + 1)}>Next</button>
                                </div>
                            </div>
                        </>
                    ) : null}
                </div>
            </section>
        </div>
    );
}

export default ProformaInvoicesPage;
