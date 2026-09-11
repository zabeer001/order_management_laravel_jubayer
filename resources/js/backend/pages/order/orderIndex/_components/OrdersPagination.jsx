import React from 'react';

function OrdersPagination({ page, lastPage, from, to, total, onPageChange }) {
    return (
        <div className="mt-4 flex flex-col gap-3 border-t border-base-300 pt-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-base-content/70">
                Showing {from || 0}-{to || 0} of {total || 0}
            </p>
            <div className="join">
                <button type="button" className="btn join-item btn-sm" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
                    Previous
                </button>
                <button type="button" className="btn join-item btn-sm pointer-events-none">
                    Page {page} of {lastPage || 1}
                </button>
                <button type="button" className="btn join-item btn-sm" disabled={page >= lastPage} onClick={() => onPageChange(page + 1)}>
                    Next
                </button>
            </div>
        </div>
    );
}

export default OrdersPagination;
