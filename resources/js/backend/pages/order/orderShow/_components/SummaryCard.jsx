import React from 'react';

function SummaryCard({ icon: Icon, label, value, hint }) {
    return (
        <div className="stats border border-base-300 bg-base-100 shadow-sm">
            <div className="stat">
                <div className="stat-figure text-primary">
                    <Icon className="size-6" />
                </div>
                <div className="stat-title">{label}</div>
                <div className="stat-value text-2xl">{value}</div>
                {hint ? <div className="stat-desc">{hint}</div> : null}
            </div>
        </div>
    );
}

export default SummaryCard;
