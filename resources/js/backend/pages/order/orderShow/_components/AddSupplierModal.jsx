import React, { useEffect, useRef, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createSupplier, fetchSuppliers } from '../../../rawMaterials/api/rawMaterialApi';
import { findOrCreateSupplier } from './rawMaterialQuickActionUtils';

const EMPTY_FORM = {
    company_name: '',
    contact_person: '',
    mobile: '',
    email: '',
    country: '',
    supplier_type: 'local',
    address: '',
    notes: '',
};

function AddSupplierModal({ isOpen, onClose, order }) {
    const queryClient = useQueryClient();
    const closeTimeoutRef = useRef(null);
    const [form, setForm] = useState(EMPTY_FORM);
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');
    const mutation = useMutation({
        mutationFn: () => findOrCreateSupplier({ fetchSuppliers, createSupplier, supplier: form }),
        onSuccess: (supplier) => {
            setMessage(supplier ? `Supplier ready: ${supplier.company_name}` : 'Supplier ready.');
            setForm(EMPTY_FORM);
            setError('');
            queryClient.invalidateQueries({ queryKey: ['suppliers'] });
            queryClient.invalidateQueries({ queryKey: ['order-show', order.id] });
            closeTimeoutRef.current = window.setTimeout(onClose, 350);
        },
        onError: (err) => setError(err.message || 'Failed to create supplier.'),
    });

    useEffect(() => () => {
        if (closeTimeoutRef.current) {
            window.clearTimeout(closeTimeoutRef.current);
        }
    }, []);

    if (!isOpen || !order) return null;

    const onFieldChange = (event) => {
        const { name, value } = event.target;
        setForm((current) => ({ ...current, [name]: value }));
    };

    const closeModal = () => {
        if (mutation.isPending) return;
        if (closeTimeoutRef.current) {
            window.clearTimeout(closeTimeoutRef.current);
            closeTimeoutRef.current = null;
        }
        setForm(EMPTY_FORM);
        setError('');
        setMessage('');
        onClose();
    };

    const onSubmit = (event) => {
        event.preventDefault();
        setError('');
        setMessage('');
        mutation.mutate();
    };

    return (
        <div className="modal modal-open">
            <div className="modal-box max-w-3xl">
                <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
                    <div>
                        <h3 className="text-lg font-bold">Add Supplier</h3>
                        <p className="mt-1 text-sm text-base-content/70">Existing mobile numbers are reused automatically.</p>
                    </div>
                    <button type="button" className="btn btn-sm btn-circle btn-ghost" onClick={closeModal} disabled={mutation.isPending}>x</button>
                </div>
                {message ? <div className="alert alert-success mb-4 py-2 text-sm">{message}</div> : null}
                {error ? <div className="alert alert-error mb-4 py-2 text-sm">{error}</div> : null}
                <form className="grid gap-4 md:grid-cols-2" onSubmit={onSubmit} autoComplete="off">
                    <label className="form-control w-full">
                        <span className="label-text mb-2">Mobile</span>
                        <input type="text" name="mobile" className="input input-bordered w-full" value={form.mobile} onChange={onFieldChange} />
                    </label>
                    <label className="form-control w-full">
                        <span className="label-text mb-2">Company Name</span>
                        <input type="text" name="company_name" className="input input-bordered w-full" value={form.company_name} onChange={onFieldChange} />
                    </label>
                    <label className="form-control w-full">
                        <span className="label-text mb-2">Contact Person</span>
                        <input type="text" name="contact_person" className="input input-bordered w-full" value={form.contact_person} onChange={onFieldChange} />
                    </label>
                    <label className="form-control w-full">
                        <span className="label-text mb-2">Supplier Type</span>
                        <select name="supplier_type" className="select select-bordered w-full" value={form.supplier_type} onChange={onFieldChange}>
                            <option value="local">Local</option>
                            <option value="foreign">Foreign</option>
                            <option value="both">Both</option>
                        </select>
                    </label>
                    <label className="form-control w-full">
                        <span className="label-text mb-2">Email</span>
                        <input type="email" name="email" className="input input-bordered w-full" value={form.email} onChange={onFieldChange} />
                    </label>
                    <label className="form-control w-full">
                        <span className="label-text mb-2">Country</span>
                        <input type="text" name="country" className="input input-bordered w-full" value={form.country} onChange={onFieldChange} />
                    </label>
                    <label className="form-control w-full md:col-span-2">
                        <span className="label-text mb-2">Address</span>
                        <textarea name="address" className="textarea textarea-bordered min-h-20 w-full" value={form.address} onChange={onFieldChange} />
                    </label>
                    <div className="modal-action md:col-span-2">
                        <button type="button" className="btn btn-ghost" onClick={closeModal} disabled={mutation.isPending}>Cancel</button>
                        <button type="submit" className="btn btn-success" disabled={mutation.isPending}>{mutation.isPending ? 'Saving...' : 'Save Supplier'}</button>
                    </div>
                </form>
            </div>
            <button type="button" className="modal-backdrop" onClick={closeModal} aria-label="Close add supplier modal" />
        </div>
    );
}

export default AddSupplierModal;
