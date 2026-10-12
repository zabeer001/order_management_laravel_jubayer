import React from 'react';
import { CURRENCY_OPTIONS } from '@/backend/shared/currencyOptions';
import { PAYMENT_TYPE_OPTIONS } from '@/backend/shared/paymentTypeOptions';
import RichTextViewer from '@/backend/shared/RichTextViewer';

const LOCKED_FIELD_CLASSES = 'cursor-not-allowed bg-base-300/60 text-base-content/60';

function CustomerFields({
    form,
    onChange,
    customers,
    isSearching,
    selectedCustomerId,
    selectedCustomerName,
    customerSearchField = 'mobile',
    onSelectCustomer,
}) {
    const hasSearchValue = String(form[customerSearchField] || '').trim().length > 0;
    const showMatches = hasSearchValue && !selectedCustomerId && (isSearching || customers.length > 0);

    const renderCustomerLookup = (fieldName, label, inputType = 'text') => (
        <div className="form-control">
            <span className="label-text mb-2">{label}</span>
            <input
                type={inputType}
                name={fieldName}
                className="input input-bordered w-full"
                value={form[fieldName]}
                onChange={onChange}
            />
            {selectedCustomerId && customerSearchField === fieldName ? (
                <div className="mt-2 rounded-lg border border-success/30 bg-success/10 px-3 py-2 text-xs text-success">
                    Selected: {selectedCustomerName || form.name || form.mobile || form.email}
                </div>
            ) : null}
            {showMatches && customerSearchField === fieldName ? (
                <div className="mt-2 overflow-hidden rounded-lg border border-base-300 bg-base-100 shadow-sm">
                    {isSearching ? <div className="px-3 py-2 text-sm text-base-content/60">Searching customers...</div> : null}
                    {!isSearching && customers.map((customer) => (
                        <button
                            key={customer.id}
                            type="button"
                            className="block w-full border-b border-base-200 px-3 py-2 text-left last:border-b-0 hover:bg-base-200"
                            onClick={() => onSelectCustomer(customer)}
                        >
                            <span className="block text-sm font-semibold">{customer.name || customer.mobile || customer.email || '-'}</span>
                            <span className="block text-xs text-base-content/60">{customer.mobile || '-'} · {customer.email || customer.contact_person || '-'}</span>
                        </button>
                    ))}
                </div>
            ) : null}
        </div>
    );

    return (
        <div className="grid gap-4 md:grid-cols-2">
            {renderCustomerLookup('name', 'Customer Name')}
            {renderCustomerLookup('mobile', 'Customer Mobile')}
            <label className="form-control">
                <span className="label-text mb-2">Attention Person</span>
                <input type="text" name="contact_person" className={`input input-bordered w-full ${selectedCustomerId ? LOCKED_FIELD_CLASSES : ''}`} value={form.contact_person} onChange={onChange} readOnly={Boolean(selectedCustomerId)} />
            </label>
            {renderCustomerLookup('email', 'Email', 'email')}
            <label className="form-control">
                <span className="label-text mb-2">BIN/VAT Number</span>
                <input type="text" name="bin_vat_number" className={`input input-bordered w-full ${selectedCustomerId ? LOCKED_FIELD_CLASSES : ''}`} value={form.bin_vat_number} onChange={onChange} readOnly={Boolean(selectedCustomerId)} />
            </label>
            <label className="form-control">
                <span className="label-text mb-2">Payment Type</span>
                <select name="payment_type" className={`select select-bordered w-full ${selectedCustomerId ? LOCKED_FIELD_CLASSES : ''}`} value={form.payment_type} onChange={onChange} disabled={Boolean(selectedCustomerId)}>
                    {PAYMENT_TYPE_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>
                            {option.label}
                        </option>
                    ))}
                </select>
            </label>
            <label className="form-control">
                <span className="label-text mb-2">Payment Currency</span>
                <select name="payment_currency" className={`select select-bordered w-full ${selectedCustomerId ? LOCKED_FIELD_CLASSES : ''}`} value={form.payment_currency} onChange={onChange} disabled={Boolean(selectedCustomerId)}>
                    {CURRENCY_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>
                            {option.label}
                        </option>
                    ))}
                </select>
            </label>
            <label className="form-control md:col-span-2">
                <span className="label-text mb-2">Billing Address</span>
                <textarea name="address" className={`textarea textarea-bordered min-h-20 w-full ${selectedCustomerId ? LOCKED_FIELD_CLASSES : ''}`} value={form.address} onChange={onChange} readOnly={Boolean(selectedCustomerId)} />
            </label>
            <label className="form-control md:col-span-2">
                <span className="label-text mb-2">Shipping Address</span>
                <textarea name="shipping_address" className={`textarea textarea-bordered min-h-20 w-full ${selectedCustomerId ? LOCKED_FIELD_CLASSES : ''}`} value={form.shipping_address} onChange={onChange} readOnly={Boolean(selectedCustomerId)} />
            </label>
            <div className="rounded-lg border border-base-300 bg-base-200 p-4 md:col-span-2">
                <p className="text-sm font-medium">Payment Terms</p>
                <p className="text-xs text-base-content/60">Loaded automatically from the selected customer.</p>
                <RichTextViewer value={form.payment_terms} />
            </div>
        </div>
    );
}

export default CustomerFields;
