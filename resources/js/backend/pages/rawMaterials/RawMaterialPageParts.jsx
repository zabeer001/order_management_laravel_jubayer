import React from 'react';
import { CompactDetailRow } from '@/backend/shared/CompactDetails';
import { formatAmount } from '@/shared/numberFormat';

function Pagination({ paginator, page, onPageChange }) {
    const currentPage = Number(paginator.current_page || page);
    const lastPage = Number(paginator.last_page || 1);

    return (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-base-content/70">Showing {paginator.from || 0}-{paginator.to || 0} of {paginator.total || 0}</p>
            <div className="join">
                <button type="button" className="btn join-item btn-sm" disabled={currentPage <= 1} onClick={() => onPageChange(currentPage - 1)}>Previous</button>
                <button type="button" className="btn join-item btn-sm" disabled>Page {currentPage} of {lastPage}</button>
                <button type="button" className="btn join-item btn-sm" disabled={currentPage >= lastPage} onClick={() => onPageChange(currentPage + 1)}>Next</button>
            </div>
        </div>
    );
}

function DetailStat({ title, value }) {
    return <CompactDetailRow title={title} value={value} />;
}

function PageHeader({ title, subtitle, actions }) {
    return (
        <section className="card bg-base-100 shadow-xl">
            <div className="card-body">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h1 className="text-3xl font-extrabold">{title}</h1>
                        {subtitle ? <p className="mt-2 text-sm text-base-content/70">{subtitle}</p> : null}
                    </div>
                    {actions}
                </div>
            </div>
        </section>
    );
}

function numberOrNull(value) {
    return value === '' || value === null || value === undefined ? null : Number(value);
}

function formatMoney(value, currency = 'BDT') {
    if (value === null || value === undefined || value === '') return '-';
    return formatAmount(value, currency);
}

export { DetailStat, PageHeader, Pagination, formatMoney, numberOrNull };
