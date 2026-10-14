import { apiRequest, clearSession, getAccessToken } from '@/shared/apiClient';

function buildOrdersUrl(params = {}) {
    const query = new URLSearchParams();

    if (params.page) {
        query.set('page', String(params.page));
    }

    if (params.perPage) {
        query.set('per_page', String(params.perPage));
    }

    if (params.search) {
        query.set('search', params.search);
    }

    if (params.status && params.status !== 'all') {
        query.set('status', params.status);
    }

    if (params.deliveryStatus && params.deliveryStatus !== 'all') {
        query.set('delivery_status', params.deliveryStatus);
    }

    if (params.withoutProformaInvoice) {
        query.set('without_proforma_invoice', '1');
    }

    if (params.withoutDelivered) {
        query.set('without_delivered', '1');
    }

    const queryString = query.toString();
    return queryString ? `/api/orders?${queryString}` : '/api/orders';
}

export function fetchOrders(params = {}) {
    return apiRequest(buildOrdersUrl(params), { method: 'GET', auth: true });
}

export async function exportOpenOrders() {
    const token = getAccessToken();
    const response = await fetch('/api/orders/export/open-orders', {
        headers: {
            Accept: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
    });

    if (!response.ok) {
        if (response.status === 401) clearSession();
        const payload = await response.json().catch(() => null);
        throw new Error(payload?.message || 'Failed to export open orders.');
    }

    const disposition = response.headers.get('content-disposition') || '';
    const fileName = disposition.match(/filename="?([^";]+)"?/i)?.[1] || 'open-orders.xlsx';
    const url = URL.createObjectURL(await response.blob());
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
}

export function fetchOrder(orderId) {
    return apiRequest(`/api/orders/${orderId}`, { method: 'GET', auth: true });
}

export function createOrder(payload) {
    return apiRequest('/api/orders', { method: 'POST', auth: true, body: payload });
}

export function updateOrder(orderId, payload) {
    return apiRequest(`/api/orders/${orderId}`, { method: 'PUT', auth: true, body: payload });
}

export function deleteOrder(orderId) {
    return apiRequest(`/api/orders/${orderId}`, { method: 'DELETE', auth: true });
}
