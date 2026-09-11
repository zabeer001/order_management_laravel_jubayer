export const AUTH_STATE_CHANGED_EVENT = 'auth-state-changed';

function dispatchAuthStateChanged() {
    if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event(AUTH_STATE_CHANGED_EVENT));
    }
}

export function getAccessToken() {
    return localStorage.getItem('access_token');
}

export function hasStoredSession() {
    return Boolean(getAccessToken());
}

export function getStoredRole() {
    return (localStorage.getItem('role') || 'user').toLowerCase();
}

export function setAccessToken(token) {
    if (token) {
        localStorage.setItem('access_token', token);
        dispatchAuthStateChanged();
    }
}

export function setRole(role) {
    if (role) {
        localStorage.setItem('role', role);
        dispatchAuthStateChanged();
    }
}

export function clearSession() {
    localStorage.removeItem('access_token');
    localStorage.removeItem('role');
    dispatchAuthStateChanged();
}

function buildHeaders({ auth = false, headers = {}, body }) {
    const merged = {
        Accept: 'application/json',
        ...headers,
    };

    if (!(body instanceof FormData)) {
        merged['Content-Type'] = merged['Content-Type'] || 'application/json';
    }

    if (auth) {
        const token = getAccessToken();
        if (token) {
            merged.Authorization = `Bearer ${token}`;
        }
    }

    return merged;
}

export async function apiRequest(url, options = {}) {
    const { method = 'GET', body, auth = false, headers = {} } = options;

    const response = await fetch(url, {
        method,
        headers: buildHeaders({ auth, headers, body }),
        body: body instanceof FormData ? body : body ? JSON.stringify(body) : undefined,
    });

    const contentType = response.headers.get('content-type') || '';
    const payload = contentType.includes('application/json')
        ? await response.json()
        : await response.text();

    if (!response.ok) {
        if (auth && response.status === 401) {
            clearSession();
        }

        const validationMessages = payload?.errors && typeof payload.errors === 'object'
            ? Object.values(payload.errors)
                .flat()
                .map((message) => String(message || '').trim())
                .filter(Boolean)
            : [];
        const message = validationMessages.length
            ? [...new Set(validationMessages)].join(' ')
            : (payload?.message || payload?.error || 'Request failed.');
        const error = new Error(message);
        error.status = response.status;
        error.payload = payload;
        error.validationErrors = payload?.errors || {};
        throw error;
    }

    return payload;
}

export async function refreshToken() {
    const payload = await apiRequest('/api/refresh', { method: 'POST', auth: true });
    const token = payload?.data?.access_token;

    if (token) {
        setAccessToken(token);
    }

    return payload;
}
