import { apiRequest } from '@/shared/apiClient';

function url(path, params = {}) {
    const query = new URLSearchParams();

    Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
            query.set(key, String(value));
        }
    });

    const queryString = query.toString();
    return queryString ? `${path}?${queryString}` : path;
}

export const fetchRawMaterials = (params = {}) => apiRequest(url('/api/raw-materials', params), { method: 'GET', auth: true });
export const fetchRawMaterial = (rawMaterialId) => apiRequest(`/api/raw-materials/${rawMaterialId}`, { method: 'GET', auth: true });
export const createRawMaterial = (payload) => apiRequest('/api/raw-materials', { method: 'POST', auth: true, body: payload });
export const updateRawMaterial = (rawMaterialId, payload) => apiRequest(`/api/raw-materials/${rawMaterialId}`, { method: 'PUT', auth: true, body: payload });
export const deleteRawMaterial = (rawMaterialId) => apiRequest(`/api/raw-materials/${rawMaterialId}`, { method: 'DELETE', auth: true });
export const fetchSuppliers = (params = {}) => apiRequest(url('/api/suppliers', params), { method: 'GET', auth: true });
export const fetchSupplier = (supplierId) => apiRequest(`/api/suppliers/${supplierId}`, { method: 'GET', auth: true });
export const createSupplier = (payload) => apiRequest('/api/suppliers', { method: 'POST', auth: true, body: payload });
export const updateSupplier = (supplierId, payload) => apiRequest(`/api/suppliers/${supplierId}`, { method: 'PUT', auth: true, body: payload });
export const deleteSupplier = (supplierId) => apiRequest(`/api/suppliers/${supplierId}`, { method: 'DELETE', auth: true });
export const fetchRawMaterialPurchases = (params = {}) => apiRequest(url('/api/raw-material-purchases', params), { method: 'GET', auth: true });
export const fetchRawMaterialPurchase = (purchaseId) => apiRequest(`/api/raw-material-purchases/${purchaseId}`, { method: 'GET', auth: true });
export const createRawMaterialPurchase = (payload) => apiRequest('/api/raw-material-purchases', { method: 'POST', auth: true, body: payload });
export const updateRawMaterialPurchase = (purchaseId, payload) => apiRequest(`/api/raw-material-purchases/${purchaseId}`, { method: 'PUT', auth: true, body: payload });
export const deleteRawMaterialPurchase = (purchaseId) => apiRequest(`/api/raw-material-purchases/${purchaseId}`, { method: 'DELETE', auth: true });
export const fetchRawMaterialStock = (params = {}) => apiRequest(url('/api/raw-material-stock', params), { method: 'GET', auth: true });
export const fetchRawMaterialAllocations = (params = {}) => apiRequest(url('/api/raw-material-allocations', params), { method: 'GET', auth: true });
export const fetchRawMaterialAllocation = (allocationId) => apiRequest(`/api/raw-material-allocations/${allocationId}`, { method: 'GET', auth: true });
export const createRawMaterialAllocation = (payload) => apiRequest('/api/raw-material-allocations', { method: 'POST', auth: true, body: payload });
export const updateRawMaterialAllocation = (allocationId, payload) => apiRequest(`/api/raw-material-allocations/${allocationId}`, { method: 'PUT', auth: true, body: payload });
