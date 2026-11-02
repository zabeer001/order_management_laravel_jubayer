import React, { useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from '@/shared/CachedLink';
import { formatAmount } from '@/shared/numberFormat';
import { Download, Edit3, Eye, RotateCcw, Search, Trash2, X } from 'lucide-react';
import { deleteInvoice, exportInvoices, fetchInvoices } from './api/invoiceApi';

function InvoicePage() {
    const queryClient = useQueryClient();
    const didMountFilters = useRef(false);
    const initialParams = new URLSearchParams(window.location.search);
    const [message, setMessage] = useState(initialParams.get('created') === '1' ? 'Invoice created successfully.' : '');
    const [error, setError] = useState('');
    const [page, setPage] = useState(Number(initialParams.get('page') || 1));
    const [searchValue, setSearchValue] = useState(initialParams.get('search') || '');
    const [activeSearch, setActiveSearch] = useState(initialParams.get('search') || '');
    const [isExportModalOpen, setIsExportModalOpen] = useState(false);
    const [exportPeriod, setExportPeriod] = useState({ dateFrom: '', dateTo: '', paymentFilter: 'all' });
    const perPage = 15;

    useEffect(() => {
        if (initialParams.get('updated') === '1') {
            setMessage('Invoice updated successfully.');
        }
    }, []);

    const invoicesQuery = useQuery({
        queryKey: ['invoices', page, perPage, activeSearch],
        queryFn: () => fetchInvoices({ page, perPage, search: activeSearch }),
        retry: false,
        refetchOnWindowFocus: false,
    });

    function syncUrl(nextPage, nextSearch) {
        const params = new URLSearchParams();
        if (nextPage > 1) params.set('page', String(nextPage));
        if (nextSearch) params.set('search', nextSearch);

        const query = params.toString();
        window.history.replaceState({}, '', query ? `/dashboard/invoice?${query}` : '/dashboard/invoice');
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
        mutationFn: (invoiceId) => deleteInvoice(invoiceId),
        onSuccess: (payload) => {
            setMessage(payload?.message || 'Invoice deleted successfully.');
            queryClient.invalidateQueries({ queryKey: ['invoices'] });
        },
        onError: (err) => setError(err.message || 'Failed to delete invoice.'),
    });
    const exportMutation = useMutation({
        mutationFn: () => exportInvoices(exportPeriod),
        onSuccess: () => setIsExportModalOpen(false),
    });

    const onExport = (event) => {
        event.preventDefault();
        exportMutation.mutate();
    };

    const closeExportModal = () => {
        if (!exportMutation.isPending) setIsExportModalOpen(false);
    };

    const onDelete = (invoice) => {
        if (!window.confirm(`Delete ${invoice.invoice_number}?`)) return;
        setError('');
        setMessage('');
        deleteMutation.mutate(invoice.id);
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

    const paginator = invoicesQuery.data?.data || {};
    const invoices = Array.isArray(paginator.data) ? paginator.data : [];
    const currentPage = Number(paginator.current_page || page);
    const lastPage = Number(paginator.last_page || 1);
    const total = Number(paginator.total || 0);
    const isLoading = invoicesQuery.isLoading || invoicesQuery.isFetching;
    const displayError = error || invoicesQuery.error?.message || '';

    return (
        <div className="mx-auto max-w-7xl space-y-6">
            <section className="card bg-base-100 shadow-xl">
                <div className="card-body">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <h1 className="text-3xl font-extrabold">Invoices</h1>
                            <p className="mt-2 text-sm text-base-content/70">Manage final invoices, totals, and payment status.</p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                            <button
                                type="button"
                                className="btn btn-sm btn-outline"
                                onClick={() => {
                                    exportMutation.reset();
                                    setIsExportModalOpen(true);
                                }}
                            >
                                <Download className="size-4" />
                                Export Documents
                            </button>
                            <Link href="/dashboard/invoice/create" className="btn btn-sm btn-neutral text-neutral-content">
                                Add Invoice
                            </Link>
                        </div>
                    </div>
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
                                placeholder="Search by invoice number, customer, document type, payment, or status"
                                value={searchValue}
                                onChange={(event) => setSearchValue(event.target.value)}
                            />
                        </label>
                        <button type="button" className="btn btn-sm h-9 min-h-9 rounded-lg" onClick={onReset}>
                            <RotateCcw className="size-3.5" />
                            Reset
                        </button>
                    </div>

                    {isLoading ? <p className="text-sm text-base-content/70">Loading invoices...</p> : null}

                    {!isLoading && !displayError ? (
                        <>
                            <div className="overflow-x-auto">
                                <table className="table w-full">
                                    <thead>
                                        <tr>
                                            <th>Invoice Number</th>
                                            <th>Customer</th>
                                            <th>Date</th>
                                            <th>Status</th>
                                            <th>Payment</th>
                                            <th className="text-right">Total</th>
                                            <th className="text-right">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {invoices.length === 0 ? (
                                            <tr>
                                                <td colSpan={7} className="py-8 text-center text-base-content/70">No invoices found.</td>
                                            </tr>
                                        ) : (
                                            invoices.map((invoice) => (
                                                <tr key={invoice.id}>
                                                    <td className="font-medium">{invoice.invoice_number}</td>
                                                    <td>{invoice.customer?.name || '-'}</td>
                                                    <td>{invoice.invoice_date || '-'}</td>
                                                    <td><span className="badge badge-outline">{invoice.status}</span></td>
                                                    <td><span className="badge badge-ghost">{invoice.payment_status}</span></td>
                                                    <td className="text-right">{formatAmount(invoice.total_amount, invoice.currency)}</td>
                                                    <td>
                                                        <div className="flex flex-wrap justify-end gap-2">
                                                            <Link href={`/dashboard/invoice/${invoice.id}`} className="btn btn-xs btn-outline">
                                                                <Eye className="size-3.5" />
                                                            </Link>
                                                            <Link href={`/dashboard/invoice/${invoice.id}/edit`} className="btn btn-xs btn-info btn-outline">
                                                                <Edit3 className="size-3.5" />
                                                            </Link>
                                                            <button type="button" className="btn btn-xs btn-error btn-outline" onClick={() => onDelete(invoice)}>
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

            {isExportModalOpen ? (
                <div className="modal modal-open" role="dialog" aria-modal="true" aria-labelledby="invoice-export-title">
                    <div className="modal-box max-w-xl">
                        <div className="flex items-start justify-between gap-3">
                            <div>
                                <h2 id="invoice-export-title" className="text-xl font-bold">Export Orders, PIs, and Invoices</h2>
                                <p className="mt-1 text-sm text-base-content/70">Choose a document period and payment filter for the spreadsheet.</p>
                            </div>
                            <button type="button" className="btn btn-circle btn-ghost btn-sm" aria-label="Close export modal" disabled={exportMutation.isPending} onClick={closeExportModal}>
                                <X className="size-4" />
                            </button>
                        </div>

                        {exportMutation.error ? (
                            <div className="alert alert-error mt-4 py-2 text-sm">{exportMutation.error.message || 'Failed to export invoices.'}</div>
                        ) : null}

                        <form className="mt-5" onSubmit={onExport}>
                            <div className="grid gap-4 sm:grid-cols-2">
                                <label className="form-control">
                                    <span className="label-text mb-1 text-sm font-semibold">Document Date From</span>
                                    <input
                                        type="date"
                                        className="input input-bordered w-full"
                                        required
                                        max={exportPeriod.dateTo || undefined}
                                        value={exportPeriod.dateFrom}
                                        disabled={exportMutation.isPending}
                                        onChange={(event) => setExportPeriod((current) => ({ ...current, dateFrom: event.target.value }))}
                                    />
                                </label>
                                <label className="form-control">
                                    <span className="label-text mb-1 text-sm font-semibold">Document Date To</span>
                                    <input
                                        type="date"
                                        className="input input-bordered w-full"
                                        required
                                        min={exportPeriod.dateFrom || undefined}
                                        value={exportPeriod.dateTo}
                                        disabled={exportMutation.isPending}
                                        onChange={(event) => setExportPeriod((current) => ({ ...current, dateTo: event.target.value }))}
                                    />
                                </label>
                                <label className="form-control sm:col-span-2">
                                    <span className="label-text mb-1 text-sm font-semibold">Payment Filter</span>
                                    <select
                                        className="select select-bordered w-full"
                                        value={exportPeriod.paymentFilter}
                                        disabled={exportMutation.isPending}
                                        onChange={(event) => setExportPeriod((current) => ({ ...current, paymentFilter: event.target.value }))}
                                    >
                                        <option value="all">All documents</option>
                                        <option value="due">Only due documents</option>
                                        <option value="paid">Only paid documents</option>
                                    </select>
                                    {exportPeriod.paymentFilter === 'paid' ? (
                                        <span className="mt-1 text-xs text-base-content/60">Due columns will not be included in this export.</span>
                                    ) : null}
                                </label>
                            </div>
                            <div className="modal-action">
                                <button type="button" className="btn" disabled={exportMutation.isPending} onClick={closeExportModal}>Cancel</button>
                                <button type="submit" className="btn btn-neutral text-neutral-content" disabled={exportMutation.isPending}>
                                    <Download className="size-4" />
                                    {exportMutation.isPending ? 'Exporting...' : 'Export'}
                                </button>
                            </div>
                        </form>
                    </div>
                    <button type="button" className="modal-backdrop" aria-label="Close export modal" onClick={closeExportModal}>close</button>
                </div>
            ) : null}
        </div>
    );
}

export default InvoicePage;
