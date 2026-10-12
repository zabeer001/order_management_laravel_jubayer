import React, { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createRawMaterial } from '../../../rawMaterials/api/rawMaterialApi';

const EMPTY_FORM = {
    name: '',
    image: '',
    description: '',
};

function AddRawMaterialModal({ isOpen, onClose, order }) {
    const queryClient = useQueryClient();
    const [form, setForm] = useState(EMPTY_FORM);
    const [error, setError] = useState('');
    const createMutation = useMutation({
        mutationFn: () => createRawMaterial({
            name: form.name,
            image: form.image || null,
            description: form.description || null,
        }),
        onSuccess: () => {
            setForm(EMPTY_FORM);
            setError('');
            queryClient.invalidateQueries({ queryKey: ['raw-materials'] });
            queryClient.invalidateQueries({ queryKey: ['order-show', order.id] });
            onClose();
        },
        onError: (err) => setError(err.message || 'Failed to create raw material.'),
    });

    if (!isOpen || !order) return null;

    const onFieldChange = (event) => {
        const { name, value } = event.target;
        setForm((current) => ({ ...current, [name]: value }));
    };

    const closeModal = () => {
        if (createMutation.isPending) return;
        setForm(EMPTY_FORM);
        setError('');
        onClose();
    };

    const onSubmit = (event) => {
        event.preventDefault();
        setError('');
        createMutation.mutate();
    };

    return (
        <div className="modal modal-open">
            <div className="modal-box max-w-2xl">
                <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
                    <div>
                        <h3 className="text-lg font-bold">Add Raw Material</h3>
                        <p className="mt-1 text-sm text-base-content/70">{order.order_number || `Order #${order.id}`}</p>
                    </div>
                    <button type="button" className="btn btn-sm btn-circle btn-ghost" onClick={closeModal} disabled={createMutation.isPending}>x</button>
                </div>
                {error ? <div className="alert alert-error mb-4 py-2 text-sm">{error}</div> : null}
                <form className="grid gap-4 md:grid-cols-2" onSubmit={onSubmit} autoComplete="off">
                    <label className="form-control w-full">
                        <span className="label-text mb-2">Name</span>
                        <input type="text" name="name" className="input input-bordered w-full" value={form.name} onChange={onFieldChange} required />
                    </label>
                    <label className="form-control w-full">
                        <span className="label-text mb-2">Image</span>
                        <input type="text" name="image" className="input input-bordered w-full" value={form.image} onChange={onFieldChange} />
                    </label>
                    <label className="form-control w-full md:col-span-2">
                        <span className="label-text mb-2">Description</span>
                        <textarea name="description" className="textarea textarea-bordered min-h-24 w-full" value={form.description} onChange={onFieldChange} />
                    </label>
                    <div className="modal-action md:col-span-2">
                        <button type="button" className="btn btn-ghost" onClick={closeModal} disabled={createMutation.isPending}>Cancel</button>
                        <button type="submit" className="btn btn-success" disabled={createMutation.isPending}>{createMutation.isPending ? 'Saving...' : 'Create Material'}</button>
                    </div>
                </form>
            </div>
            <button type="button" className="modal-backdrop" onClick={closeModal} aria-label="Close add raw material modal" />
        </div>
    );
}

export default AddRawMaterialModal;
