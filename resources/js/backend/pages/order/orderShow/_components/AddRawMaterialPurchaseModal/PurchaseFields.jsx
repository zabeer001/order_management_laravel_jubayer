import React from 'react';

function padDatePart(value, length = 2) {
    return String(value).padStart(length, '0');
}

function generatePurchaseNumber(date = new Date()) {
    const year = date.getFullYear();
    const month = padDatePart(date.getMonth() + 1);
    const day = padDatePart(date.getDate());
    const hours = padDatePart(date.getHours());
    const minutes = padDatePart(date.getMinutes());
    const seconds = padDatePart(date.getSeconds());
    const milliseconds = padDatePart(date.getMilliseconds(), 3);

    return `RMP-${year}${month}${day}-${hours}${minutes}${seconds}${milliseconds}`;
}

function PurchaseFields({ form, updateField }) {
    const onFieldChange = (event) => {
        const { name, value } = event.target;
        updateField(name, value);
    };
    const onGeneratePurchaseNumber = () => {
        updateField('purchase_number', generatePurchaseNumber());
    };

    return (
        <>
            <label className="form-control">
                <span className="label-text mb-2">Purchase Number</span>
                <div className="join w-full">
                    <input type="text" name="purchase_number" className="input input-bordered join-item min-w-0 flex-1" value={form.purchase_number} onChange={onFieldChange} />
                    <button type="button" className="btn btn-outline join-item" onClick={onGeneratePurchaseNumber}>
                        Auto Generate
                    </button>
                </div>
            </label>
            <label className="form-control">
                <span className="label-text mb-2">Source</span>
                <select name="source_type" className="select select-bordered w-full" value={form.source_type} onChange={onFieldChange}>
                    <option value="local_purchase">Local Purchase</option>
                    <option value="import">Import</option>
                </select>
            </label>
            <label className="form-control">
                <span className="label-text mb-2">Mode</span>
                <select name="payment_mode" className="select select-bordered w-full" value={form.payment_mode} onChange={onFieldChange}>
                    <option value="cash">Cash</option>
                    <option value="lc">Own LC</option>
                </select>
            </label>
            <label className="form-control">
                <span className="label-text mb-2">Date</span>
                <input type="date" name="purchase_date" className="input input-bordered w-full" value={form.purchase_date} onChange={onFieldChange} />
            </label>
            <label className="form-control">
                <span className="label-text mb-2">Currency</span>
                <select name="currency" className="select select-bordered w-full" value={form.currency} onChange={onFieldChange}>
                    <option value="BDT">BDT</option>
                    <option value="USD">USD</option>
                </select>
            </label>
            <label className="form-control">
                <span className="label-text mb-2">Exchange Rate</span>
                <input type="number" min="0" step="any" name="exchange_rate" className="input input-bordered w-full" value={form.exchange_rate} onChange={onFieldChange} />
            </label>
            {form.payment_mode === 'lc' ? (
                <>
                    <label className="form-control">
                        <span className="label-text mb-2">LC Number</span>
                        <input type="text" name="lc_number" className="input input-bordered w-full" value={form.lc_number} onChange={onFieldChange} />
                    </label>
                    <label className="form-control">
                        <span className="label-text mb-2">LC Bank</span>
                        <input type="text" name="lc_bank_name" className="input input-bordered w-full" value={form.lc_bank_name} onChange={onFieldChange} />
                    </label>
                    <label className="form-control">
                        <span className="label-text mb-2">LC Value</span>
                        <input type="number" min="0" step="any" name="lc_value" className="input input-bordered w-full" value={form.lc_value} onChange={onFieldChange} />
                    </label>
                </>
            ) : null}
            <div className="grid gap-4 md:col-span-3 md:grid-cols-4">
                {['tax_amount', 'shipping_cost', 'customs_cost', 'other_cost'].map((field) => (
                    <label key={field} className="form-control">
                        <span className="label-text mb-2">{field.replaceAll('_', ' ')}</span>
                        <input type="number" min="0" step="any" name={field} className="input input-bordered w-full" value={form[field]} onChange={onFieldChange} />
                    </label>
                ))}
            </div>
        </>
    );
}

export default PurchaseFields;
