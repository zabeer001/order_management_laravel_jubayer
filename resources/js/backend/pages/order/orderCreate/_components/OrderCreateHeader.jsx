import React from 'react';
import Link from '@/shared/CachedLink';

function OrderCreateHeader() {
    return (
        <section className="card bg-base-100 shadow-xl">
            <div className="card-body">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h1 className="text-3xl font-extrabold">Add Order</h1>
                        <p className="mt-2 text-sm text-base-content/70">Search by customer name, mobile, or email to reuse an existing customer.</p>
                    </div>
                    <Link href="/dashboard/order" className="btn btn-outline">Back</Link>
                </div>
            </div>
        </section>
    );
}

export default OrderCreateHeader;
