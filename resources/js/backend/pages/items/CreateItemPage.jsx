import React, { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import Link from '@/shared/CachedLink';
import { CURRENCY_OPTIONS } from '@/backend/shared/currencyOptions';
import { UNIT_OPTIONS } from '@/backend/shared/unitOptions';
import { createItem } from './api/itemApi';

const EMPTY_ITEM_FORM = {
    item_code: '',
    item_name: '',
    item_type: '',
    size: '',
    color: '',
    unit_measurement: '',
    price: '0',
    currency: 'BDT',
    hh_code: '',
    weight: '',
};

function normalizeItemPayload(form) {
    return {
        item_code: form.item_code || null,
        item_name: form.item_name || null,
        item_type: form.item_type || null,
        size: form.size || null,
        color: form.color || null,
        unit_measurement: form.unit_measurement || null,
        price: form.price === '' ? null : Number(form.price),
        currency: form.currency || 'BDT',
        hh_code: form.hh_code || null,
        weight: form.weight === '' ? null : Number(form.weight),
    };
}

function ItemForm({ form, onFieldChange, onSubmit, isSaving, submitLabel, autoComplete }) {
    return (
        <form className="grid gap-4 md:grid-cols-2" onSubmit={onSubmit} autoComplete={autoComplete}>
            <label className="form-control w-full">
                <span className="label-text mb-2">Item Code</span>
                <input type="text" name="item_code" className="input input-bordered w-full" value={form.item_code} onChange={onFieldChange} />
            </label>
            <label className="form-control w-full">
                <span className="label-text mb-2">Item Name</span>
                <input type="text" name="item_name" className="input input-bordered w-full" value={form.item_name} onChange={onFieldChange} />
            </label>
            <label className="form-control w-full">
                <span className="label-text mb-2">Item Type</span>
                <input type="text" name="item_type" className="input input-bordered w-full" value={form.item_type} onChange={onFieldChange} />
            </label>
            <label className="form-control w-full">
                <span className="label-text mb-2">Unit</span>
                <select name="unit_measurement" className="select select-bordered w-full" value={form.unit_measurement} onChange={onFieldChange}>
                    {UNIT_OPTIONS.map((option) => (
                        <option key={option.value || 'empty'} value={option.value}>{option.label}</option>
                    ))}
                </select>
            </label>
            <label className="form-control w-full">
                <span className="label-text mb-2">Size</span>
                <input type="text" name="size" className="input input-bordered w-full" value={form.size} onChange={onFieldChange} />
            </label>
            <label className="form-control w-full">
                <span className="label-text mb-2">Color</span>
                <input type="text" name="color" className="input input-bordered w-full" value={form.color} onChange={onFieldChange} />
            </label>
            <label className="form-control w-full">
                <span className="label-text mb-2">Price</span>
                <input type="number" min="0" step="any" name="price" className="input input-bordered w-full" value={form.price} onChange={onFieldChange} />
            </label>
            <label className="form-control w-full">
                <span className="label-text mb-2">Currency</span>
                <select name="currency" className="select select-bordered w-full" value={form.currency} onChange={onFieldChange}>
                    {CURRENCY_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>{option.label}</option>
                    ))}
                </select>
            </label>
            <label className="form-control w-full">
                <span className="label-text mb-2">HS Code</span>
                <input type="text" name="hh_code" className="input input-bordered w-full" value={form.hh_code} onChange={onFieldChange} />
            </label>
            <label className="form-control w-full">
                <span className="label-text mb-2">Weight per Piece (gm)</span>
                <input type="number" min="0" step="any" name="weight" className="input input-bordered w-full" value={form.weight} onChange={onFieldChange} />
            </label>
            <div className="md:col-span-2">
                <button type="submit" className="btn btn-success" disabled={isSaving}>
                    {isSaving ? 'Saving...' : submitLabel}
                </button>
            </div>
        </form>
    );
}

function CreateItemPage() {
    const [form, setForm] = useState(EMPTY_ITEM_FORM);
    const [error, setError] = useState('');
    const createMutation = useMutation({
        mutationFn: () => createItem(normalizeItemPayload(form)),
        onSuccess: () => {
            window.location.href = '/dashboard/items?created=1';
        },
        onError: (err) => setError(err.message || 'Failed to create item.'),
    });

    const onFieldChange = (event) => {
        const { name, value } = event.target;
        setForm((current) => ({ ...current, [name]: value }));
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
                            <h1 className="text-3xl font-extrabold">Add Item</h1>
                            <p className="mt-2 text-sm text-base-content/70">Create an item master record for PI, invoice, and order item references.</p>
                        </div>
                        <Link href="/dashboard/items" className="btn btn-outline">Back</Link>
                    </div>
                </div>
            </section>
            <section className="card bg-base-100 shadow-xl">
                <div className="card-body">
                    {error ? <div className="alert alert-error mb-4 py-2 text-sm">{error}</div> : null}
                    <ItemForm form={form} onFieldChange={onFieldChange} onSubmit={onSubmit} isSaving={createMutation.isPending} submitLabel="Create Item" autoComplete="off" />
                </div>
            </section>
        </div>
    );
}

export default CreateItemPage;
export { EMPTY_ITEM_FORM, ItemForm, normalizeItemPayload };
