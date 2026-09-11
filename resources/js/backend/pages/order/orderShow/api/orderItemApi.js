import { apiRequest } from '@/shared/apiClient';

export function createOrderItem(payload) {
    return apiRequest('/api/order-items', {
        method: 'POST',
        auth: true,
        body: payload,
    });
}

export function updateOrderItem(orderItemId, payload) {
    return apiRequest(`/api/order-items/${orderItemId}`, {
        method: 'PUT',
        auth: true,
        body: payload,
    });
}
