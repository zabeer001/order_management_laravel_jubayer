import React from 'react';
import { usePage } from '@inertiajs/react';
import { useQuery } from '@tanstack/react-query';
import Link from '@/shared/CachedLink';
import RichTextViewer from '@/backend/shared/RichTextViewer';
import { CompactDetailRow as DetailStat, CompactTextBlock } from '@/backend/shared/CompactDetails';
import { fetchCustomer } from './api/customerApi';
import { formatDate, formatMoney, titleize } from '../order/orderShow/_utils/orderShowFormatters';

function ShowCustomerPage() {
    const { customerId } = usePage().props;
    const customerQuery = useQuery({
        queryKey: ['customer', customerId],
        queryFn: () => fetchCustomer(customerId),
        enabled: Boolean(customerId),
        retry: false,
        refetchOnWindowFocus: false,
    });

    const customer = customerQuery.data?.data || null;
    const invoices = Array.isArray(customer?.invoices) ? customer.invoices : [];
    const dueCurrency = invoices.find((invoice) => invoice.currency)?.currency || customer?.payment_currency || 'BDT';
    const isLoading = customerQuery.isLoading || customerQuery.isFetching;
    const error = customerQuery.error?.message || '';

    return (
        <div className="mx-auto max-w-7xl space-y-6">
            <section className="card bg-base-100 shadow-xl">
                <div className="card-body">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <h1 className="text-3xl font-extrabold">Customer Details</h1>
                            <p className="mt-2 text-sm text-base-content/70">Review customer contact and activity details.</p>
                        </div>
                        <div className="flex gap-2">
                            <Link href="/dashboard/customers" className="btn btn-outline">Back</Link>
                            <Link href={`/dashboard/customers/${customerId}/edit`} className="btn btn-info btn-outline">Edit</Link>
                        </div>
                    </div>
                </div>
            </section>

            <section className="card bg-base-100 shadow-xl">
                <div className="card-body">
                    {isLoading ? <p className="text-sm text-base-content/70">Loading customer...</p> : null}
                    {error ? <div className="alert alert-error py-2 text-sm">{error}</div> : null}
                    {!isLoading && !error && customer ? (
                        <div className="grid gap-4 md:grid-cols-2">
                            <DetailStat title="Name" value={customer.name} />
                            <DetailStat title="Attention Person" value={customer.contact_person} />
                            <DetailStat title="Mobile" value={customer.mobile} />
                            <DetailStat title="Email" value={customer.email} />
                            <DetailStat title="BIN/VAT Number" value={customer.bin_vat_number} />
                            <DetailStat title="Payment Type" value={titleize(customer.payment_type)} />
                            <DetailStat title="Payment Currency" value={customer.payment_currency} />
                            <DetailStat title="Orders" value={customer.orders_count || 0} />
                            <DetailStat title="Invoices" value={customer.invoices_count || 0} />
                            <DetailStat title="Delivery Challans" value={customer.delivery_challans_count || 0} />
                            <DetailStat title="Total Invoice Amount" value={formatMoney(customer.invoice_total_amount || 0, dueCurrency)} />
                            <DetailStat title="Total Payments" value={formatMoney(customer.payment_total_amount || 0, dueCurrency)} />
                            <DetailStat title="Due Amount" value={formatMoney(customer.due_amount || 0, dueCurrency)} />
                            <CompactTextBlock title="Billing Address" value={customer.address} className="md:col-span-2" />
                            <CompactTextBlock title="Shipping Address" value={customer.shipping_address || customer.delivery_address} className="md:col-span-2" />
                            <CompactTextBlock title="Payment Terms" className="md:col-span-2">
                                <RichTextViewer value={customer.payment_terms} />
                            </CompactTextBlock>
                            <CompactTextBlock title="Remarks" value={customer.notes} className="md:col-span-2" />
                            <div className="rounded-box border border-base-300 bg-base-200/60 p-3 md:col-span-2">
                                <p className="text-sm font-semibold text-base-content/60">Invoices and Payments</p>
                                <div className="mt-2 overflow-x-auto">
                                    <table className="table table-sm">
                                        <thead>
                                            <tr>
                                                <th>Invoice</th>
                                                <th>Invoice Date</th>
                                                <th className="text-right">Invoice Amount</th>
                                                <th>Payments</th>
                                                <th className="text-right">Due Amount</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {invoices.length ? (
                                                invoices.map((invoice) => (
                                                    <tr key={invoice.id}>
                                                        <td className="font-medium">{invoice.invoice_number || `Invoice #${invoice.id}`}</td>
                                                        <td>{formatDate(invoice.invoice_date)}</td>
                                                        <td className="text-right">{formatMoney(invoice.total_amount, invoice.currency || dueCurrency)}</td>
                                                        <td>{invoice.payments_count || 0} ({formatMoney(invoice.payment_total_amount, invoice.currency || dueCurrency)})</td>
                                                        <td className="text-right">{formatMoney(invoice.due_amount, invoice.currency || dueCurrency)}</td>
                                                    </tr>
                                                ))
                                            ) : (
                                                <tr>
                                                    <td colSpan={5} className="py-4 text-center text-base-content/60">No invoices found.</td>
                                                </tr>
                                            )}
                                        </tbody>
                                        {invoices.length ? (
                                            <tfoot>
                                                <tr>
                                                    <th colSpan={4}>Total Due</th>
                                                    <th className="text-right">{formatMoney(customer.due_amount || 0, dueCurrency)}</th>
                                                </tr>
                                            </tfoot>
                                        ) : null}
                                    </table>
                                </div>
                            </div>
                        </div>
                    ) : null}
                </div>
            </section>
        </div>
    );
}

export default ShowCustomerPage;
