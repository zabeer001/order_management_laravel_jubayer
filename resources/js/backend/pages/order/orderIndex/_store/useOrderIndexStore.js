import { create } from 'zustand';

const DEFAULT_FILTERS = {
    page: 1,
    search: '',
    status: 'all',
    deliveryStatus: 'all',
    perPage: 15,
};

function parsePositiveInteger(value, fallback) {
    const parsed = Number(value);

    return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

function buildOrderIndexUrl(state) {
    const params = new URLSearchParams();

    if (state.page > 1) {
        params.set('page', String(state.page));
    }

    if (state.search) {
        params.set('search', state.search);
    }

    if (state.status && state.status !== 'all') {
        params.set('status', state.status);
    }

    if (state.deliveryStatus && state.deliveryStatus !== 'all') {
        params.set('delivery_status', state.deliveryStatus);
    }

    if (state.perPage !== DEFAULT_FILTERS.perPage) {
        params.set('per_page', String(state.perPage));
    }

    const query = params.toString();
    return query ? `/dashboard/order?${query}` : '/dashboard/order';
}

function syncUrl(state) {
    if (typeof window === 'undefined') {
        return;
    }

    window.history.replaceState({}, '', buildOrderIndexUrl(state));
}

function getFiltersFromUrl() {
    if (typeof window === 'undefined') {
        return DEFAULT_FILTERS;
    }

    const params = new URLSearchParams(window.location.search);

    return {
        page: parsePositiveInteger(params.get('page'), DEFAULT_FILTERS.page),
        search: params.get('search') || DEFAULT_FILTERS.search,
        status: params.get('status') || DEFAULT_FILTERS.status,
        deliveryStatus: params.get('delivery_status') || DEFAULT_FILTERS.deliveryStatus,
        perPage: parsePositiveInteger(params.get('per_page'), DEFAULT_FILTERS.perPage),
    };
}

const initialFilters = getFiltersFromUrl();

const useOrderIndexStore = create((set, get) => ({
    page: initialFilters.page,
    searchValue: initialFilters.search,
    activeSearch: initialFilters.search,
    statusValue: initialFilters.status,
    activeStatus: initialFilters.status,
    deliveryStatusValue: initialFilters.deliveryStatus,
    activeDeliveryStatus: initialFilters.deliveryStatus,
    perPage: initialFilters.perPage,

    hydrateFromUrl: () => {
        const filters = getFiltersFromUrl();
        const nextState = {
            page: filters.page,
            searchValue: filters.search,
            activeSearch: filters.search,
            statusValue: filters.status,
            activeStatus: filters.status,
            deliveryStatusValue: filters.deliveryStatus,
            activeDeliveryStatus: filters.deliveryStatus,
            perPage: filters.perPage,
        };

        set(nextState);
    },

    setSearchValue: (searchValue) => set({ searchValue }),
    setStatusValue: (statusValue) => set({ statusValue }),
    setDeliveryStatusValue: (deliveryStatusValue) => set({ deliveryStatusValue }),
    setPerPage: (perPage) => set({ perPage: parsePositiveInteger(perPage, DEFAULT_FILTERS.perPage) }),

    applyFilters: () => {
        const state = get();
        const nextState = {
            page: 1,
            activeSearch: state.searchValue.trim(),
            activeStatus: state.statusValue,
            activeDeliveryStatus: state.deliveryStatusValue,
        };

        set(nextState);
        syncUrl({
            ...state,
            ...nextState,
            search: nextState.activeSearch,
            status: nextState.activeStatus,
            deliveryStatus: nextState.activeDeliveryStatus,
        });
    },

    setPage: (page) => {
        const state = get();
        const nextPage = parsePositiveInteger(page, DEFAULT_FILTERS.page);

        set({ page: nextPage });
        syncUrl({
            page: nextPage,
            search: state.activeSearch,
            status: state.activeStatus,
            deliveryStatus: state.activeDeliveryStatus,
            perPage: state.perPage,
        });
    },

    resetFilters: () => {
        set({
            page: DEFAULT_FILTERS.page,
            searchValue: DEFAULT_FILTERS.search,
            activeSearch: DEFAULT_FILTERS.search,
            statusValue: DEFAULT_FILTERS.status,
            activeStatus: DEFAULT_FILTERS.status,
            deliveryStatusValue: DEFAULT_FILTERS.deliveryStatus,
            activeDeliveryStatus: DEFAULT_FILTERS.deliveryStatus,
            perPage: DEFAULT_FILTERS.perPage,
        });
        syncUrl(DEFAULT_FILTERS);
    },
}));

export default useOrderIndexStore;
