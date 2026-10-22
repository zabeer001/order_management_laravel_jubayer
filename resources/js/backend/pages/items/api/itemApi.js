import { apiRequest } from '@/shared/apiClient';

function buildItemsUrl(params = {}) {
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

    if (params.currency) {
        query.set('currency', params.currency);
    }

    const queryString = query.toString();
    return queryString ? `/api/items?${queryString}` : '/api/items';
}

export function fetchItems(params = {}) {
    return apiRequest(buildItemsUrl(params), { method: 'GET', auth: true });
}

export function fetchItem(itemId) {
    return apiRequest(`/api/items/${itemId}`, { method: 'GET', auth: true });
}

export function createItem(payload) {
    return apiRequest('/api/items', {
        method: 'POST',
        auth: true,
        body: payload,
    });
}

export function updateItem(itemId, payload) {
    return apiRequest(`/api/items/${itemId}`, {
        method: 'PUT',
        auth: true,
        body: payload,
    });
}

export function deleteItem(itemId) {
    return apiRequest(`/api/items/${itemId}`, {
        method: 'DELETE',
        auth: true,
    });
}
