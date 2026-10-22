import React from 'react';
import OrderFields from './OrderFields';

function OrderSection({ form, itemCurrency, onChange, onGenerateOrderNumber, error, isSaving, submitLabel = 'Create Order', savingLabel = 'Saving...' }) {
    return (
        <section className="card bg-base-100 shadow-xl">
            <div className="card-body">
                {error ? <div className="alert alert-error mb-4 py-2 text-sm">{error}</div> : null}
                <h2 className="text-lg font-bold">Order</h2>
                <OrderFields form={form} itemCurrency={itemCurrency} onChange={onChange} onGenerateOrderNumber={onGenerateOrderNumber} />
                <div className="mt-4">
                    <button type="submit" className="btn btn-success" disabled={isSaving}>
                        {isSaving ? savingLabel : submitLabel}
                    </button>
                </div>
            </div>
        </section>
    );
}

export default OrderSection;
