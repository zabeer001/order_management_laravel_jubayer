import React, { useEffect, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { usePage } from '@inertiajs/react';
import Link from '@/shared/CachedLink';
import { fetchSupplier, updateSupplier } from '../rawMaterials/api/rawMaterialApi';
import { EMPTY_SUPPLIER_FORM, SupplierForm, normalizeSupplierPayload } from './CreateSupplierPage';

function EditSupplierPage() {
    const { supplierId } = usePage().props;
    const [form, setForm] = useState(EMPTY_SUPPLIER_FORM);
    const [error, setError] = useState('');
    const supplierQuery = useQuery({
        queryKey: ['supplier', supplierId],
        queryFn: () => fetchSupplier(supplierId),
        enabled: Boolean(supplierId),
        retry: false,
        refetchOnWindowFocus: false,
    });

    useEffect(() => {
        const supplier = supplierQuery.data?.data;
        if (!supplier) return;
        setForm({
            company_name: supplier.company_name || '',
            contact_person: supplier.contact_person || '',
            mobile: supplier.mobile || '',
            email: supplier.email || '',
            country: supplier.country || '',
            supplier_type: supplier.supplier_type || 'local',
            address: supplier.address || '',
            notes: supplier.notes || '',
            is_active: supplier.is_active !== false,
        });
    }, [supplierQuery.data]);

    const updateMutation = useMutation({
        mutationFn: () => updateSupplier(supplierId, normalizeSupplierPayload(form)),
        onSuccess: () => {
            window.location.href = '/dashboard/suppliers?updated=1';
        },
        onError: (err) => setError(err.message || 'Failed to update supplier.'),
    });

    const onFieldChange = (event) => {
        const { name, value, type, checked } = event.target;
        setForm((current) => ({ ...current, [name]: type === 'checkbox' ? checked : value }));
    };

    const onSubmit = (event) => {
        event.preventDefault();
        setError('');
        updateMutation.mutate();
    };

    const displayError = error || supplierQuery.error?.message || '';
    const isLoading = supplierQuery.isLoading || supplierQuery.isFetching;

    return (
        <div className="mx-auto max-w-7xl space-y-6">
            <section className="card bg-base-100 shadow-xl">
                <div className="card-body">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <h1 className="text-3xl font-extrabold">Edit Supplier</h1>
                            <p className="mt-2 text-sm text-base-content/70">Update supplier contact and status details.</p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                            <Link href="/dashboard/suppliers" className="btn btn-outline">Back</Link>
                            <Link href={`/dashboard/suppliers/${supplierId}`} className="btn btn-ghost">View</Link>
                        </div>
                    </div>
                </div>
            </section>
            <section className="card bg-base-100 shadow-xl">
                <div className="card-body">
                    {displayError ? <div className="alert alert-error mb-4 py-2 text-sm">{displayError}</div> : null}
                    {isLoading ? <p className="text-sm text-base-content/70">Loading supplier...</p> : null}
                    {!isLoading && !supplierQuery.error ? (
                        <SupplierForm form={form} onFieldChange={onFieldChange} onSubmit={onSubmit} isSaving={updateMutation.isPending} submitLabel="Save Changes" />
                    ) : null}
                </div>
            </section>
        </div>
    );
}

export default EditSupplierPage;
