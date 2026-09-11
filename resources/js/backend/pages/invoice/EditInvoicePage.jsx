import React, { useEffect, useState } from 'react';
import { usePage } from '@inertiajs/react';
import { useMutation, useQuery } from '@tanstack/react-query';
import Link from '@/shared/CachedLink';
import { fetchInvoice, updateInvoice } from './api/invoiceApi';
import { EMPTY_FORM, InvoiceForm, generateInvoiceNumber, normalizePayload } from './CreateInvoicePage';

function EditInvoicePage() {
    const { invoiceId } = usePage().props;
    const [error, setError] = useState('');
    const [form, setForm] = useState(EMPTY_FORM);
    const [proformaSearch, setProformaSearch] = useState('');
    const [selectedProformaLabel, setSelectedProformaLabel] = useState('');
    const invoiceQuery = useQuery({
        queryKey: ['invoice', invoiceId],
        queryFn: () => fetchInvoice(invoiceId),
        enabled: Boolean(invoiceId),
        retry: false,
        refetchOnWindowFocus: false,
    });

    useEffect(() => {
        const invoice = invoiceQuery.data?.data;
        if (!invoice) return;

        setForm({
            customer_id: String(invoice.customer_id || ''),
            proforma_invoice_id: String(invoice.proforma_invoice_id || ''),
            invoice_number: invoice.invoice_number || '',
            lc_no: invoice.lc_no || '',
            lc_submission_date: invoice.lc_submission_date || '',
            document_type: invoice.document_type || 'invoice',
            invoice_date: invoice.invoice_date || '',
            currency: invoice.currency || 'BDT',
            payment_type: invoice.payment_type || '',
            conversion_rate: invoice.conversion_rate ?? '',
            total_amount: String(invoice.total_amount ?? '0'),
            amount_in_words: invoice.amount_in_words || '',
            payment_status: invoice.payment_status || 'unpaid',
            status: invoice.status || 'draft',
        });

        if (invoice.proforma_invoice) {
            const label = `${invoice.proforma_invoice.pi_number || `PI #${invoice.proforma_invoice.id}`} · ${invoice.proforma_invoice.customer?.name || invoice.customer?.name || 'No customer'} · ${invoice.proforma_invoice.grand_total ?? invoice.proforma_invoice.total_amount ?? '0'}`;
            setProformaSearch(label);
            setSelectedProformaLabel(label);
        } else {
            setProformaSearch('');
            setSelectedProformaLabel('');
        }
    }, [invoiceQuery.data]);

    const updateMutation = useMutation({
        mutationFn: () => updateInvoice(invoiceId, normalizePayload(form)),
        onSuccess: () => {
            window.location.href = '/dashboard/invoice?updated=1';
        },
        onError: (err) => setError(err.message || 'Failed to update invoice.'),
    });

    const onFieldChange = (event) => {
        const { name, value } = event.target;
        setForm((current) => ({ ...current, [name]: value }));
    };

    const onProformaSearchChange = (event) => {
        setProformaSearch(event.target.value);
        setSelectedProformaLabel('');
        setForm((current) => ({ ...current, proforma_invoice_id: '' }));
    };

    const onSelectProformaInvoice = (proformaInvoice) => {
        const label = `${proformaInvoice.pi_number || `PI #${proformaInvoice.id}`} · ${proformaInvoice.customer?.name || 'No customer'} · ${proformaInvoice.grand_total ?? proformaInvoice.total_amount ?? '0'}`;

        setProformaSearch(label);
        setSelectedProformaLabel(label);
        setForm((current) => ({
            ...current,
            proforma_invoice_id: String(proformaInvoice.id || ''),
            customer_id: String(proformaInvoice.customer_id || proformaInvoice.customer?.id || current.customer_id || ''),
            currency: proformaInvoice.currency || current.currency,
            payment_type: proformaInvoice.payment_type || current.payment_type,
            total_amount: String(proformaInvoice.grand_total ?? proformaInvoice.total_amount ?? current.total_amount ?? '0'),
        }));
    };

    const onClearProformaInvoice = () => {
        setProformaSearch('');
        setSelectedProformaLabel('');
        setForm((current) => ({ ...current, proforma_invoice_id: '' }));
    };

    const onGenerateInvoiceNumber = () => {
        setForm((current) => ({ ...current, invoice_number: generateInvoiceNumber() }));
    };

    const onSubmit = (event) => {
        event.preventDefault();
        setError('');
        updateMutation.mutate();
    };

    const isLoading = invoiceQuery.isLoading || invoiceQuery.isFetching;
    const displayError = error || invoiceQuery.error?.message || '';

    return (
        <div className="mx-auto max-w-7xl space-y-6">
            <section className="card bg-base-100 shadow-xl">
                <div className="card-body">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <h1 className="text-3xl font-extrabold">Edit Invoice</h1>
                            <p className="mt-2 text-sm text-base-content/70">Update invoice totals, status, and payment details.</p>
                        </div>
                        <div className="flex gap-2">
                            <Link href="/dashboard/invoice" className="btn btn-outline">Back</Link>
                            <Link href={`/dashboard/invoice/${invoiceId}`} className="btn btn-ghost">View</Link>
                        </div>
                    </div>
                </div>
            </section>
            <section className="card bg-base-100 shadow-xl">
                <div className="card-body">
                    {isLoading ? <p className="text-sm text-base-content/70">Loading invoice...</p> : null}
                    {displayError ? <div className="alert alert-error mb-4 py-2 text-sm">{displayError}</div> : null}
                    {!isLoading && !invoiceQuery.error ? (
                        <InvoiceForm
                            form={form}
                            onFieldChange={onFieldChange}
                            onSubmit={onSubmit}
                            isSaving={updateMutation.isPending}
                            submitLabel="Save Changes"
                            onGenerateInvoiceNumber={onGenerateInvoiceNumber}
                            proformaSearch={proformaSearch}
                            selectedProformaLabel={selectedProformaLabel}
                            onProformaSearchChange={onProformaSearchChange}
                            onSelectProformaInvoice={onSelectProformaInvoice}
                            onClearProformaInvoice={onClearProformaInvoice}
                        />
                    ) : null}
                </div>
            </section>
        </div>
    );
}

export default EditInvoicePage;
