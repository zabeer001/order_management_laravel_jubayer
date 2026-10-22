import React, { useEffect, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { usePage } from '@inertiajs/react';
import Link from '@/shared/CachedLink';
import { normalizeUnitValue } from '@/backend/shared/unitOptions';
import { calculateItemLineTotal, formatQuantity } from '@/shared/numberFormat';
import { fetchCustomers } from '../../customers/api/customerApi';
import { fetchOrder, updateOrder } from '../api/orderApi';
import CustomerSection from '../orderCreate/_components/CustomerSection';
import OrderSection from '../orderCreate/_components/OrderSection';
import {
    EMPTY_CUSTOMER_FORM,
    EMPTY_ORDER_FORM,
    customerFormFromCustomer,
    generateOrderNumber,
    normalizeCustomerPayload,
    normalizeOrderPayload,
} from '../orderCreate/_utils/orderCreateFormUtils';

function stringifyValue(value, fallback = '') {
    return value === null || value === undefined ? fallback : String(value);
}

function stringifyQuantity(value, fallback = '') {
    return value === null || value === undefined
        ? fallback
        : formatQuantity(value, { useGrouping: false });
}

function customFieldsToRows(customFields) {
    if (!customFields || Array.isArray(customFields)) {
        return Array.isArray(customFields) ? customFields : [];
    }

    return Object.entries(customFields).map(([key, value]) => ({
        key,
        value: stringifyValue(value),
    }));
}

function orderItemToFormItem(item) {
    return {
        id: item.id,
        item_code: item.item_code || '',
        item_name: item.item_name || '',
        item_type: item.item_type || '',
        color: item.color || '',
        description: item.description || '',
        size_type: item.size_type || '',
        currency: item.currency || '',
        hh_code: item.hh_code || '',
        weight: stringifyValue(item.weight),
        quantity: stringifyQuantity(item.quantity, '0'),
        unit: normalizeUnitValue(item.unit),
        unit_price: stringifyValue(item.unit_price, '0'),
        line_total: stringifyQuantity(calculateItemLineTotal(item.quantity, item.unit_price)),
        remarks: item.remarks || '',
        styles: Array.isArray(item.styles) ? item.styles.map((style) => ({
            id: style.id,
            style_name: style.style_name || '',
            style_code: style.style_code || '',
            color: style.color || '',
            size: style.size || '',
            quantity: stringifyQuantity(style.quantity, '0'),
            unit_price: stringifyValue(style.unit_price, '0'),
            line_total: stringifyQuantity(calculateItemLineTotal(style.quantity, style.unit_price)),
            custom_fields: customFieldsToRows(style.custom_fields),
            remarks: style.remarks || '',
        })) : [],
    };
}

function orderToOrderForm(order, orderItems = []) {
    return {
        ...EMPTY_ORDER_FORM,
        customer_id: stringifyValue(order.customer_id || order.customer?.id),
        order_number: order.order_number || '',
        order_date: order.order_date || '',
        delivery_date: order.delivery_date || '',
        po_number: order.po_number || '',
        work_order_number: order.work_order_number || '',
        reference_number: order.reference_number || '',
        file_reference: order.file_reference || '',
        currency: order.currency || 'BDT',
        payment_type: order.payment_type || '',
        ordered_qty: stringifyQuantity(order.ordered_qty),
        pp_qty: stringifyQuantity(order.pp_qty),
        yarn_qty: stringifyQuantity(order.yarn_qty),
        material_amount: stringifyValue(order.material_amount),
        status: order.status || 'draft',
        delivery_status: order.delivery_status || 'pending',
        remarks: order.remarks || '',
        items: orderItems.map(orderItemToFormItem),
    };
}

function OrderEditHeader({ orderId }) {
    return (
        <section className="card bg-base-100 shadow-xl">
            <div className="card-body">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h1 className="text-3xl font-extrabold">Edit Order</h1>
                        <p className="mt-2 text-sm text-base-content/70">Update the customer, order details, items, and styles from one form.</p>
                    </div>
                    <div className="flex gap-2">
                        <Link href="/dashboard/order" className="btn btn-outline">Back</Link>
                        <Link href={`/dashboard/order/${orderId}`} className="btn btn-ghost">View</Link>
                    </div>
                </div>
            </div>
        </section>
    );
}

function OrderEditPage() {
    const { orderId } = usePage().props;
    const [customerForm, setCustomerForm] = useState(EMPTY_CUSTOMER_FORM);
    const [orderForm, setOrderForm] = useState(EMPTY_ORDER_FORM);
    const [selectedCustomerId, setSelectedCustomerId] = useState('');
    const [selectedCustomerName, setSelectedCustomerName] = useState('');
    const [customerSearch, setCustomerSearch] = useState('');
    const [error, setError] = useState('');
    const mobile = String(customerForm.mobile || '').trim();

    const orderQuery = useQuery({
        queryKey: ['order-edit', orderId],
        queryFn: () => fetchOrder(orderId),
        enabled: Boolean(orderId),
        retry: false,
        refetchOnWindowFocus: false,
    });
    const orderData = orderQuery.data?.data || {};
    const order = orderData.order || null;

    const customersQuery = useQuery({
        queryKey: ['customers', 'order-edit-mobile-search', customerSearch],
        queryFn: () => fetchCustomers({ search: customerSearch, perPage: 10 }),
        enabled: customerSearch.length > 0 && !selectedCustomerId,
        retry: false,
        refetchOnWindowFocus: false,
    });
    const matchedCustomers = customersQuery.data?.data?.data || [];

    const mutation = useMutation({
        mutationFn: async () => {
            const customerPayload = normalizeCustomerPayload(customerForm);

            return updateOrder(orderId, normalizeOrderPayload(orderForm, customerPayload));
        },
        onSuccess: () => {
            window.location.href = `/dashboard/order/${orderId}`;
        },
        onError: (err) => setError(err.message || 'Failed to update order.'),
    });

    useEffect(() => {
        const timeoutId = window.setTimeout(() => {
            setCustomerSearch(mobile);
        }, 300);

        return () => window.clearTimeout(timeoutId);
    }, [mobile]);

    useEffect(() => {
        if (!order) return;

        setCustomerForm(order.customer ? customerFormFromCustomer(order.customer) : EMPTY_CUSTOMER_FORM);
        const orderItems = Array.isArray(orderData.sections?.order_items)
            ? orderData.sections.order_items
            : (Array.isArray(order.items) ? order.items : []);

        setOrderForm(orderToOrderForm(order, orderItems));
        setSelectedCustomerId(stringifyValue(order.customer_id || order.customer?.id));
        setSelectedCustomerName(order.customer?.name || '');
    }, [order, orderData.sections]);

    const onCustomerChange = (event) => {
        const { name, value } = event.target;
        setCustomerForm((current) => ({ ...current, [name]: value }));
        setSelectedCustomerId('');
        setSelectedCustomerName('');
    };

    const onSelectCustomer = (customer) => {
        setCustomerForm(customerFormFromCustomer(customer));
        setOrderForm((current) => ({
            ...current,
            customer_id: stringifyValue(customer.id),
            currency: customer.payment_currency || 'BDT',
            payment_type: customer.payment_type || '',
        }));
        setSelectedCustomerId(stringifyValue(customer.id));
        setSelectedCustomerName(customer.name || customer.mobile || '');
    };

    const onOrderChange = (event) => {
        const { name, value } = event.target;
        setOrderForm((current) => ({ ...current, [name]: value }));
    };

    const onGenerateOrderNumber = () => {
        setOrderForm((current) => ({ ...current, order_number: generateOrderNumber() }));
    };

    const onSubmit = (event) => {
        event.preventDefault();
        setError('');
        mutation.mutate();
    };

    const queryError = orderQuery.error?.message || '';

    return (
        <div className="mx-auto max-w-7xl space-y-6">
            <OrderEditHeader orderId={orderId} />
            {orderQuery.isLoading ? (
                <section className="card bg-base-100 shadow-xl">
                    <div className="card-body">
                        <p className="text-sm text-base-content/70">Loading order...</p>
                    </div>
                </section>
            ) : null}
            {queryError ? (
                <div className="alert alert-error py-2 text-sm">{queryError}</div>
            ) : null}
            {!orderQuery.isLoading && !queryError ? (
                <form className="space-y-6" onSubmit={onSubmit}>
                    <CustomerSection
                        form={customerForm}
                        onChange={onCustomerChange}
                        customers={matchedCustomers}
                        isSearching={customersQuery.isFetching}
                        selectedCustomerId={selectedCustomerId}
                        selectedCustomerName={selectedCustomerName}
                        onSelectCustomer={onSelectCustomer}
                    />
                    <OrderSection
                        form={orderForm}
                        itemCurrency={customerForm.payment_currency}
                        onChange={onOrderChange}
                        onGenerateOrderNumber={onGenerateOrderNumber}
                        error={error}
                        isSaving={mutation.isPending}
                        submitLabel="Save Changes"
                        savingLabel="Saving..."
                    />
                </form>
            ) : null}
        </div>
    );
}

export default OrderEditPage;
