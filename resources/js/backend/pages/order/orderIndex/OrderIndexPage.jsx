import React, { useEffect, useRef } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { deleteOrder, exportOpenOrders, fetchOrders } from '../api/orderApi';
import OrderFilters from './_components/OrderFilters';
import OrderIndexHeader from './_components/OrderIndexHeader';
import OrdersPagination from './_components/OrdersPagination';
import OrdersTable from './_components/OrdersTable';
import useOrderIndexStore from './_store/useOrderIndexStore';

function OrderIndexPage() {
    const queryClient = useQueryClient();
    const page = useOrderIndexStore((state) => state.page);
    const searchValue = useOrderIndexStore((state) => state.searchValue);
    const activeSearch = useOrderIndexStore((state) => state.activeSearch);
    const statusValue = useOrderIndexStore((state) => state.statusValue);
    const activeStatus = useOrderIndexStore((state) => state.activeStatus);
    const deliveryStatusValue = useOrderIndexStore((state) => state.deliveryStatusValue);
    const activeDeliveryStatus = useOrderIndexStore((state) => state.activeDeliveryStatus);
    const perPage = useOrderIndexStore((state) => state.perPage);
    const hydrateFromUrl = useOrderIndexStore((state) => state.hydrateFromUrl);
    const setSearchValue = useOrderIndexStore((state) => state.setSearchValue);
    const setStatusValue = useOrderIndexStore((state) => state.setStatusValue);
    const setDeliveryStatusValue = useOrderIndexStore((state) => state.setDeliveryStatusValue);
    const setPerPage = useOrderIndexStore((state) => state.setPerPage);
    const applyFilters = useOrderIndexStore((state) => state.applyFilters);
    const setPage = useOrderIndexStore((state) => state.setPage);
    const resetFilters = useOrderIndexStore((state) => state.resetFilters);
    const didMountFilters = useRef(false);

    useEffect(() => {
        hydrateFromUrl();
    }, [hydrateFromUrl]);

    const ordersQuery = useQuery({
        queryKey: ['orders', page, perPage, activeSearch, activeStatus, activeDeliveryStatus],
        queryFn: () => fetchOrders({
            page,
            perPage,
            search: activeSearch,
            status: activeStatus,
            deliveryStatus: activeDeliveryStatus,
        }),
        keepPreviousData: true,
        retry: false,
        refetchOnWindowFocus: false,
    });
    const deleteMutation = useMutation({
        mutationFn: deleteOrder,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['orders'] });
        },
    });
    const exportMutation = useMutation({ mutationFn: exportOpenOrders });

    useEffect(() => {
        if (!didMountFilters.current) {
            didMountFilters.current = true;
            return undefined;
        }

        const timeoutId = window.setTimeout(() => {
            applyFilters();
        }, 300);

        return () => window.clearTimeout(timeoutId);
    }, [searchValue, statusValue, deliveryStatusValue, perPage, applyFilters]);

    const paginator = ordersQuery.data?.data || {};
    const orders = Array.isArray(paginator.data) ? paginator.data : [];
    const total = Number(paginator.total || 0);
    const currentPage = Number(paginator.current_page || page);
    const lastPage = Number(paginator.last_page || 1);

    return (
        <div className="mx-auto max-w-7xl space-y-6">
            <OrderIndexHeader total={total} isExporting={exportMutation.isPending} onExport={() => exportMutation.mutate()} />

            <section className="card bg-base-100 shadow-xl">
                <div className="card-body">
                    {exportMutation.error ? (
                        <div className="alert alert-error py-2 text-sm">{exportMutation.error.message || 'Failed to export open orders.'}</div>
                    ) : null}
                    <OrderFilters
                        searchValue={searchValue}
                        statusValue={statusValue}
                        deliveryStatusValue={deliveryStatusValue}
                        perPageValue={perPage}
                        onSearchChange={(event) => setSearchValue(event.target.value)}
                        onStatusChange={(event) => setStatusValue(event.target.value)}
                        onDeliveryStatusChange={(event) => setDeliveryStatusValue(event.target.value)}
                        onPerPageChange={(event) => setPerPage(Number(event.target.value))}
                        onReset={resetFilters}
                    />

                    {ordersQuery.isLoading ? (
                        <p className="text-sm text-base-content/70">Loading orders...</p>
                    ) : null}

                    {ordersQuery.error ? (
                        <div className="alert alert-error py-2 text-sm">{ordersQuery.error.message || 'Failed to load orders.'}</div>
                    ) : null}

                    {!ordersQuery.isLoading && !ordersQuery.error ? (
                        <>
                            {deleteMutation.error ? (
                                <div className="alert alert-error mb-4 py-2 text-sm">{deleteMutation.error.message || 'Failed to delete order.'}</div>
                            ) : null}
                            <OrdersTable
                                orders={orders}
                                onDelete={(order) => {
                                    if (window.confirm(`Delete order ${order.order_number}?`)) {
                                        deleteMutation.mutate(order.id);
                                    }
                                }}
                                isDeleting={deleteMutation.isPending}
                            />
                            <OrdersPagination
                                page={currentPage}
                                lastPage={lastPage}
                                from={paginator.from}
                                to={paginator.to}
                                total={total}
                                onPageChange={setPage}
                            />
                        </>
                    ) : null}
                </div>
            </section>
        </div>
    );
}

export default OrderIndexPage;
