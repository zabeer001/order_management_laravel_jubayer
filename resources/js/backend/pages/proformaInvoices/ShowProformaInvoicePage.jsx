import React, { useMemo, useState } from 'react';
import { usePage } from '@inertiajs/react';
import { useQuery } from '@tanstack/react-query';
import Link from '@/shared/CachedLink';
import { CompactDetailRow as DetailStat, CompactTextBlock } from '@/backend/shared/CompactDetails';
import RichTextViewer from '@/backend/shared/RichTextViewer';
import { calculateOrdersTotalWeight, formatWeightInKilograms } from '@/backend/shared/proformaInvoiceWeight';
import { orderTotalAmount, ordersTotalAmount } from '@/backend/shared/proformaInvoiceAmount';
import { fetchProformaInvoice } from './api/proformaInvoiceApi';
import AddInvoiceModal from '../order/orderShow/_components/AddInvoiceModal';
import InvoiceDetailsModal from '../order/orderShow/_components/InvoiceDetailsModal';
import { formatAmount, formatQuantity } from '@/shared/numberFormat';

function formatMoney(value, currency = 'BDT') {
    return formatAmount(value, currency || 'BDT');
}

function CustomerInfo({ customer }) {
    const rows = [
        ['Name', customer?.name],
        ['Contact Person', customer?.contact_person],
        ['Mobile', customer?.mobile],
        ['Email', customer?.email],
        ['BIN/VAT', customer?.bin_vat_number],
        ['Payment Type', customer?.payment_type],
        ['Payment Currency', customer?.payment_currency],
        ['Billing Address', customer?.address],
        ['Shipping Address', customer?.shipping_address || customer?.delivery_address],
    ];

    return (
        <div className="rounded-box border border-base-300 bg-base-200/60 p-3 md:col-span-2">
            <p className="text-sm font-semibold text-base-content/60">Customer Information</p>
            <div className="mt-2 grid gap-x-6 gap-y-2 md:grid-cols-2">
                {rows.map(([label, value]) => (
                    <DetailStat key={label} title={label} value={value} />
                ))}
            </div>
            <div className="mt-3 border-t border-base-300 pt-3">
                <p className="text-sm font-semibold text-base-content/60">Payment Terms</p>
                <RichTextViewer value={customer?.payment_terms} />
            </div>
            <div className="mt-3 border-t border-base-300 pt-3">
                <p className="text-sm font-semibold text-base-content/60">Remarks</p>
                <p className="mt-1 whitespace-pre-wrap text-sm">{customer?.notes || '-'}</p>
            </div>
        </div>
    );
}

function ShowProformaInvoicePage() {
    const { proformaInvoiceId } = usePage().props;
    const [isAddInvoiceOpen, setIsAddInvoiceOpen] = useState(false);
    const [selectedInvoice, setSelectedInvoice] = useState(null);
    const proformaInvoiceQuery = useQuery({
        queryKey: ['proforma-invoice', proformaInvoiceId],
        queryFn: () => fetchProformaInvoice(proformaInvoiceId),
        enabled: Boolean(proformaInvoiceId),
        retry: false,
        refetchOnWindowFocus: false,
    });

    const proformaInvoice = proformaInvoiceQuery.data?.data || null;
    const isLoading = proformaInvoiceQuery.isLoading || proformaInvoiceQuery.isFetching;
    const error = proformaInvoiceQuery.error?.message || '';
    const orders = proformaInvoice
        ? (Array.isArray(proformaInvoice.orders) && proformaInvoice.orders.length ? proformaInvoice.orders : [proformaInvoice.order].filter(Boolean))
        : [];
    const primaryOrder = orders.find((order) => Number(order.id) === Number(proformaInvoice?.order_id)) || orders[0] || null;
    const customer = primaryOrder?.customer || proformaInvoice?.customer || null;

    const firstItem = (order) => Array.isArray(order.items) && order.items.length ? order.items[0] : null;
    const itemLabel = (item) => {
        if (!item) return '-';

        return item.item_name || item.description || `Item #${item.id}`;
    };
    const totalOrderAmount = ordersTotalAmount(orders);
    const totalWeight = calculateOrdersTotalWeight(orders);
    const invoices = useMemo(() => (
        Array.isArray(proformaInvoice?.invoices)
            ? proformaInvoice.invoices.map((invoice) => ({
                ...invoice,
                linked_orders: Array.isArray(invoice.orders) ? invoice.orders : [],
            }))
            : []
    ), [proformaInvoice]);
    const payments = Array.isArray(proformaInvoice?.payments) ? proformaInvoice.payments : [];
    const totalPaidAmount = payments.reduce((total, payment) => total + Number(payment.paid_amount || 0), 0);
    const invoiceHostOrder = primaryOrder || orders[0] || null;
    const selectedInvoiceOrder = selectedInvoice?.linked_orders?.[0] || invoiceHostOrder;
    const piQueryKey = ['proforma-invoice', proformaInvoiceId];

    return (
        <div className="mx-auto max-w-7xl space-y-6">
            <section className="card bg-base-100 shadow-xl">
                <div className="card-body">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <h1 className="text-3xl font-extrabold">Proforma Invoice Details</h1>
                            <p className="mt-2 text-sm text-base-content/70">Review PI totals, order links, and customer payment details.</p>
                        </div>
                        <div className="flex gap-2">
                            <Link href="/dashboard/proforma-invoices" className="btn btn-outline">Back</Link>
                            <Link href={`/dashboard/proforma-invoices/${proformaInvoiceId}/edit`} className="btn btn-info btn-outline">Edit</Link>
                        </div>
                    </div>
                </div>
            </section>

            <section className="card bg-base-100 shadow-xl">
                <div className="card-body">
                    {isLoading ? <p className="text-sm text-base-content/70">Loading proforma invoice...</p> : null}
                    {error ? <div className="alert alert-error py-2 text-sm">{error}</div> : null}
                    {!isLoading && !error && proformaInvoice ? (
                        <div className="grid gap-4 md:grid-cols-2">
                            <DetailStat title="PI Number" value={proformaInvoice.pi_number} />
                            <DetailStat title="Status" value={proformaInvoice.status} />
                            <DetailStat title="Customer" value={customer?.name} />
                            <DetailStat title="Issue Date" value={proformaInvoice.pi_date} />
                            <DetailStat title="Delivery Date" value={proformaInvoice.delivery_date || primaryOrder?.delivery_date} />
                            <DetailStat title="PI Expire Date" value={proformaInvoice.pi_expire_date} />
                            <DetailStat title="Brand" value={proformaInvoice.brand} />
                            <DetailStat title="Coordinator" value={proformaInvoice.coordinator} />
                            <DetailStat title="Shipment Method" value={proformaInvoice.shipment_method} />
                            <DetailStat title="Shipping Terms" value={proformaInvoice.shipping_terms} />
                            <DetailStat title="Country Of Origin" value={proformaInvoice.country_of_origin} />
                            <DetailStat title="Currency" value={proformaInvoice.currency} />
                            <DetailStat title="Total Weight" value={formatWeightInKilograms(totalWeight)} />
                            <DetailStat title="Subtotal" value={formatMoney(proformaInvoice.subtotal, proformaInvoice.currency)} />
                            <DetailStat title="Grand Total" value={formatAmount(proformaInvoice.grand_total, proformaInvoice.currency)} />
                            <DetailStat title="Paid Total" value={formatMoney(proformaInvoice.paid_total, proformaInvoice.currency)} />
                            <DetailStat title="Due Total" value={formatMoney(proformaInvoice.due_total, proformaInvoice.currency)} />
                            <CustomerInfo customer={customer} />
                            <div className="rounded-box border border-base-300 bg-base-200/60 p-3 md:col-span-2">
                                <p className="text-sm font-semibold text-base-content/60">Orders</p>
                                <div className="mt-2 overflow-x-auto rounded-lg border border-base-300 bg-base-100">
                                    <table className="table table-sm">
                                        <thead>
                                            <tr>
                                                <th>Sl No.</th>
                                                <th>Order No</th>
                                                <th>PoNo</th>
                                                <th>Item</th>
                                                <th>Customer</th>
                                                <th className="text-right">Ordered Qty</th>
                                                <th className="text-right">Amount</th>
                                                <th>Status</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {orders.length ? orders.map((order, index) => {
                                                const item = firstItem(order);

                                                return (
                                                    <tr key={order.id}>
                                                        <td>{index + 1}</td>
                                                        <td className="font-semibold">{order.order_number || `Order #${order.id}`}</td>
                                                        <td>{order.po_number || '-'}</td>
                                                        <td>{itemLabel(item)}</td>
                                                        <td>{order.customer?.name || '-'}</td>
                                                        <td className="text-right">{formatQuantity(order.ordered_qty || item?.quantity)}</td>
                                                        <td className="text-right">{formatAmount(orderTotalAmount(order), order.currency || proformaInvoice.currency)}</td>
                                                        <td><span className="badge badge-outline">{order.status || '-'}</span></td>
                                                    </tr>
                                                );
                                            }) : (
                                                <tr>
                                                    <td colSpan={8} className="py-6 text-center text-base-content/60">No orders attached.</td>
                                                </tr>
                                            )}
                                        </tbody>
                                        <tfoot>
                                            <tr>
                                                <th colSpan={6} className="text-right">Total Order Amount</th>
                                                <th className="text-right">{formatMoney(totalOrderAmount, proformaInvoice.currency)}</th>
                                                <th></th>
                                            </tr>
                                        </tfoot>
                                    </table>
                                </div>
                            </div>
                            <div className="rounded-box border border-base-300 bg-base-200/60 p-3 md:col-span-2">
                                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                                    <p className="text-sm font-semibold text-base-content/60">Payments</p>
                                    <p className="text-sm font-semibold">{formatMoney(totalPaidAmount, proformaInvoice.currency)}</p>
                                </div>
                                <div className="overflow-x-auto rounded-lg border border-base-300 bg-base-100">
                                    <table className="table table-sm">
                                        <thead>
                                            <tr>
                                                <th>Reference</th>
                                                <th>Invoice</th>
                                                <th>Date</th>
                                                <th>Method</th>
                                                <th>Note</th>
                                                <th className="text-right">Paid Amount</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {payments.length ? payments.map((payment) => (
                                                <tr key={payment.id}>
                                                    <td className="font-semibold">{payment.reference_number || `Payment #${payment.id}`}</td>
                                                    <td>{payment.invoice?.invoice_number || `Invoice #${payment.invoice_id}`}</td>
                                                    <td>{payment.payment_date || '-'}</td>
                                                    <td>{payment.payment_method || '-'}</td>
                                                    <td className="max-w-xs truncate">{payment.payment_note || '-'}</td>
                                                    <td className="text-right">{formatMoney(payment.paid_amount, payment.invoice?.currency || proformaInvoice.currency)}</td>
                                                </tr>
                                            )) : (
                                                <tr>
                                                    <td colSpan={6} className="py-6 text-center text-base-content/60">No payments found for this PI yet.</td>
                                                </tr>
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                            <div className="rounded-box border border-base-300 bg-base-200/60 p-3 md:col-span-2">
                                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                                    <p className="text-sm font-semibold text-base-content/60">Invoices</p>
                                    <button
                                        type="button"
                                        className="btn btn-sm btn-neutral text-neutral-content"
                                        onClick={() => setIsAddInvoiceOpen(true)}
                                        disabled={!invoiceHostOrder}
                                    >
                                        Add Invoice
                                    </button>
                                </div>
                                <div className="overflow-x-auto rounded-lg border border-base-300 bg-base-100">
                                    <table className="table table-sm">
                                        <thead>
                                            <tr>
                                                <th>Invoice No</th>
                                                <th>Orders</th>
                                                <th>Date</th>
                                                <th>Status</th>
                                                <th>Payment</th>
                                                <th className="text-right">Total</th>
                                                <th></th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {invoices.length ? invoices.map((invoice) => (
                                                <tr key={invoice.id}>
                                                    <td className="font-semibold">{invoice.invoice_number || `Invoice #${invoice.id}`}</td>
                                                    <td>{invoice.linked_orders.map((order) => order.order_number || `Order #${order.id}`).join(', ')}</td>
                                                    <td>{invoice.invoice_date || '-'}</td>
                                                    <td><span className="badge badge-outline">{invoice.status || '-'}</span></td>
                                                    <td><span className="badge badge-ghost">{invoice.payment_status || '-'}</span></td>
                                                    <td className="text-right">{formatMoney(invoice.total_amount, invoice.currency || proformaInvoice.currency)}</td>
                                                    <td className="text-right">
                                                        <button type="button" className="btn btn-xs btn-outline" onClick={() => setSelectedInvoice(invoice)}>
                                                            View
                                                        </button>
                                                    </td>
                                                </tr>
                                            )) : (
                                                <tr>
                                                    <td colSpan={7} className="py-6 text-center text-base-content/60">No invoices attached to this PI yet.</td>
                                                </tr>
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                            <CompactTextBlock title="Total Amount in Words" value={proformaInvoice.amount_in_words} className="md:col-span-2" />
                        </div>
                    ) : null}
                </div>
            </section>
            <AddInvoiceModal
                isOpen={isAddInvoiceOpen}
                onClose={() => setIsAddInvoiceOpen(false)}
                order={invoiceHostOrder}
                proformaInvoice={proformaInvoice}
                invalidateQueryKey={piQueryKey}
            />
            <InvoiceDetailsModal
                invoice={selectedInvoice}
                order={selectedInvoiceOrder}
                onClose={() => setSelectedInvoice(null)}
                invalidateQueryKey={piQueryKey}
            />
        </div>
    );
}

export default ShowProformaInvoicePage;
