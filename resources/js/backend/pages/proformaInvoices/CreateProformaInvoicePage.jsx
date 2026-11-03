import React, { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import Link from '@/shared/CachedLink';
import { formatAmount, formatQuantity, roundGlobalNumber } from '@/shared/numberFormat';
import { CURRENCY_OPTIONS } from '@/backend/shared/currencyOptions';
import { PAYMENT_TYPE_OPTIONS } from '@/backend/shared/paymentTypeOptions';
import RichTextViewer from '@/backend/shared/RichTextViewer';
import { calculateOrdersTotalWeight, formatWeightInKilograms } from '@/backend/shared/proformaInvoiceWeight';
import { orderTotalAmount, ordersTotalAmount, proformaInvoiceGrandTotal } from '@/backend/shared/proformaInvoiceAmount';
import { fetchOrders } from '../order/api/orderApi';
import { createProformaInvoice } from './api/proformaInvoiceApi';
import { apiRequest } from '@/shared/apiClient';

const EMPTY_FORM = {
    order_id: '',
    order_ids: [],
    selected_orders: [],
    customer_id: '',
    pi_number: '',
    pi_date: '',
    pi_expire_date: '',
    delivery_date: '',
    currency: 'BDT',
    payment_type: '',
    brand: '',
    coordinator: '',
    shipment_method: '',
    shipping_terms: '',
    country_of_origin: '',
    conversion_rate: '',
    subtotal: '0',
    bank_document_charge: '0',
    freight_courier_charge: '0',
    grand_total: '0',
    total_weight: '0',
    amount_in_words: '',
    status: 'approved',
};

function padDatePart(value) {
    return String(value).padStart(2, '0');
}

function generatePiNumber(date = new Date()) {
    const year = date.getFullYear();
    const month = padDatePart(date.getMonth() + 1);
    const day = padDatePart(date.getDate());
    const hours = padDatePart(date.getHours());
    const minutes = padDatePart(date.getMinutes());
    const seconds = padDatePart(date.getSeconds());

    return `PI-${year}${month}${day}-${hours}${minutes}${seconds}`;
}

function normalizePayload(form) {
    const selectedOrder = Array.isArray(form.selected_orders) ? form.selected_orders[0] : null;
    const primaryOrderId = Number(form.order_id || selectedOrder?.id || 0);
    const selectedOrders = selectedOrder ? [selectedOrder] : [];
    const subtotal = ordersTotalAmount(selectedOrders);
    const bankDocumentCharge = roundGlobalNumber(form.bank_document_charge);
    const freightCourierCharge = roundGlobalNumber(form.freight_courier_charge);

    return {
        ...form,
        order_id: primaryOrderId,
        order_ids: primaryOrderId ? [primaryOrderId] : [],
        selected_orders: undefined,
        customer_id: Number(form.customer_id),
        pi_expire_date: form.pi_expire_date || null,
        delivery_date: form.delivery_date || null,
        conversion_rate: form.conversion_rate === '' ? null : Number(form.conversion_rate),
        subtotal,
        bank_document_charge: bankDocumentCharge,
        freight_courier_charge: freightCourierCharge,
        grand_total: proformaInvoiceGrandTotal(selectedOrders, bankDocumentCharge, freightCourierCharge),
        total_weight: calculateOrdersTotalWeight(selectedOrders),
    };
}

function CustomerInfoPanel({ customer }) {
    const rows = [
        ['Customer Name', customer?.name],
        ['Attention Person', customer?.contact_person],
        ['Customer Mobile', customer?.mobile],
        ['Email', customer?.email],
        ['BIN/VAT Number', customer?.bin_vat_number],
        ['Payment Type', customer?.payment_type],
        ['Payment Currency', customer?.payment_currency],
        ['Billing Address', customer?.address],
        ['Delivery Address', customer?.delivery_address],
        ['Shipping Address', customer?.shipping_address],
    ];

    return (
        <div className="rounded-lg border border-base-300 bg-base-200 p-3">
            <div className="grid gap-3 md:grid-cols-2">
                {rows.map(([label, value]) => (
                    <div key={label} className="rounded-lg border border-base-300 bg-base-100 p-3">
                        <p className="text-xs font-medium uppercase text-base-content/60">{label}</p>
                        <p className="mt-1 whitespace-pre-wrap text-sm font-semibold">{value || '-'}</p>
                    </div>
                ))}
            </div>
            <div className="mt-3 grid gap-3 md:grid-cols-2">
                <div className="rounded-lg border border-base-300 bg-base-100 p-3">
                    <p className="text-xs font-medium uppercase text-base-content/60">Payment Terms</p>
                    <RichTextViewer value={customer?.payment_terms} />
                </div>
                <div className="rounded-lg border border-base-300 bg-base-100 p-3">
                    <p className="text-xs font-medium uppercase text-base-content/60">Remarks</p>
                    <p className="mt-1 whitespace-pre-wrap text-sm font-semibold">{customer?.notes || '-'}</p>
                </div>
            </div>
        </div>
    );
}

function ProformaInvoiceForm({ form, onFieldChange, onSubmit, isSaving, submitLabel, onGeneratePiNumber, autoComplete, conversionRateReadOnly = false, lockOrderFields = false }) {
    const [orderSearch, setOrderSearch] = useState('');
    const ordersQuery = useQuery({
        queryKey: ['orders', 'pi-search', orderSearch],
        queryFn: () => fetchOrders({ search: orderSearch, perPage: 10, withoutProformaInvoice: true }),
        enabled: orderSearch.trim().length > 0,
        retry: false,
        refetchOnWindowFocus: false,
    });

    const orderResults = ordersQuery.data?.data?.data || [];
    const selectedOrderIds = Array.isArray(form.order_ids) ? form.order_ids.map(String) : [];
    const selectedOrders = Array.isArray(form.selected_orders) ? form.selected_orders : [];
    const primaryOrder = selectedOrders.find((order) => String(order.id) === String(form.order_id)) || selectedOrders[0] || null;
    const primaryCustomer = primaryOrder?.customer || null;
    const orderFieldsLocked = lockOrderFields && selectedOrders.length > 0;
    const lockedFieldClasses = 'cursor-not-allowed bg-base-300/60 text-base-content/60';

    const attachOrder = (order) => {
        const orderId = String(order.id);
        if (selectedOrderIds.includes(orderId)) {
            setOrderSearch('');
            return;
        }

        onFieldChange({ target: { name: 'order_ids', value: [orderId] } });
        onFieldChange({ target: { name: 'selected_orders', value: [order] } });
        onFieldChange({ target: { name: 'order_id', value: orderId } });

        if (order.customer_id) {
            onFieldChange({ target: { name: 'customer_id', value: String(order.customer_id) } });
        }

        if (order.customer?.payment_type) {
            onFieldChange({ target: { name: 'payment_type', value: order.customer.payment_type } });
        }

        if (order.customer?.payment_currency) {
            onFieldChange({ target: { name: 'currency', value: order.customer.payment_currency } });
        }

        onFieldChange({ target: { name: 'delivery_date', value: order.delivery_date || '' } });

        setOrderSearch('');
    };

    const detachOrder = () => {
        onFieldChange({ target: { name: 'order_ids', value: [] } });
        onFieldChange({ target: { name: 'selected_orders', value: [] } });
        onFieldChange({ target: { name: 'order_id', value: '' } });
        onFieldChange({ target: { name: 'customer_id', value: '' } });
        onFieldChange({ target: { name: 'payment_type', value: '' } });
        onFieldChange({ target: { name: 'currency', value: 'BDT' } });
        onFieldChange({ target: { name: 'delivery_date', value: '' } });
    };

    const firstItem = (order) => Array.isArray(order.items) && order.items.length ? order.items[0] : null;

    const itemLabel = (item) => {
        if (!item) return '-';

        return item.item_name || item.description || `Item #${item.id}`;
    };

    const selectedOrdersTotal = useMemo(() => ordersTotalAmount(selectedOrders), [selectedOrders]);
    const calculatedTotal = useMemo(
        () => proformaInvoiceGrandTotal(
            selectedOrders,
            form.bank_document_charge,
            form.freight_courier_charge,
        ),
        [selectedOrders, form.bank_document_charge, form.freight_courier_charge],
    );
    const calculatedTotalWeight = useMemo(
        () => calculateOrdersTotalWeight(selectedOrders),
        [selectedOrders],
    );

    return (
        <form className="grid gap-4 md:grid-cols-2" onSubmit={onSubmit} autoComplete={autoComplete}>
            <div className="form-control w-full">
                <span className="label-text mb-2">PI Number</span>
                <div className="join w-full">
                    <input type="text" name="pi_number" className="input input-bordered join-item min-w-0 flex-1" value={form.pi_number} onChange={onFieldChange} />
                    <button type="button" className="btn btn-outline join-item" onClick={onGeneratePiNumber}>
                        Auto Generate
                    </button>
                </div>
            </div>
            <label className="form-control w-full">
                <span className="label-text mb-2">PI Date</span>
                <input type="date" name="pi_date" className="input input-bordered w-full" value={form.pi_date} onChange={onFieldChange} />
            </label>
            <label className="form-control w-full">
                <span className="label-text mb-2">PI Expire Date</span>
                <input type="date" name="pi_expire_date" className="input input-bordered w-full" value={form.pi_expire_date} onChange={onFieldChange} />
            </label>
            <label className="form-control w-full">
                <span className="label-text mb-2">Delivery Date</span>
                <input type="date" name="delivery_date" className={`input input-bordered w-full ${orderFieldsLocked ? lockedFieldClasses : ''}`} value={form.delivery_date} onChange={onFieldChange} readOnly={orderFieldsLocked} />
            </label>
            <div className="form-control w-full md:col-span-2">
                <span className="label-text mb-2">Select Order</span>
                <input
                    type="text"
                    className="input input-bordered w-full"
                    value={orderSearch}
                    onChange={(event) => setOrderSearch(event.target.value)}
                    placeholder={selectedOrders.length ? 'Search to replace the selected order' : 'Type order number, production order, PO, or reference'}
                />
                {orderSearch.trim() ? (
                    <div className="mt-2 max-h-64 overflow-auto rounded-lg border border-base-300 bg-base-100">
                        {ordersQuery.isFetching ? <p className="p-4 text-sm text-base-content/60">Searching orders...</p> : null}
                        {!ordersQuery.isFetching && orderResults.length ? orderResults.map((order) => {
                            const item = firstItem(order);

                            return (
                                <button
                                    key={order.id}
                                    type="button"
                                    className="block w-full border-b border-base-200 p-3 text-left hover:bg-base-200 last:border-b-0 disabled:cursor-not-allowed disabled:opacity-50"
                                    onClick={() => attachOrder(order)}
                                    disabled={selectedOrderIds.includes(String(order.id))}
                                >
                                    <span className="block font-semibold">{order.order_number || `Order #${order.id}`}</span>
                                    <span className="block text-sm text-base-content/70">
                                        {order.po_number || 'No PO'} {order.customer?.name ? `- ${order.customer.name}` : ''}
                                    </span>
                                    <span className="block text-xs text-base-content/60">First item: {itemLabel(item)}</span>
                                </button>
                            );
                        }) : null}
                        {!ordersQuery.isFetching && !orderResults.length ? <p className="p-4 text-sm text-base-content/60">No matching orders found.</p> : null}
                    </div>
                ) : null}
            </div>
            <div className="md:col-span-2">
                <div className="overflow-x-auto rounded-lg border border-base-300">
                    <table className="table table-sm">
                        <thead>
                            <tr>
                                <th>Sl No.</th>
                                <th>Order No</th>
                                <th>PoNo</th>
                                <th>Item</th>
                                <th>Customer</th>
                                <th className="text-right">Ordered Qty</th>
                                <th className="text-right">Amount (USD)</th>
                                <th>Status</th>
                                <th></th>
                            </tr>
                        </thead>
                        <tbody>
                            {selectedOrders.length ? selectedOrders.map((order, index) => {
                                const item = firstItem(order);

                                return (
                                    <tr key={order.id}>
                                        <td>{index + 1}</td>
                                        <td className="font-semibold">{order.order_number || `Order #${order.id}`}</td>
                                        <td>{order.po_number || '-'}</td>
                                        <td>{itemLabel(item)}</td>
                                        <td>{order.customer?.name || '-'}</td>
                                        <td className="text-right">{formatQuantity(order.ordered_qty || item?.quantity)}</td>
                                        <td className="text-right">{formatAmount(orderTotalAmount(order), order.currency || form.currency)}</td>
                                        <td><span className="badge badge-outline">{order.status || '-'}</span></td>
                                        <td className="text-right">
                                            <button type="button" className="btn btn-xs btn-error btn-outline" onClick={detachOrder}>Remove</button>
                                        </td>
                                    </tr>
                                );
                            }) : (
                                <tr>
                                    <td colSpan={9} className="py-6 text-center text-base-content/60">No order selected.</td>
                                </tr>
                            )}
                        </tbody>
                        <tfoot>
                            <tr>
                                <th colSpan={6} className="text-right">Order Amount</th>
                                <th className="text-right">{formatAmount(selectedOrdersTotal, form.currency)}</th>
                                <th colSpan={2}></th>
                            </tr>
                        </tfoot>
                    </table>
                </div>
            </div>
            <label className="form-control w-full md:col-span-2">
                <span className="label-text mb-2">Total Amount in Words</span>
                <textarea name="amount_in_words" className="textarea textarea-bordered min-h-20 w-full" value={form.amount_in_words} onChange={onFieldChange} />
            </label>
            <div className="form-control w-full md:col-span-2">
                <span className="label-text mb-2">Customer</span>
                <CustomerInfoPanel customer={primaryCustomer} />
                <input type="hidden" name="customer_id" value={form.customer_id} required readOnly />
            </div>
            <label className="form-control w-full">
                <span className="label-text mb-2">Currency</span>
                <select name="currency" className={`select select-bordered w-full ${orderFieldsLocked ? lockedFieldClasses : ''}`} value={form.currency} onChange={onFieldChange} disabled={orderFieldsLocked}>
                    {CURRENCY_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>
                            {option.label}
                        </option>
                    ))}
                </select>
            </label>
            <label className="form-control w-full">
                <span className="label-text mb-2">Payment Type</span>
                <select name="payment_type" className={`select select-bordered w-full ${orderFieldsLocked ? lockedFieldClasses : ''}`} value={form.payment_type} onChange={onFieldChange} disabled={orderFieldsLocked}>
                    {PAYMENT_TYPE_OPTIONS.map((option) => (
                        <option key={option.value || 'empty'} value={option.value}>
                            {option.label}
                        </option>
                    ))}
                </select>
            </label>
            <label className="form-control w-full">
                <span className="label-text mb-2">Brand</span>
                <input type="text" name="brand" className="input input-bordered w-full" value={form.brand} onChange={onFieldChange} />
            </label>
            <label className="form-control w-full">
                <span className="label-text mb-2">Coordinator</span>
                <input type="text" name="coordinator" className="input input-bordered w-full" value={form.coordinator} onChange={onFieldChange} />
            </label>
            <label className="form-control w-full">
                <span className="label-text mb-2">Shipment Method</span>
                <input type="text" name="shipment_method" className="input input-bordered w-full" value={form.shipment_method} onChange={onFieldChange} />
            </label>
            <label className="form-control w-full">
                <span className="label-text mb-2">Shipping Terms</span>
                <input type="text" name="shipping_terms" className="input input-bordered w-full" value={form.shipping_terms} onChange={onFieldChange} />
            </label>
            <label className="form-control w-full">
                <span className="label-text mb-2">Country Of Origin</span>
                <input type="text" name="country_of_origin" className="input input-bordered w-full" value={form.country_of_origin} onChange={onFieldChange} />
            </label>
            <label className="form-control w-full">
                <span className="label-text mb-2">Conversion Rate</span>
                <input
                    type="number"
                    min="0"
                    step="any"
                    name="conversion_rate"
                    className={`input input-bordered w-full ${conversionRateReadOnly ? lockedFieldClasses : ''}`}
                    value={form.conversion_rate}
                    onChange={onFieldChange}
                    readOnly={conversionRateReadOnly}
                />
                {conversionRateReadOnly ? <span className="label-text-alt mt-1 text-base-content/40">Loaded from Settings</span> : null}
            </label>
            <label className="form-control w-full">
                <span className="label-text mb-2">Status</span>
                <select name="status" className="select select-bordered w-full" value={form.status} onChange={onFieldChange}>
                    <option value="draft">Draft</option>
                    <option value="approved">Approved</option>
                    <option value="in_progress">In Progress</option>
                    <option value="cancelled">Cancelled</option>
                </select>
            </label>
            <label className="form-control w-full">
                <span className="label-text mb-2">Subtotal</span>
                <div className="join w-full">
                    <input type="number" min="0" step="0.01" name="subtotal" className="input input-bordered join-item min-w-0 flex-1 bg-base-200" value={selectedOrdersTotal} readOnly />
                    <span className="join-item flex items-center border border-base-300 bg-base-200 px-4 font-semibold">{form.currency}</span>
                </div>
            </label>
            <label className="form-control w-full">
                <span className="label-text mb-2">Bank Document Charge</span>
                <div className="join w-full">
                    <input type="number" min="0" step="0.01" name="bank_document_charge" className="input input-bordered join-item min-w-0 flex-1" value={form.bank_document_charge} onChange={onFieldChange} />
                    <span className="join-item flex items-center border border-base-300 bg-base-200 px-4 font-semibold">{form.currency}</span>
                </div>
            </label>
            <label className="form-control w-full">
                <span className="label-text mb-2">Freight/Courier Charge</span>
                <div className="join w-full">
                    <input type="number" min="0" step="0.01" name="freight_courier_charge" className="input input-bordered join-item min-w-0 flex-1" value={form.freight_courier_charge} onChange={onFieldChange} />
                    <span className="join-item flex items-center border border-base-300 bg-base-200 px-4 font-semibold">{form.currency}</span>
                </div>
            </label>
            <label className="form-control w-full">
                <span className="label-text mb-2">Grand Total</span>
                <div className="join w-full">
                    <input type="number" min="0" step="0.01" name="grand_total" className="input input-bordered join-item min-w-0 flex-1 bg-base-200" value={calculatedTotal} readOnly />
                    <span className="join-item flex items-center border border-base-300 bg-base-200 px-4 font-semibold">{form.currency}</span>
                </div>
                <span className="label-text-alt mt-1">Subtotal + bank document charge + freight/courier charge</span>
            </label>
            <label className="form-control w-full">
                <span className="label-text mb-2">Total Weight</span>
                <input
                    type="text"
                    className="input input-bordered w-full bg-base-200"
                    value={formatWeightInKilograms(calculatedTotalWeight)}
                    readOnly
                />
                <span className="label-text-alt mt-1">Item weight (gm) × ordered quantity</span>
            </label>
            <div className="md:col-span-2">
                <button type="submit" className="btn btn-success" disabled={isSaving || selectedOrders.length !== 1}>
                    {isSaving ? 'Saving...' : submitLabel}
                </button>
            </div>
        </form>
    );
}

function CreateProformaInvoicePage() {
    const [error, setError] = useState('');
    const [form, setForm] = useState(EMPTY_FORM);
    const companySettingsQuery = useQuery({
        queryKey: ['company-settings'],
        queryFn: () => apiRequest('/api/company-settings', { method: 'GET', auth: true }),
        retry: false,
        refetchOnWindowFocus: false,
    });

    useEffect(() => {
        const conversionRate = companySettingsQuery.data?.data?.usd_to_bdt_rate;

        if (conversionRate !== null && conversionRate !== undefined && conversionRate !== '') {
            setForm((current) => ({ ...current, conversion_rate: String(conversionRate) }));
        }
    }, [companySettingsQuery.data]);

    const createMutation = useMutation({
        mutationFn: () => createProformaInvoice(normalizePayload(form)),
        onSuccess: () => {
            window.location.href = '/dashboard/proforma-invoices?created=1';
        },
        onError: (err) => setError(err.message || 'Failed to create proforma invoice.'),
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
            setError('Please select one order before creating the proforma invoice.');
            return;
        }

        createMutation.mutate();
    };

    return (
        <div className="mx-auto max-w-7xl space-y-6">
            <section className="card bg-base-100 shadow-xl">
                <div className="card-body">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <h1 className="text-3xl font-extrabold">Add Proforma Invoice</h1>
                            <p className="mt-2 text-sm text-base-content/70">Create a PI linked to an order and customer.</p>
                        </div>
                        <Link href="/dashboard/proforma-invoices" className="btn btn-outline">Back</Link>
                    </div>
                </div>
            </section>
            <section className="card bg-base-100 shadow-xl">
                <div className="card-body">
                    {error ? <div className="alert alert-error mb-4 py-2 text-sm">{error}</div> : null}
                    <ProformaInvoiceForm
                        form={form}
                        onFieldChange={onFieldChange}
                        onSubmit={onSubmit}
                        isSaving={createMutation.isPending}
                        submitLabel="Create Proforma Invoice"
                        onGeneratePiNumber={onGeneratePiNumber}
                        autoComplete="off"
                        conversionRateReadOnly
                        lockOrderFields
                    />
                </div>
            </section>
        </div>
    );
}

export default CreateProformaInvoicePage;
export { EMPTY_FORM, ProformaInvoiceForm, generatePiNumber, normalizePayload };
