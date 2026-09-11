import { apiRequest, clearSession, getAccessToken } from '@/shared/apiClient';

function buildPaymentsUrl(params = {}) {
    const query = new URLSearchParams();

    if (params.page) query.set('page', String(params.page));
    if (params.perPage) query.set('per_page', String(params.perPage));
    if (params.search) query.set('search', params.search);
    if (params.invoiceId) query.set('invoice_id', String(params.invoiceId));
    if (params.proformaInvoiceId) query.set('proforma_invoice_id', String(params.proformaInvoiceId));
    if (params.paymentMethod) query.set('payment_method', params.paymentMethod);

    const queryString = query.toString();
    return queryString ? `/api/payments?${queryString}` : '/api/payments';
}

export function fetchPayments(params = {}) {
    return apiRequest(buildPaymentsUrl(params), { method: 'GET', auth: true });
}

export async function exportPayments(params) {
    const query = new URLSearchParams({
        date_from: params.dateFrom,
        date_to: params.dateTo,
    });
    const token = getAccessToken();
    const response = await fetch(`/api/payments/export/period?${query}`, {
        headers: {
            Accept: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
    });

    if (!response.ok) {
        if (response.status === 401) clearSession();
        const payload = await response.json().catch(() => null);
        const messages = payload?.errors ? Object.values(payload.errors).flat().filter(Boolean) : [];
        throw new Error(messages.join(' ') || payload?.message || 'Failed to export payments.');
    }

    const disposition = response.headers.get('content-disposition') || '';
    const fileName = disposition.match(/filename="?([^";]+)"?/i)?.[1] || 'payments.xlsx';
    const url = URL.createObjectURL(await response.blob());
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
}

export function fetchPayment(paymentId) {
    return apiRequest(`/api/payments/${paymentId}`, { method: 'GET', auth: true });
}

export function createPayment(payload) {
    return apiRequest('/api/payments', {
        method: 'POST',
        auth: true,
        body: payload,
    });
}

export function updatePayment(paymentId, payload) {
    return apiRequest(`/api/payments/${paymentId}`, {
        method: 'PUT',
        auth: true,
        body: payload,
    });
}

export function deletePayment(paymentId) {
    return apiRequest(`/api/payments/${paymentId}`, {
        method: 'DELETE',
        auth: true,
    });
}
