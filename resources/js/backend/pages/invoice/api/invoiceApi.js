import { apiRequest, clearSession, getAccessToken } from '@/shared/apiClient';

function buildInvoicesUrl(params = {}) {
    const query = new URLSearchParams();

    if (params.page) query.set('page', String(params.page));
    if (params.perPage) query.set('per_page', String(params.perPage));
    if (params.search) query.set('search', params.search);
    if (params.customerId) query.set('customer_id', String(params.customerId));
    if (params.proformaInvoiceId) query.set('proforma_invoice_id', String(params.proformaInvoiceId));
    if (params.status) query.set('status', params.status);
    if (params.paymentStatus) query.set('payment_status', params.paymentStatus);
    if (params.payableOnly) query.set('payable_only', '1');

    const queryString = query.toString();
    return queryString ? `/api/invoices?${queryString}` : '/api/invoices';
}

export function fetchInvoices(params = {}) {
    return apiRequest(buildInvoicesUrl(params), { method: 'GET', auth: true });
}

export async function exportInvoices(params) {
    const query = new URLSearchParams({
        date_from: params.dateFrom,
        date_to: params.dateTo,
        payment_filter: params.paymentFilter || 'all',
    });
    const token = getAccessToken();
    const response = await fetch(`/api/invoices/export/period?${query}`, {
        headers: {
            Accept: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
    });

    if (!response.ok) {
        if (response.status === 401) clearSession();
        const payload = await response.json().catch(() => null);
        const messages = payload?.errors ? Object.values(payload.errors).flat().filter(Boolean) : [];
        throw new Error(messages.join(' ') || payload?.message || 'Failed to export invoices.');
    }

    const disposition = response.headers.get('content-disposition') || '';
    const fileName = disposition.match(/filename="?([^";]+)"?/i)?.[1] || 'invoices.xlsx';
    const url = URL.createObjectURL(await response.blob());
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
}

export function fetchInvoice(invoiceId) {
    return apiRequest(`/api/invoices/${invoiceId}`, { method: 'GET', auth: true });
}

export function createInvoice(payload) {
    return apiRequest('/api/invoices', {
        method: 'POST',
        auth: true,
        body: payload,
    });
}

export function updateInvoice(invoiceId, payload) {
    return apiRequest(`/api/invoices/${invoiceId}`, {
        method: 'PUT',
        auth: true,
        body: payload,
    });
}

export function deleteInvoice(invoiceId) {
    return apiRequest(`/api/invoices/${invoiceId}`, {
        method: 'DELETE',
        auth: true,
    });
}
