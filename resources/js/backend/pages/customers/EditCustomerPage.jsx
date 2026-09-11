import React, { useEffect, useState } from 'react';
import { usePage } from '@inertiajs/react';
import { useMutation, useQuery } from '@tanstack/react-query';
import Link from '@/shared/CachedLink';
import { fetchCustomer, updateCustomer } from './api/customerApi';
import { CustomerForm, EMPTY_FORM } from './CreateCustomerPage';

function EditCustomerPage() {
    const { customerId } = usePage().props;
    const [error, setError] = useState('');
    const [form, setForm] = useState(EMPTY_FORM);
    const customerQuery = useQuery({
        queryKey: ['customer', customerId],
        queryFn: () => fetchCustomer(customerId),
        enabled: Boolean(customerId),
        retry: false,
        refetchOnWindowFocus: false,
    });

    useEffect(() => {
        const customer = customerQuery.data?.data;

        if (!customer) {
            return;
        }

        setForm({
            name: customer.name || '',
            contact_person: customer.contact_person || '',
            mobile: customer.mobile || '',
            email: customer.email || '',
            bin_vat_number: customer.bin_vat_number || '',
            payment_type: customer.payment_type || '',
            payment_currency: customer.payment_currency || 'BDT',
            payment_terms: customer.payment_terms || '',
            address: customer.address || '',
            shipping_address: customer.shipping_address || customer.delivery_address || '',
            notes: customer.notes || '',
        });
    }, [customerQuery.data]);

    const updateCustomerMutation = useMutation({
        mutationFn: () => updateCustomer(customerId, form),
        onSuccess: () => {
            window.location.href = '/dashboard/customers?updated=1';
        },
        onError: (err) => {
            setError(err.message || 'Failed to update customer.');
        },
    });

    const onFieldChange = (event) => {
        const { name, value } = event.target;
        setForm((current) => ({ ...current, [name]: value }));
    };

    const onSubmit = (event) => {
        event.preventDefault();
        setError('');
        updateCustomerMutation.mutate();
    };

    const isLoading = customerQuery.isLoading || customerQuery.isFetching;
    const displayError = error || customerQuery.error?.message || '';

    return (
        <div className="mx-auto max-w-7xl space-y-6">
            <section className="card bg-base-100 shadow-xl">
                <div className="card-body">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <h1 className="text-3xl font-extrabold">Edit Customer</h1>
                            <p className="mt-2 text-sm text-base-content/70">Update customer contact, address, and billing details.</p>
                        </div>
                        <div className="flex gap-2">
                            <Link href="/dashboard/customers" className="btn btn-outline">Back</Link>
                            <Link href={`/dashboard/customers/${customerId}`} className="btn btn-ghost">View</Link>
                        </div>
                    </div>
                </div>
            </section>
            <section className="card bg-base-100 shadow-xl">
                <div className="card-body">
                    {isLoading ? <p className="text-sm text-base-content/70">Loading customer...</p> : null}
                    {displayError ? <div className="alert alert-error mb-4 py-2 text-sm">{displayError}</div> : null}
                    {!isLoading && !customerQuery.error ? (
                        <CustomerForm form={form} onFieldChange={onFieldChange} onSubmit={onSubmit} isSaving={updateCustomerMutation.isPending} submitLabel="Save Changes" />
                    ) : null}
                </div>
            </section>
        </div>
    );
}

export default EditCustomerPage;
