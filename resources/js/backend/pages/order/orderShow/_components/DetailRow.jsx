import React from 'react';

function DetailRow({ label, value }) {
    return (
        <div className="rounded-lg border border-base-300 bg-base-200 p-3">
            <p className="text-xs font-medium uppercase text-base-content/60">{label}</p>
            <p className="mt-1 text-sm font-semibold">{value || '-'}</p>
        </div>
    );
}

export default DetailRow;
