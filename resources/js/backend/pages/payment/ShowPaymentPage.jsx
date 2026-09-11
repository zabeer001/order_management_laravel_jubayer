import React from 'react';
import { usePage } from '@inertiajs/react';
import { useQuery } from '@tanstack/react-query';
import Link from '@/shared/CachedLink';
import { formatAmount } from '@/shared/numberFormat';
import { CompactDetailRow as DetailStat, CompactTextBlock } from '@/backend/shared/CompactDetails';
import RichTextViewer from '@/backend/shared/RichTextViewer';
import { fetchPayment } from './api/paymentApi';

function ShowPaymentPage() {
    const { paymentId } = usePage().props;
    const paymentQuery = useQuery({
        queryKey: ['payment', paymentId],
        queryFn: () => fetchPayment(paymentId),
        enabled: Boolean(paymentId),
        retry: false,
        refetchOnWindowFocus: false,
    });

    const payment = paymentQuery.data?.data || null;
    const isLoading = paymentQuery.isLoading || paymentQuery.isFetching;
    const error = paymentQuery.error?.message || '';
    const currency = payment?.invoice?.currency || payment?.proforma_invoice?.currency || '';
    const customer = payment?.invoice?.customer || payment?.proforma_invoice?.customer || null;

    return (
        <div className="mx-auto max-w-7xl space-y-6">
            <section className="card bg-base-100 shadow-xl">
                <div className="card-body">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <h1 className="text-3xl font-extrabold">Payment Details</h1>
                            <p className="mt-2 text-sm text-base-content/70">Review invoice payment amount, method, and reference.</p>
                        </div>
                        <div className="flex gap-2">
                            <Link href="/dashboard/payments" className="btn btn-outline">Back</Link>
                            <Link href={`/dashboard/payments/${paymentId}/edit`} className="btn btn-info btn-outline">Edit</Link>
                        </div>
                    </div>
                </div>
            </section>

            <section className="card bg-base-100 shadow-xl">
                <div className="card-body">
                    {isLoading ? <p className="text-sm text-base-content/70">Loading payment...</p> : null}
                    {error ? <div className="alert alert-error py-2 text-sm">{error}</div> : null}
                    {!isLoading && !error && payment ? (
                        <div className="grid gap-4 md:grid-cols-2">
                            <DetailStat title="Invoice" value={payment.invoice?.invoice_number} />
                            <DetailStat title="Customer" value={customer?.name} />
                            <DetailStat title="Payment Date" value={payment.payment_date} />
                            <DetailStat title="Paid Amount" value={formatAmount(payment.paid_amount, currency)} />
                            <DetailStat title="Payment Method" value={payment.payment_method} />
                            <DetailStat title="Reference Number" value={payment.reference_number} />
                            <CompactTextBlock title="Total Amount in Words" value={payment.amount_in_words} className="md:col-span-2" />
                            <CompactTextBlock title="Payment Note" value={payment.payment_note} className="md:col-span-2" />
                            <div className="rounded-lg border border-base-300 bg-base-100 p-3 md:col-span-2">
                                <p className="text-xs font-semibold uppercase tracking-wide text-base-content/60">Customer Terms & Conditions</p>
                                <div className="mt-1 text-sm font-semibold">
                                    <RichTextViewer value={customer?.payment_terms} />
                                </div>
                            </div>
                        </div>
                    ) : null}
                </div>
            </section>
        </div>
    );
}

export default ShowPaymentPage;
