import React, { useEffect, useState } from 'react';
import { usePage } from '@inertiajs/react';
import { useMutation, useQuery } from '@tanstack/react-query';
import Link from '@/shared/CachedLink';
import { roundGlobalNumber } from '@/shared/numberFormat';
import { fetchProformaInvoice, updateProformaInvoice } from './api/proformaInvoiceApi';
import { EMPTY_FORM, ProformaInvoiceForm, generatePiNumber, normalizePayload } from './CreateProformaInvoicePage';

function EditProformaInvoicePage() {
    const { proformaInvoiceId } = usePage().props;
    const [error, setError] = useState('');
    const [form, setForm] = useState(EMPTY_FORM);
    const proformaInvoiceQuery = useQuery({
        queryKey: ['proforma-invoice', proformaInvoiceId],
        queryFn: () => fetchProformaInvoice(proformaInvoiceId),
        enabled: Boolean(proformaInvoiceId),
        retry: false,
        refetchOnWindowFocus: false,
    });

    useEffect(() => {
        const proformaInvoice = proformaInvoiceQuery.data?.data;
        if (!proformaInvoice) return;
        const availableOrders = Array.isArray(proformaInvoice.orders) && proformaInvoice.orders.length
            ? proformaInvoice.orders
            : [proformaInvoice.order].filter(Boolean);
        const primaryOrder = availableOrders.find((order) => Number(order.id) === Number(proformaInvoice.order_id)) || availableOrders[0] || null;
        const selectedOrders = primaryOrder ? [primaryOrder] : [];

        setForm({
            order_id: String(proformaInvoice.order_id || ''),
            order_ids: primaryOrder ? [String(primaryOrder.id)] : [],
            selected_orders: selectedOrders,
            customer_id: String(proformaInvoice.customer_id || ''),
            pi_number: proformaInvoice.pi_number || '',
            pi_date: proformaInvoice.pi_date || '',
            pi_expire_date: proformaInvoice.pi_expire_date || '',
            delivery_date: proformaInvoice.delivery_date || primaryOrder?.delivery_date || '',
            currency: proformaInvoice.currency || 'BDT',
            payment_type: proformaInvoice.payment_type || primaryOrder?.customer?.payment_type || '',
            brand: proformaInvoice.brand || '',
            coordinator: proformaInvoice.coordinator || '',
            shipment_method: proformaInvoice.shipment_method || '',
            shipping_terms: proformaInvoice.shipping_terms || '',
            country_of_origin: proformaInvoice.country_of_origin || '',
            conversion_rate: proformaInvoice.conversion_rate ?? '',
            subtotal: String(roundGlobalNumber(proformaInvoice.subtotal)),
            bank_document_charge: String(roundGlobalNumber(proformaInvoice.bank_document_charge)),
            freight_courier_charge: String(roundGlobalNumber(proformaInvoice.freight_courier_charge)),
            grand_total: String(roundGlobalNumber(proformaInvoice.grand_total)),
            total_weight: String(proformaInvoice.total_weight ?? '0'),
            amount_in_words: proformaInvoice.amount_in_words || '',
            status: proformaInvoice.status || 'draft',
        });
    }, [proformaInvoiceQuery.data]);

    const updateMutation = useMutation({
        mutationFn: () => updateProformaInvoice(proformaInvoiceId, normalizePayload(form)),
        onSuccess: () => {
            window.location.href = '/dashboard/proforma-invoices?updated=1';
        },
        onError: (err) => setError(err.message || 'Failed to update proforma invoice.'),
    });

    const onFieldChange = (event) => {
        const { name, value } = event.target;
        setForm((current) => ({ ...current, [name]: value }));
    };

    const onGeneratePiNumber = () => {
        setForm((current) => ({ ...current, pi_number: generatePiNumber() }));
    };

    const onSubmit = (event) => {
        event.preventDefault();
        setError('');

        if (form.selected_orders.length !== 1) {
            setError('Please select one order before saving the proforma invoice.');
            return;
        }

        updateMutation.mutate();
    };

    const isLoading = proformaInvoiceQuery.isLoading || proformaInvoiceQuery.isFetching;
    const displayError = error || proformaInvoiceQuery.error?.message || '';

    return (
        <div className="mx-auto max-w-7xl space-y-6">
            <section className="card bg-base-100 shadow-xl">
                <div className="card-body">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <h1 className="text-3xl font-extrabold">Edit Proforma Invoice</h1>
                            <p className="mt-2 text-sm text-base-content/70">Update PI details, totals, and terms.</p>
                        </div>
                        <div className="flex gap-2">
                            <Link href="/dashboard/proforma-invoices" className="btn btn-outline">Back</Link>
                            <Link href={`/dashboard/proforma-invoices/${proformaInvoiceId}`} className="btn btn-ghost">View</Link>
                        </div>
                    </div>
                </div>
            </section>
            <section className="card bg-base-100 shadow-xl">
                <div className="card-body">
                    {isLoading ? <p className="text-sm text-base-content/70">Loading proforma invoice...</p> : null}
                    {displayError ? <div className="alert alert-error mb-4 py-2 text-sm">{displayError}</div> : null}
                    {!isLoading && !proformaInvoiceQuery.error ? (
                        <ProformaInvoiceForm
                            form={form}
                            onFieldChange={onFieldChange}
                            onSubmit={onSubmit}
                            isSaving={updateMutation.isPending}
                            submitLabel="Save Changes"
                            onGeneratePiNumber={onGeneratePiNumber}
                            lockOrderFields
                        />
                    ) : null}
                </div>
            </section>
        </div>
    );
}

export default EditProformaInvoicePage;
