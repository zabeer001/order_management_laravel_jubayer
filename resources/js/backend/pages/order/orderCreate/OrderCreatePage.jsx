import React, { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { fetchCustomers } from '../../customers/api/customerApi';
import { createOrder } from '../api/orderApi';
import CustomerSection from './_components/CustomerSection';
import OrderCreateHeader from './_components/OrderCreateHeader';
import OrderSection from './_components/OrderSection';
import {
    normalizeCustomerPayload,
    normalizeOrderPayload,
} from './_utils/orderCreateFormUtils';
import useOrderCreateStore from './_store/useOrderCreateStore';

function CreateOrderPage() {
    const customerForm = useOrderCreateStore((state) => state.customerForm);
    const orderForm = useOrderCreateStore((state) => state.orderForm);
    const selectedCustomerId = useOrderCreateStore((state) => state.selectedCustomerId);
    const selectedCustomerName = useOrderCreateStore((state) => state.selectedCustomerName);
    const customerSearch = useOrderCreateStore((state) => state.customerSearch);
    const error = useOrderCreateStore((state) => state.error);
    const setCustomerSearch = useOrderCreateStore((state) => state.setCustomerSearch);
    const setError = useOrderCreateStore((state) => state.setError);
    const updateCustomerField = useOrderCreateStore((state) => state.updateCustomerField);
    const updateOrderField = useOrderCreateStore((state) => state.updateOrderField);
    const generateOrderNumber = useOrderCreateStore((state) => state.generateOrderNumber);
    const selectCustomer = useOrderCreateStore((state) => state.selectCustomer);
    const resetOrderCreate = useOrderCreateStore((state) => state.resetOrderCreate);
    const [customerSearchField, setCustomerSearchField] = useState('mobile');
    const searchableCustomerFields = useMemo(() => ['name', 'mobile', 'email'], []);
    const customerSearchValue = String(customerForm[customerSearchField] || '').trim();

    const customersQuery = useQuery({
        queryKey: ['customers', 'order-create-customer-search', customerSearch],
        queryFn: () => fetchCustomers({ search: customerSearch, perPage: 10 }),
        enabled: customerSearch.length > 0 && !selectedCustomerId,
        retry: false,
        refetchOnWindowFocus: false,
    });
    const matchedCustomers = customersQuery.data?.data?.data || [];
    const mutation = useMutation({
        mutationFn: async () => {
            const customerPayload = normalizeCustomerPayload(customerForm);

            return createOrder(normalizeOrderPayload(orderForm, customerPayload));
        },
        onSuccess: () => {
            window.location.href = '/dashboard/order';
        },
        onError: (err) => setError(err.message || 'Failed to create order.'),
    });

    useEffect(() => {
        const timeoutId = window.setTimeout(() => {
            setCustomerSearch(customerSearchValue);
        }, 300);

        return () => window.clearTimeout(timeoutId);
    }, [customerSearchValue, setCustomerSearch]);

    useEffect(() => {
        resetOrderCreate();

        return resetOrderCreate;
    }, [resetOrderCreate]);

    const onCustomerChange = (event) => {
        const { name, value } = event.target;
        if (searchableCustomerFields.includes(name)) {
            setCustomerSearchField(name);
        }
        updateCustomerField(name, value);
    };

    const onSelectCustomer = (customer) => {
        selectCustomer(customer);
    };

    const onOrderChange = (event) => {
        const { name, value } = event.target;
        updateOrderField(name, value);
    };

    const onSubmit = (event) => {
        event.preventDefault();
        setError('');
        mutation.mutate();
    };

    return (
        <div className="mx-auto max-w-7xl space-y-6">
            <OrderCreateHeader />
            <form className="space-y-6" onSubmit={onSubmit} autoComplete="off">
                <CustomerSection
                    form={customerForm}
                    onChange={onCustomerChange}
                    customers={matchedCustomers}
                    isSearching={customersQuery.isFetching}
                    selectedCustomerId={selectedCustomerId}
                    selectedCustomerName={selectedCustomerName}
                    customerSearchField={customerSearchField}
                    onSelectCustomer={onSelectCustomer}
                />
                <OrderSection
                    form={orderForm}
                    itemCurrency={customerForm.payment_currency}
                    onChange={onOrderChange}
                    onGenerateOrderNumber={generateOrderNumber}
                    error={error}
                    isSaving={mutation.isPending}
                />
            </form>
        </div>
    );
}

export default CreateOrderPage;
