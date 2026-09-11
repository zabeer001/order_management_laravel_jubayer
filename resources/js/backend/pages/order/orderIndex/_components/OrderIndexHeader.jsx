import React from 'react';
import Link from '@/shared/CachedLink';
import { Download, Plus } from 'lucide-react';

function OrderIndexHeader({ total, isExporting, onExport }) {
    return (
        <section className="card bg-base-100 shadow-xl">
            <div className="card-body">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h1 className="text-3xl font-extrabold">Orders</h1>
                        <p className="mt-2 text-sm text-base-content/70">
                            {total} order{total === 1 ? '' : 's'} found.
                        </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        <button type="button" className="btn btn-outline" disabled={isExporting} onClick={onExport}>
                            <Download className="size-4" />
                            {isExporting ? 'Exporting...' : 'Export Open Orders'}
                        </button>
                        <Link href="/dashboard/order/create" className="btn btn-neutral text-neutral-content">
                            <Plus className="size-4" />
                            Add Order
                        </Link>
                    </div>
                </div>
            </div>
        </section>
    );
}

export default OrderIndexHeader;
