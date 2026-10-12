import React, { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import Link from '@/shared/CachedLink';
import { createRawMaterial } from './api/rawMaterialApi';

const EMPTY_FORM = {
    name: '',
    description: '',
    image: '',
};

function normalizePayload(form) {
    return {
        name: form.name,
        description: form.description || null,
        image: form.image || null,
    };
}

function RawMaterialForm({ form, onFieldChange, onSubmit, isSaving, submitLabel, autoComplete }) {
    return (
        <form className="grid gap-4 md:grid-cols-2" onSubmit={onSubmit} autoComplete={autoComplete}>
            <label className="form-control w-full">
                <span className="label-text mb-2">Name</span>
                <input type="text" name="name" className="input input-bordered w-full" value={form.name} onChange={onFieldChange} />
            </label>
            <label className="form-control w-full">
                <span className="label-text mb-2">Image</span>
                <input type="text" name="image" className="input input-bordered w-full" value={form.image} onChange={onFieldChange} />
            </label>
            <label className="form-control w-full md:col-span-2">
                <span className="label-text mb-2">Description</span>
                <textarea name="description" className="textarea textarea-bordered min-h-24 w-full" value={form.description} onChange={onFieldChange} />
            </label>
            <div className="md:col-span-2">
                <button type="submit" className="btn btn-success" disabled={isSaving}>
                    {isSaving ? 'Saving...' : submitLabel}
                </button>
            </div>
        </form>
    );
}

function CreateRawMaterialPage() {
    const [error, setError] = useState('');
    const [form, setForm] = useState(EMPTY_FORM);
    const createMutation = useMutation({
        mutationFn: () => createRawMaterial(normalizePayload(form)),
        onSuccess: () => {
            window.location.href = '/dashboard/raw-materials?created=1';
        },
        onError: (err) => setError(err.message || 'Failed to create raw material.'),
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
                            <h1 className="text-3xl font-extrabold">Add Raw Material</h1>
                            <p className="mt-2 text-sm text-base-content/70">Create a raw material record.</p>
                        </div>
                        <Link href="/dashboard/raw-materials" className="btn btn-outline">Back</Link>
                    </div>
                </div>
            </section>
            <section className="card bg-base-100 shadow-xl">
                <div className="card-body">
                    {error ? <div className="alert alert-error mb-4 py-2 text-sm">{error}</div> : null}
                    <RawMaterialForm form={form} onFieldChange={onFieldChange} onSubmit={onSubmit} isSaving={createMutation.isPending} submitLabel="Create Raw Material" autoComplete="off" />
                </div>
            </section>
        </div>
    );
}

export default CreateRawMaterialPage;
export { EMPTY_FORM, RawMaterialForm, normalizePayload };
