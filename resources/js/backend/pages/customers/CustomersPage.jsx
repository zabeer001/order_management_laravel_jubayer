import React, { useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from '@/shared/CachedLink';
import { Download, Edit3, Eye, RotateCcw, Search, Trash2 } from 'lucide-react';
import { deleteCustomer, exportDueCustomers, fetchCustomers } from './api/customerApi';
import { formatMoney } from '../order/orderShow/_utils/orderShowFormatters';

function CustomersPage() {
    const queryClient = useQueryClient();
    const didMountFilters = useRef(false);
    const initialParams = new URLSearchParams(window.location.search);
    const [message, setMessage] = useState(initialParams.get('created') === '1' ? 'Customer created successfully.' : '');
    const [error, setError] = useState('');
    const [page, setPage] = useState(Number(initialParams.get('page') || 1));
    const [searchValue, setSearchValue] = useState(initialParams.get('search') || '');
    const [activeSearch, setActiveSearch] = useState(initialParams.get('search') || '');
    const perPage = 15;

    useEffect(() => {
        if (initialParams.get('updated') === '1') {
            setMessage('Customer updated successfully.');
        }
    }, []);

    const customersQuery = useQuery({
        queryKey: ['customers', page, perPage, activeSearch],
        queryFn: () => fetchCustomers({ page, perPage, search: activeSearch }),
        retry: false,
        refetchOnWindowFocus: false,
    });

    function syncUrl(nextPage, nextSearch) {
        const params = new URLSearchParams();

        if (nextPage > 1) {
            params.set('page', String(nextPage));
        }

        if (nextSearch) {
            params.set('search', nextSearch);
        }

        const query = params.toString();
        window.history.replaceState({}, '', query ? `/dashboard/customers?${query}` : '/dashboard/customers');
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

    const deleteCustomerMutation = useMutation({
        mutationFn: (customerId) => deleteCustomer(customerId),
        onSuccess: (payload) => {
            setMessage(payload?.message || 'Customer deleted successfully.');
            queryClient.invalidateQueries({ queryKey: ['customers'] });
        },
        onError: (err) => {
            setError(err.message || 'Failed to delete customer.');
        },
    });
    const exportMutation = useMutation({ mutationFn: exportDueCustomers });

    const onDeleteCustomer = (customer) => {
        if (!window.confirm(`Delete ${customer.name}?`)) {
            return;
        }

        setError('');
        setMessage('');
        deleteCustomerMutation.mutate(customer.id);
    };

    const onReset = () => {
        setSearchValue('');
        setActiveSearch('');
        setPage(1);
        syncUrl(1, '');
    };

    const onPageChange = (nextPage) => {
        const parsedPage = Number(nextPage);

        if (!Number.isInteger(parsedPage) || parsedPage < 1) {
            return;
        }

        setPage(parsedPage);
        syncUrl(parsedPage, activeSearch);
    };

    const paginator = customersQuery.data?.data || {};
    const customers = Array.isArray(paginator.data) ? paginator.data : [];
    const currentPage = Number(paginator.current_page || page);
    const lastPage = Number(paginator.last_page || 1);
    const total = Number(paginator.total || 0);
    const isLoading = customersQuery.isLoading || customersQuery.isFetching;
    const displayError = error || customersQuery.error?.message || '';

    return (
        <div className="mx-auto max-w-7xl space-y-6">
            <section className="card bg-base-100 shadow-xl">
                <div className="card-body">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <h1 className="text-3xl font-extrabold">Customers</h1>
                            <p className="mt-2 text-sm text-base-content/70">
                                Manage customer records, contact details, and linked order activity.
                            </p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                            <button type="button" className="btn btn-sm btn-outline" disabled={exportMutation.isPending} onClick={() => exportMutation.mutate()}>
                                <Download className="size-4" />
                                {exportMutation.isPending ? 'Exporting...' : 'Export Due Customers'}
                            </button>
                            <Link href="/dashboard/customers/create" className="btn btn-sm btn-neutral text-neutral-content">
                                Add Customer
                            </Link>
                        </div>
                    </div>
                </div>
            </section>

            <section className="card bg-base-100 shadow-xl">
                <div className="card-body">
                    {message ? <div className="alert alert-success py-2 text-sm">{message}</div> : null}
                    {displayError ? <div className="alert alert-error py-2 text-sm">{displayError}</div> : null}
                    {exportMutation.error ? <div className="alert alert-error py-2 text-sm">{exportMutation.error.message || 'Failed to export customers with due amounts.'}</div> : null}

                    <div className="mb-4 flex flex-col gap-2 rounded-xl border border-base-300 bg-base-100 p-2 shadow-sm sm:flex-row">
                        <label className="input input-bordered input-sm flex h-9 min-h-9 flex-1 items-center gap-1.5 rounded-lg border-base-300 bg-base-100 px-2">
                            <Search className="size-3.5 text-base-content/40" />
                            <input
                                type="search"
                                className="grow text-xs placeholder:text-base-content/40"
                                placeholder="Search by name, mobile, email, attention person, payment type, or BIN/VAT"
                                value={searchValue}
                                onChange={(event) => setSearchValue(event.target.value)}
                            />
                        </label>
                        <button type="button" className="btn btn-sm h-9 min-h-9 rounded-lg" onClick={onReset}>
                            <RotateCcw className="size-3.5" />
                            Reset
                        </button>
                    </div>

                    {isLoading ? <p className="text-sm text-base-content/70">Loading customers...</p> : null}

                    {!isLoading && !displayError ? (
                        <>
                            <div className="overflow-x-auto">
                                <table className="table w-full">
                                    <thead>
                                        <tr>
                                            <th>Name</th>
                                            <th>Phone</th>
                                            <th>Email</th>
                                            <th className="text-right">Due</th>
                                            <th>Orders</th>
                                            <th>Invoices</th>
                                            <th className="text-right">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {customers.length === 0 ? (
                                            <tr>
                                                    <td colSpan={7} className="py-8 text-center text-base-content/70">
                                                    No customers found.
                                                </td>
                                            </tr>
                                        ) : (
                                            customers.map((customer) => (
                                                <tr key={customer.id}>
                                                    <td className="font-medium">{customer.name}</td>
                                                    <td>{customer.mobile || '-'}</td>
                                                    <td>{customer.email || '-'}</td>
                                                    <td className="text-right">
                                                        <span className={Number(customer.due_amount || 0) > 0 ? 'font-semibold text-error' : ''}>
                                                            {formatMoney(customer.due_amount || 0, customer.payment_currency || customer.due_currency || 'BDT')}
                                                        </span>
                                                    </td>
                                                    <td>{customer.orders_count || 0}</td>
                                                    <td>{customer.invoices_count || 0}</td>
                                                    <td>
                                                        <div className="flex flex-wrap justify-end gap-2">
                                                            <Link href={`/dashboard/customers/${customer.id}`} className="btn btn-xs btn-outline">
                                                                <Eye className="size-3.5" />
                                                            </Link>
                                                            <Link href={`/dashboard/customers/${customer.id}/edit`} className="btn btn-xs btn-info btn-outline">
                                                                <Edit3 className="size-3.5" />
                                                            </Link>
                                                            <button type="button" className="btn btn-xs btn-error btn-outline" onClick={() => onDeleteCustomer(customer)}>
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
                                <p className="text-sm text-base-content/70">
                                    Showing {paginator.from || 0}-{paginator.to || 0} of {total}
                                </p>
                                <div className="join">
                                    <button
                                        type="button"
                                        className="btn join-item btn-sm"
                                        disabled={currentPage <= 1}
                                        onClick={() => onPageChange(currentPage - 1)}
                                    >
                                        Previous
                                    </button>
                                    <button type="button" className="btn join-item btn-sm" disabled>
                                        Page {currentPage} of {lastPage}
                                    </button>
                                    <button
                                        type="button"
                                        className="btn join-item btn-sm"
                                        disabled={currentPage >= lastPage}
                                        onClick={() => onPageChange(currentPage + 1)}
                                    >
                                        Next
                                    </button>
                                </div>
                            </div>
                        </>
                    ) : null}
                </div>
            </section>
        </div>
    );
}

export default CustomersPage;
