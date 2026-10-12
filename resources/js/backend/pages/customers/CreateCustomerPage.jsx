import React, { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import Link from '@/shared/CachedLink';
import { CURRENCY_OPTIONS } from '@/backend/shared/currencyOptions';
import { PAYMENT_TYPE_OPTIONS } from '@/backend/shared/paymentTypeOptions';
import RichTextEditor from '@/backend/shared/RichTextEditor';
import { createCustomer } from './api/customerApi';

const EMPTY_FORM = {
    name: '',
    contact_person: '',
    mobile: '',
    email: '',
    bin_vat_number: '',
    payment_type: '',
    payment_currency: 'BDT',
    payment_terms: '',
    address: '',
    shipping_address: '',
    notes: '',
};

function CustomerForm({ form, onFieldChange, onSubmit, isSaving, submitLabel, autoComplete }) {
    return (
        <form className="grid gap-4 md:grid-cols-2" onSubmit={onSubmit} autoComplete={autoComplete}>
            <label className="form-control w-full">
                <span className="label-text mb-2">Name</span>
                <input type="text" name="name" className="input input-bordered w-full" value={form.name} onChange={onFieldChange} />
            </label>
            <label className="form-control w-full">
                <span className="label-text mb-2">Attention Person</span>
                <input type="text" name="contact_person" className="input input-bordered w-full" value={form.contact_person} onChange={onFieldChange} />
            </label>
            <label className="form-control w-full">
                <span className="label-text mb-2">Mobile</span>
                <input type="text" name="mobile" className="input input-bordered w-full" value={form.mobile} onChange={onFieldChange} />
            </label>
            <label className="form-control w-full">
                <span className="label-text mb-2">Email</span>
                <input type="email" name="email" className="input input-bordered w-full" value={form.email} onChange={onFieldChange} />
            </label>
            <label className="form-control w-full">
                <span className="label-text mb-2">BIN/VAT Number</span>
                <input type="text" name="bin_vat_number" className="input input-bordered w-full" value={form.bin_vat_number} onChange={onFieldChange} />
            </label>
            <label className="form-control w-full">
                <span className="label-text mb-2">Payment Type</span>
                <select name="payment_type" className="select select-bordered w-full" value={form.payment_type} onChange={onFieldChange}>
                    {PAYMENT_TYPE_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>
                            {option.label}
                        </option>
                    ))}
                </select>
            </label>
            <label className="form-control w-full">
                <span className="label-text mb-2">Payment Currency</span>
                <select name="payment_currency" className="select select-bordered w-full" value={form.payment_currency} onChange={onFieldChange}>
                    {CURRENCY_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>
                            {option.label}
                        </option>
                    ))}
                </select>
            </label>
            <label className="form-control w-full md:col-span-2">
                <span className="label-text mb-2">Billing Address</span>
                <textarea name="address" className="textarea textarea-bordered min-h-24 w-full" value={form.address} onChange={onFieldChange} />
            </label>
            <label className="form-control w-full md:col-span-2">
                <span className="label-text mb-2">Shipping Address</span>
                <textarea name="shipping_address" className="textarea textarea-bordered min-h-24 w-full" value={form.shipping_address} onChange={onFieldChange} />
            </label>
            <label className="form-control w-full md:col-span-2">
                <span className="label-text mb-2">Payment Terms</span>
                <RichTextEditor name="payment_terms" value={form.payment_terms} onChange={onFieldChange} />
            </label>
            <label className="form-control w-full md:col-span-2">
                <span className="label-text mb-2">Remarks</span>
                <textarea name="notes" className="textarea textarea-bordered min-h-24 w-full" value={form.notes} onChange={onFieldChange} />
            </label>
            <div className="md:col-span-2">
                <button type="submit" className="btn btn-success" disabled={isSaving}>
                    {isSaving ? 'Saving...' : submitLabel}
                </button>
            </div>
        </form>
    );
}

function CreateCustomerPage() {
    const [error, setError] = useState('');
    const [form, setForm] = useState(EMPTY_FORM);
    const createCustomerMutation = useMutation({
        mutationFn: () => createCustomer(form),
        onSuccess: () => {
            window.location.href = '/dashboard/customers?created=1';
        },
        onError: (err) => {
            setError(err.message || 'Failed to create customer.');
        },
    });

    const onFieldChange = (event) => {
        const { name, value } = event.target;
        setForm((current) => ({ ...current, [name]: value }));
    };

    const onSubmit = (event) => {
        event.preventDefault();
        setError('');
        createCustomerMutation.mutate();
    };

    return (
        <div className="mx-auto max-w-7xl space-y-6">
            <section className="card bg-base-100 shadow-xl">
                <div className="card-body">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <h1 className="text-3xl font-extrabold">Add Customer</h1>
                            <p className="mt-2 text-sm text-base-content/70">Create a new customer record for orders and invoices.</p>
                        </div>
                        <Link href="/dashboard/customers" className="btn btn-outline">Back</Link>
                    </div>
                </div>
            </section>
            <section className="card bg-base-100 shadow-xl">
                <div className="card-body">
                    {error ? <div className="alert alert-error mb-4 py-2 text-sm">{error}</div> : null}
                    <CustomerForm form={form} onFieldChange={onFieldChange} onSubmit={onSubmit} isSaving={createCustomerMutation.isPending} submitLabel="Create Customer" autoComplete="off" />
                </div>
            </section>
        </div>
    );
}

export default CreateCustomerPage;
export { CustomerForm, EMPTY_FORM };
