import React, { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import Link from '@/shared/CachedLink';
import { createSupplier } from '../rawMaterials/api/rawMaterialApi';

const EMPTY_SUPPLIER_FORM = {
    company_name: '',
    contact_person: '',
    mobile: '',
    email: '',
    country: '',
    supplier_type: 'local',
    address: '',
    notes: '',
    is_active: true,
};

function normalizeSupplierPayload(form) {
    return {
        company_name: form.company_name,
        contact_person: form.contact_person || null,
        mobile: form.mobile || null,
        email: form.email || null,
        country: form.country || null,
        supplier_type: form.supplier_type,
        address: form.address || null,
        notes: form.notes || null,
        is_active: Boolean(form.is_active),
    };
}

function SupplierForm({ form, onFieldChange, onSubmit, isSaving, submitLabel, autoComplete }) {
    return (
        <form className="grid gap-4 md:grid-cols-2" onSubmit={onSubmit} autoComplete={autoComplete}>
            <label className="form-control w-full">
                <span className="label-text mb-2">Company Name</span>
                <input type="text" name="company_name" className="input input-bordered w-full" value={form.company_name} onChange={onFieldChange} />
            </label>
            <label className="form-control w-full">
                <span className="label-text mb-2">Contact Person</span>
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
                <span className="label-text mb-2">Country</span>
                <input type="text" name="country" className="input input-bordered w-full" value={form.country} onChange={onFieldChange} />
            </label>
            <label className="form-control w-full">
                <span className="label-text mb-2">Supplier Type</span>
                <select name="supplier_type" className="select select-bordered w-full" value={form.supplier_type} onChange={onFieldChange}>
                    <option value="local">Local</option>
                    <option value="foreign">Foreign</option>
                    <option value="both">Both</option>
                </select>
            </label>
            <label className="form-control w-full md:col-span-2">
                <span className="label-text mb-2">Address</span>
                <textarea name="address" className="textarea textarea-bordered min-h-24 w-full" value={form.address} onChange={onFieldChange} />
            </label>
            <label className="form-control w-full md:col-span-2">
                <span className="label-text mb-2">Notes</span>
                <textarea name="notes" className="textarea textarea-bordered min-h-24 w-full" value={form.notes} onChange={onFieldChange} />
            </label>
            <label className="label w-fit cursor-pointer gap-3 md:col-span-2">
                <input type="checkbox" name="is_active" className="checkbox checkbox-success" checked={form.is_active} onChange={onFieldChange} />
                <span className="label-text">Active supplier</span>
            </label>
            <div className="md:col-span-2">
                <button type="submit" className="btn btn-success" disabled={isSaving}>
                    {isSaving ? 'Saving...' : submitLabel}
                </button>
            </div>
        </form>
    );
}

function CreateSupplierPage() {
    const [form, setForm] = useState(EMPTY_SUPPLIER_FORM);
    const [error, setError] = useState('');
    const createMutation = useMutation({
        mutationFn: () => createSupplier(normalizeSupplierPayload(form)),
        onSuccess: () => {
            window.location.href = '/dashboard/suppliers?created=1';
        },
        onError: (err) => setError(err.message || 'Failed to create supplier.'),
    });

    const onFieldChange = (event) => {
        const { name, value, type, checked } = event.target;
        setForm((current) => ({ ...current, [name]: type === 'checkbox' ? checked : value }));
    };

    const onSubmit = (event) => {
        event.preventDefault();
        setError('');
        createMutation.mutate();
    };

    return (
        <div className="mx-auto max-w-7xl space-y-6">
            <section className="card bg-base-100 shadow-xl">
                <div className="card-body">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <h1 className="text-3xl font-extrabold">Add Supplier</h1>
                            <p className="mt-2 text-sm text-base-content/70">Create a supplier for raw material purchases.</p>
                        </div>
                        <Link href="/dashboard/suppliers" className="btn btn-outline">Back</Link>
                    </div>
                </div>
            </section>
            <section className="card bg-base-100 shadow-xl">
                <div className="card-body">
                    {error ? <div className="alert alert-error mb-4 py-2 text-sm">{error}</div> : null}
                    <SupplierForm form={form} onFieldChange={onFieldChange} onSubmit={onSubmit} isSaving={createMutation.isPending} submitLabel="Create Supplier" autoComplete="off" />
                </div>
            </section>
        </div>
    );
}

export default CreateSupplierPage;
export { EMPTY_SUPPLIER_FORM, SupplierForm, normalizeSupplierPayload };
