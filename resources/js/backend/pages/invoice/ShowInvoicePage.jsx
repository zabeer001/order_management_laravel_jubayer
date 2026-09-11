import React from 'react';
import { usePage } from '@inertiajs/react';
import { useQuery } from '@tanstack/react-query';
import Link from '@/shared/CachedLink';
import { formatAmount } from '@/shared/numberFormat';
import { CompactDetailRow as DetailStat, CompactTextBlock } from '@/backend/shared/CompactDetails';
import RichTextViewer from '@/backend/shared/RichTextViewer';
import { fetchInvoice } from './api/invoiceApi';

function ShowInvoicePage() {
    const { invoiceId } = usePage().props;
    const invoiceQuery = useQuery({
        queryKey: ['invoice', invoiceId],
        queryFn: () => fetchInvoice(invoiceId),
        enabled: Boolean(invoiceId),
        retry: false,
        refetchOnWindowFocus: false,
    });

    const invoice = invoiceQuery.data?.data || null;
    const isLoading = invoiceQuery.isLoading || invoiceQuery.isFetching;
    const error = invoiceQuery.error?.message || '';
    const proformaInvoice = invoice?.proforma_invoice || null;
    const piCurrency = proformaInvoice?.currency || invoice?.currency || 'BDT';
    const customer = invoice?.customer || proformaInvoice?.customer || null;

    return (
        <div className="mx-auto max-w-7xl space-y-6">
            <section className="card bg-base-100 shadow-xl">
                <div className="card-body">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <h1 className="text-3xl font-extrabold">Invoice Details</h1>
                            <p className="mt-2 text-sm text-base-content/70">Review invoice totals, customer, and payment status.</p>
                        </div>
                        <div className="flex gap-2">
                            <Link href="/dashboard/invoice" className="btn btn-outline">Back</Link>
                            <Link href={`/dashboard/invoice/${invoiceId}/edit`} className="btn btn-info btn-outline">Edit</Link>
                        </div>
                    </div>
                </div>
            </section>

            <section className="card bg-base-100 shadow-xl">
                <div className="card-body">
                    {isLoading ? <p className="text-sm text-base-content/70">Loading invoice...</p> : null}
                    {error ? <div className="alert alert-error py-2 text-sm">{error}</div> : null}
                    {!isLoading && !error && invoice ? (
                        <div className="grid gap-4 md:grid-cols-2">
                            <DetailStat title="Invoice Number" value={invoice.invoice_number} />
                            <DetailStat title="Status" value={invoice.status} />
                            <DetailStat title="Customer" value={invoice.customer?.name} />
                            <DetailStat title="Payment Status" value={invoice.payment_status} />
                            <DetailStat title="Invoice Date" value={invoice.invoice_date} />
                            <DetailStat title="LC No." value={invoice.lc_no} />
                            <DetailStat title="LC Submission Date" value={invoice.lc_submission_date} />
                            <DetailStat title="Currency" value={invoice.currency} />
                            <DetailStat title="Total" value={formatAmount(invoice.total_amount, invoice.currency)} />
                            <DetailStat title="Paid" value={formatAmount(invoice.paid_total, invoice.currency)} />
                            <DetailStat title="Due" value={formatAmount(invoice.due_total, invoice.currency)} />
                            <div className="rounded-box border border-base-300 bg-base-200/60 p-3 md:col-span-2">
                                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                                    <p className="text-sm font-semibold text-base-content/80">Proforma Invoice</p>
                                   
                                </div>
                                <div className="grid gap-x-6 gap-y-2 md:grid-cols-2">
                                    <DetailStat title="PI Code" value={proformaInvoice?.pi_number} />
                                    <DetailStat title="PI Status" value={proformaInvoice?.status} />
                                    <DetailStat title="PI Customer" value={proformaInvoice?.customer?.name || invoice.customer?.name} />
                                    <DetailStat title="PI Date" value={proformaInvoice?.pi_date} />
                                    <DetailStat title="PI Expire Date" value={proformaInvoice?.pi_expire_date} />
                                    <DetailStat title="Payment Type" value={proformaInvoice?.payment_type} />
                                    <DetailStat title="PI Currency" value={proformaInvoice?.currency} />
                                    <DetailStat title="PI Grand Total" value={proformaInvoice ? formatAmount(proformaInvoice.grand_total, piCurrency) : '-'} />
                                </div>
                            </div>
                            <CompactTextBlock title="Total Amount in Words" value={invoice.amount_in_words} className="md:col-span-2" />
                            <div className="rounded-lg border border-base-300 bg-base-100 p-3 md:col-span-2">
                                <p className="text-sm font-semibold text-base-content/80">Payment Terms</p>
                                <RichTextViewer value={customer?.payment_terms} />
                            </div>
                            <CompactTextBlock title="Remarks" value={customer?.notes} className="md:col-span-2" />
                        </div>
                    ) : null}
                </div>
            </section>
        </div>
    );
}

export default ShowInvoicePage;
