import React, { useState } from 'react';
import { Eye } from 'lucide-react';
import { formatItemMoney, formatNumber } from '../_utils/orderShowFormatters';
import useSectionPagination from '../_hooks/useSectionPagination';
import useOrderShowStore from '../_store/useOrderShowStore';
import AddOrderItemModal from './AddOrderItemModal';
import OrderItemDetailsModal from './OrderItemDetailsModal';
import SectionCard from './SectionCard';
import SectionPagination from './SectionPagination';
import SectionTitle from './SectionTitle';

function OrderItemsSection() {
    const [isAddItemOpen, setIsAddItemOpen] = useState(false);
    const [selectedItem, setSelectedItem] = useState(null);
    const order = useOrderShowStore((state) => state.order);
    const items = useOrderShowStore((state) => state.items);
    const orderitemsPagination = useOrderShowStore((state) => state.orderitemsPagination);
    const currency = useOrderShowStore((state) => state.currency);
    const perPage = Number(orderitemsPagination) > 0 ? Number(orderitemsPagination) : 4;
    const itemPagination = useSectionPagination(items, perPage);

    return (
        <SectionCard bodyClassName="flex flex-col">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                <SectionTitle>Order Items</SectionTitle>
                {/* <button type="button" className="btn btn-sm btn-neutral text-neutral-content" onClick={() => setIsAddItemOpen(true)} disabled={!order}>
                    Add Order Item
                </button> */}
            </div>

            {items.length ? (
                <div className="flex flex-1 flex-col gap-3">
                    <div className="space-y-3 md:min-h-[23rem]">
                    {itemPagination.paginatedRows.map((item) => (
                        <div key={item.id} className="rounded-lg border border-base-300 bg-base-200 p-4">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="min-w-0">
                                    <p className="font-semibold">{item.item_name || item.description || '-'}</p>
                                    <p className="mt-2 text-sm text-base-content/70">
                                        Qty {formatNumber(item.quantity)} {item.unit || ''} · {formatItemMoney(item.line_total, item.currency || currency)}
                                    </p>
                                </div>
                                <div className="flex items-center gap-2">
                                    <span className="badge badge-outline whitespace-nowrap">{item.size_type || 'No size'}</span>
                                    <button
                                        type="button"
                                        className="btn btn-xs btn-outline"
                                        onClick={() => setSelectedItem(item)}
                                        aria-label={`View ${item.item_name || 'order item'}`}
                                    >
                                        <Eye className="size-3.5" />
                                    </button>
                                </div>
                            </div>
                        </div>
                    ))}
                    </div>
                    <SectionPagination
                        page={itemPagination.page}
                        lastPage={itemPagination.lastPage}
                        from={itemPagination.from}
                        to={itemPagination.to}
                        total={itemPagination.total}
                        onPageChange={itemPagination.setPage}
                    />
                </div>
            ) : (
                <p className="rounded-lg border border-base-300 bg-base-200 p-4 text-sm text-base-content/70">No items found.</p>
            )}

            {isAddItemOpen ? (
                <AddOrderItemModal isOpen={isAddItemOpen} onClose={() => setIsAddItemOpen(false)} order={order} />
            ) : null}
            {selectedItem ? (
                <OrderItemDetailsModal item={selectedItem} order={order} currency={currency} onClose={() => setSelectedItem(null)} />
            ) : null}
        </SectionCard>
    );
}

export default OrderItemsSection;
