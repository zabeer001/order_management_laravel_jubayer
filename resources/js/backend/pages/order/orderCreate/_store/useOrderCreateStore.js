import { create } from 'zustand';
import {
    customerFormFromCustomer,
    EMPTY_CUSTOMER_FORM,
    EMPTY_ORDER_FORM,
    generateOrderNumber,
} from '../_utils/orderCreateFormUtils';

const initialState = {
    customerForm: EMPTY_CUSTOMER_FORM,
    orderForm: EMPTY_ORDER_FORM,
    selectedCustomerId: null,
    selectedCustomerName: '',
    customerSearch: '',
    error: '',
};

const useOrderCreateStore = create((set) => ({
    ...initialState,

    setCustomerSearch: (customerSearch) => set({ customerSearch }),
    setError: (error) => set({ error }),

    updateCustomerField: (name, value) => set((state) => ({
        customerForm: { ...state.customerForm, [name]: value },
        ...(['payment_type', 'payment_currency'].includes(name) ? {
            orderForm: {
                ...state.orderForm,
                [name === 'payment_currency' ? 'currency' : 'payment_type']: value,
            },
        } : {}),
        ...(['name', 'mobile', 'email'].includes(name) && state.selectedCustomerId ? {
            selectedCustomerId: null,
            selectedCustomerName: '',
        } : {}),
    })),

    updateOrderField: (name, value) => set((state) => ({
        orderForm: { ...state.orderForm, [name]: value },
    })),

    generateOrderNumber: () => set((state) => ({
        orderForm: {
            ...state.orderForm,
            order_number: generateOrderNumber(),
        },
    })),

    selectCustomer: (customer) => set((state) => ({
        selectedCustomerId: customer.id,
        selectedCustomerName: customer.name || customer.mobile || '',
        customerForm: customerFormFromCustomer(customer),
        orderForm: {
            ...state.orderForm,
            currency: customer.payment_currency || 'BDT',
            payment_type: customer.payment_type || '',
        },
        customerSearch: '',
    })),

    resetOrderCreate: () => set(initialState),
}));

export default useOrderCreateStore;
