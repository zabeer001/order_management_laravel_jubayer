import { apiRequest, clearSession, getAccessToken } from '@/shared/apiClient';

function buildCustomersUrl(params = {}) {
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

    const queryString = query.toString();
    return queryString ? `/api/customers?${queryString}` : '/api/customers';
}

export function fetchCustomers(params = {}) {
    return apiRequest(buildCustomersUrl(params), { method: 'GET', auth: true });
}

export async function exportDueCustomers() {
    const token = getAccessToken();
    const response = await fetch('/api/customers/export/due', {
        headers: {
            Accept: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
    });

    if (!response.ok) {
        if (response.status === 401) clearSession();
        const payload = await response.json().catch(() => null);
        throw new Error(payload?.message || 'Failed to export customers with due amounts.');
    }

    const disposition = response.headers.get('content-disposition') || '';
    const fileName = disposition.match(/filename="?([^";]+)"?/i)?.[1] || 'customers-with-due.xlsx';
    const url = URL.createObjectURL(await response.blob());
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
}

export function fetchCustomer(customerId) {
    return apiRequest(`/api/customers/${customerId}`, { method: 'GET', auth: true });
}

export function createCustomer(payload) {
    return apiRequest('/api/customers', {
        method: 'POST',
        auth: true,
        body: payload,
    });
}

export function updateCustomer(customerId, payload) {
    return apiRequest(`/api/customers/${customerId}`, {
        method: 'PUT',
        auth: true,
        body: payload,
    });
}

export function deleteCustomer(customerId) {
    return apiRequest(`/api/customers/${customerId}`, {
        method: 'DELETE',
        auth: true,
    });
}
