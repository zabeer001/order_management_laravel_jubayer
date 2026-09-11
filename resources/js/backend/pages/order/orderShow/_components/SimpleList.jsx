import React from 'react';

function SimpleList({ rows, emptyText, renderRow }) {
    if (rows.length === 0) {
        return <p className="rounded-lg border border-base-300 bg-base-200 p-4 text-sm text-base-content/70">{emptyText}</p>;
    }

    return <div className="grid gap-3">{rows.map(renderRow)}</div>;
}

export default SimpleList;
