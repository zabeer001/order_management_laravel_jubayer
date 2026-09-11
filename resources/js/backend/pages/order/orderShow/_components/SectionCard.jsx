import React from 'react';

function SectionCard({ children, className = '', bodyClassName = '' }) {
    return (
        <section className={`card h-full bg-base-100 shadow-xl ${className}`.trim()}>
            <div className={`card-body h-full ${bodyClassName}`.trim()}>{children}</div>
        </section>
    );
}

export default SectionCard;
