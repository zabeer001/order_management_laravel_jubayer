import React from 'react';
import { RotateCcw, Search } from 'lucide-react';
import { titleize } from '../_utils/orderIndexFormatters';

const STATUS_OPTIONS = ['all', 'draft', 'confirmed', 'processing', 'completed', 'cancelled'];
const DELIVERY_STATUS_OPTIONS = ['all', 'pending', 'partial', 'delivered'];
const PER_PAGE_OPTIONS = [10, 15, 25, 50];

function OrderFilters({
    searchValue,
    statusValue,
    deliveryStatusValue,
    perPageValue,
    onSearchChange,
    onStatusChange,
    onDeliveryStatusChange,
    onPerPageChange,
    onReset,
}) {
    return (
        <section className="mb-4 rounded-xl border border-base-300 bg-base-100 p-2 shadow-sm">
            <div className="flex flex-col gap-2 xl:flex-row xl:items-center">
                <label className="input input-bordered input-sm flex h-9 min-h-9 w-full items-center gap-1.5 rounded-lg border-base-300 bg-base-100 px-2 shadow-[0_1px_2px_rgba(0,0,0,0.03)] xl:flex-1">
                    <Search className="size-3.5 text-base-content/40" />
                    <input
                        type="search"
                        className="grow text-xs placeholder:text-base-content/40"
                        placeholder="Search order, PO, reference, or customer"
                        value={searchValue}
                        onChange={onSearchChange}
                    />
                </label>

                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4 xl:w-auto">
                    <select className="select select-bordered select-sm h-9 min-h-9 rounded-lg text-xs" value={statusValue} onChange={onStatusChange}>
                        {STATUS_OPTIONS.map((status) => (
                            <option key={status} value={status}>
                                {status === 'all' ? 'All statuses' : titleize(status)}
                            </option>
                        ))}
                    </select>

                    <select className="select select-bordered select-sm h-9 min-h-9 rounded-lg text-xs" value={deliveryStatusValue} onChange={onDeliveryStatusChange}>
                        {DELIVERY_STATUS_OPTIONS.map((status) => (
                            <option key={status} value={status}>
                                {status === 'all' ? 'All delivery' : titleize(status)}
                            </option>
                        ))}
                    </select>

                    <select className="select select-bordered select-sm h-9 min-h-9 rounded-lg text-xs" value={perPageValue} onChange={onPerPageChange}>
                        {PER_PAGE_OPTIONS.map((perPage) => (
                            <option key={perPage} value={perPage}>
                                {perPage} per page
                            </option>
                        ))}
                    </select>

                    <button type="button" className="btn btn-sm h-9 min-h-9 rounded-lg text-xs" onClick={onReset}>
                        <RotateCcw className="size-3.5" />
                        Reset
                    </button>
                </div>
            </div>
        </section>
    );
}

export default OrderFilters;
