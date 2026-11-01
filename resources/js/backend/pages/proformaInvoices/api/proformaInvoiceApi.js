import { apiRequest } from '@/shared/apiClient';

function buildProformaInvoicesUrl(params = {}) {
    const query = new URLSearchParams();

    if (params.page) query.set('page', String(params.page));
    if (params.perPage) query.set('per_page', String(params.perPage));
    if (params.search) query.set('search', params.search);
    if (params.customerId) query.set('customer_id', String(params.customerId));
    if (params.orderId) query.set('order_id', String(params.orderId));
    if (params.status) query.set('status', params.status);
    if (params.withoutInvoice) query.set('without_invoice', '1');
    if (params.withPayableInvoice) query.set('with_payable_invoice', '1');
    if (params.payableOnly) query.set('payable_only', '1');

    const queryString = query.toString();
    return queryString ? `/api/proforma-invoices?${queryString}` : '/api/proforma-invoices';
}

export function fetchProformaInvoices(params = {}) {
    return apiRequest(buildProformaInvoicesUrl(params), { method: 'GET', auth: true });
}

export function fetchProformaInvoice(proformaInvoiceId) {
    return apiRequest(`/api/proforma-invoices/${proformaInvoiceId}`, { method: 'GET', auth: true });
}

export function createProformaInvoice(payload) {
    return apiRequest('/api/proforma-invoices', {
        method: 'POST',
        auth: true,
        body: payload,
    });
}

export function updateProformaInvoice(proformaInvoiceId, payload) {
    return apiRequest(`/api/proforma-invoices/${proformaInvoiceId}`, {
        method: 'PUT',
        auth: true,
        body: payload,
    });
}

export function deleteProformaInvoice(proformaInvoiceId) {
    return apiRequest(`/api/proforma-invoices/${proformaInvoiceId}`, {
        method: 'DELETE',
        auth: true,
    });
}
