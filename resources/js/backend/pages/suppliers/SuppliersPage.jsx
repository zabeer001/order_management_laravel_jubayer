import React, { useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from '@/shared/CachedLink';
import { Edit3, Eye, RotateCcw, Search, Trash2 } from 'lucide-react';
import { deleteSupplier, fetchSuppliers } from '../rawMaterials/api/rawMaterialApi';

function SuppliersPage() {
    const queryClient = useQueryClient();
    const didMountFilters = useRef(false);
    const initialParams = new URLSearchParams(window.location.search);
    const [message, setMessage] = useState(initialParams.get('created') === '1' ? 'Supplier created successfully.' : '');
    const [error, setError] = useState('');
    const [page, setPage] = useState(Number(initialParams.get('page') || 1));
    const [searchValue, setSearchValue] = useState(initialParams.get('search') || '');
    const [activeSearch, setActiveSearch] = useState(initialParams.get('search') || '');
    const perPage = 15;

    useEffect(() => {
        if (initialParams.get('updated') === '1') {
            setMessage('Supplier updated successfully.');
        }
    }, []);

    const suppliersQuery = useQuery({
        queryKey: ['suppliers', page, perPage, activeSearch],
        queryFn: () => fetchSuppliers({ page, per_page: perPage, search: activeSearch }),
        retry: false,
        refetchOnWindowFocus: false,
    });

    function syncUrl(nextPage, nextSearch) {
        const params = new URLSearchParams();
        if (nextPage > 1) params.set('page', String(nextPage));
        if (nextSearch) params.set('search', nextSearch);
        const query = params.toString();
        window.history.replaceState({}, '', query ? `/dashboard/suppliers?${query}` : '/dashboard/suppliers');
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
        mutationFn: (supplierId) => deleteSupplier(supplierId),
        onSuccess: (payload) => {
            setMessage(payload?.message || 'Supplier deleted successfully.');
            queryClient.invalidateQueries({ queryKey: ['suppliers'] });
        },
        onError: (err) => setError(err.message || 'Failed to delete supplier.'),
    });

    const onDelete = (supplier) => {
        if (!window.confirm(`Delete ${supplier.company_name}?`)) return;
        setError('');
        setMessage('');
        deleteMutation.mutate(supplier.id);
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

    const paginator = suppliersQuery.data?.data || {};
    const suppliers = Array.isArray(paginator.data) ? paginator.data : [];
    const currentPage = Number(paginator.current_page || page);
    const lastPage = Number(paginator.last_page || 1);
    const total = Number(paginator.total || 0);
    const isLoading = suppliersQuery.isLoading || suppliersQuery.isFetching;
    const displayError = error || suppliersQuery.error?.message || '';

    return (
        <div className="mx-auto max-w-7xl space-y-6">
            <section className="card bg-base-100 shadow-xl">
                <div className="card-body">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <h1 className="text-3xl font-extrabold">Suppliers</h1>
                            <p className="mt-2 text-sm text-base-content/70">Manage companies that supply raw materials and accessories.</p>
                        </div>
                        <Link href="/dashboard/suppliers/create" className="btn btn-sm btn-neutral text-neutral-content">
                            Add Supplier
                        </Link>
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
                                placeholder="Search by company, contact, mobile, email, or country"
                                value={searchValue}
                                onChange={(event) => setSearchValue(event.target.value)}
                            />
                        </label>
                        <button type="button" className="btn btn-sm h-9 min-h-9 rounded-lg" onClick={onReset}>
                            <RotateCcw className="size-3.5" />
                            Reset
                        </button>
                    </div>

                    {isLoading ? <p className="text-sm text-base-content/70">Loading suppliers...</p> : null}

                    {!isLoading && !displayError ? (
                        <>
                            <div className="overflow-x-auto">
                                <table className="table w-full">
                                    <thead>
                                        <tr>
                                            <th>Company</th>
                                            <th>Contact</th>
                                            <th>Mobile</th>
                                            <th>Email</th>
                                            <th>Country</th>
                                            <th>Type</th>
                                            <th className="text-right">Purchases</th>
                                            <th className="text-right">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {suppliers.length === 0 ? (
                                            <tr>
                                                <td colSpan={8} className="py-8 text-center text-base-content/70">No suppliers found.</td>
                                            </tr>
                                        ) : (
                                            suppliers.map((supplier) => (
                                                <tr key={supplier.id}>
                                                    <td className="font-medium">{supplier.company_name}</td>
                                                    <td>{supplier.contact_person || '-'}</td>
                                                    <td>{supplier.mobile || '-'}</td>
                                                    <td>{supplier.email || '-'}</td>
                                                    <td>{supplier.country || '-'}</td>
                                                    <td><span className="badge badge-outline">{supplier.supplier_type}</span></td>
                                                    <td className="text-right">{supplier.purchases_count || 0}</td>
                                                    <td>
                                                        <div className="flex flex-wrap justify-end gap-2">
                                                            <Link href={`/dashboard/suppliers/${supplier.id}`} className="btn btn-xs btn-outline">
                                                                <Eye className="size-3.5" />
                                                            </Link>
                                                            <Link href={`/dashboard/suppliers/${supplier.id}/edit`} className="btn btn-xs btn-info btn-outline">
                                                                <Edit3 className="size-3.5" />
                                                            </Link>
                                                            <button type="button" className="btn btn-xs btn-error btn-outline" onClick={() => onDelete(supplier)}>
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

export default SuppliersPage;
