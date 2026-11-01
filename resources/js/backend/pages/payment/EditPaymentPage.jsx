import React, { useEffect, useState } from 'react';
import { usePage } from '@inertiajs/react';
import { useMutation, useQuery } from '@tanstack/react-query';
import Link from '@/shared/CachedLink';
import { fetchPayment, updatePayment } from './api/paymentApi';
import { EMPTY_FORM, invoiceDueAmount, normalizePayload, PaymentForm } from './CreatePaymentPage';

function EditPaymentPage() {
    const { paymentId } = usePage().props;
    const [error, setError] = useState('');
    const [form, setForm] = useState(EMPTY_FORM);
    const [selectedInvoice, setSelectedInvoice] = useState(null);
    const [selectedProformaInvoice, setSelectedProformaInvoice] = useState(null);
    const paymentQuery = useQuery({
        queryKey: ['payment', paymentId],
        queryFn: () => fetchPayment(paymentId),
        enabled: Boolean(paymentId),
        retry: false,
        refetchOnWindowFocus: false,
    });

    useEffect(() => {
        const payment = paymentQuery.data?.data;
        if (!payment) return;

        setSelectedInvoice(payment.invoice || null);
        setSelectedProformaInvoice(payment.proforma_invoice || null);
        setForm({
            invoice_id: String(payment.invoice_id || ''),
            proforma_invoice_id: String(payment.proforma_invoice_id || ''),
            payment_date: payment.payment_date || '',
            paid_amount: String(payment.paid_amount ?? '0'),
            amount_in_words: payment.amount_in_words || '',
            payment_method: payment.payment_method || '',
            reference_number: payment.reference_number || '',
            payment_note: payment.payment_note || '',
        });
    }, [paymentQuery.data]);

    const updateMutation = useMutation({
        mutationFn: () => updatePayment(paymentId, normalizePayload(form)),
        onSuccess: () => {
            window.location.href = '/dashboard/payments?updated=1';
        },
        onError: (err) => setError(err.message || 'Failed to update payment.'),
    });

    const onFieldChange = (event) => {
        const { name, value } = event.target;
        setForm((current) => ({ ...current, [name]: value }));
    };

    const onSelectCustomer = (customer) => {
        setSelectedInvoice(null);
        setSelectedProformaInvoice(null);
        setForm((current) => ({
            ...current,
            invoice_id: '',
            proforma_invoice_id: '',
            paid_amount: '0',
            payment_method: customer?.payment_type || '',
        }));
    };

    const onSelectProformaInvoice = (proformaInvoice) => {
        setSelectedProformaInvoice(proformaInvoice);
        setForm((current) => ({
            ...current,
            proforma_invoice_id: String(proformaInvoice?.id || ''),
            paid_amount: String(Number(proformaInvoice?.due_total ?? proformaInvoice?.grand_total ?? 0)),
        }));
    };

    const onSelectInvoice = (invoice) => {
        setSelectedInvoice(invoice);
        setForm((current) => ({
            ...current,
            invoice_id: String(invoice.id || ''),
            paid_amount: invoiceDueAmount(invoice),
        }));
    };

    const onClearInvoice = () => {
        setSelectedInvoice(null);
        setForm((current) => ({
            ...current,
            invoice_id: '',
            paid_amount: String(Number(selectedProformaInvoice?.due_total ?? selectedProformaInvoice?.grand_total ?? 0)),
        }));
    };

    const onSubmit = (event) => {
        event.preventDefault();
        setError('');
        updateMutation.mutate();
    };

    const isLoading = paymentQuery.isLoading || paymentQuery.isFetching;
    const displayError = error || paymentQuery.error?.message || '';

    return (
        <div className="mx-auto max-w-7xl space-y-6">
            <section className="card bg-base-100 shadow-xl">
                <div className="card-body">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <h1 className="text-3xl font-extrabold">Edit Payment</h1>
                            <p className="mt-2 text-sm text-base-content/70">Update payment amount, method, and reference details.</p>
                        </div>
                        <div className="flex gap-2">
                            <Link href="/dashboard/payments" className="btn btn-outline">Back</Link>
                            <Link href={`/dashboard/payments/${paymentId}`} className="btn btn-ghost">View</Link>
                        </div>
                    </div>
                </div>
            </section>
            <section className="card bg-base-100 shadow-xl">
                <div className="card-body">
                    {isLoading ? <p className="text-sm text-base-content/70">Loading payment...</p> : null}
                    {displayError ? <div className="alert alert-error mb-4 py-2 text-sm">{displayError}</div> : null}
                    {!isLoading && !paymentQuery.error ? (
                        <PaymentForm
                            form={form}
                            onFieldChange={onFieldChange}
                            onSubmit={onSubmit}
                            isSaving={updateMutation.isPending}
                            submitLabel="Save Changes"
                            selectedInvoice={selectedInvoice}
                            selectedProformaInvoice={selectedProformaInvoice}
                            onSelectCustomer={onSelectCustomer}
                            onSelectProformaInvoice={onSelectProformaInvoice}
                            onSelectInvoice={onSelectInvoice}
                            onClearInvoice={onClearInvoice}
                        />
                    ) : null}
                </div>
            </section>
        </div>
    );
}

export default EditPaymentPage;
