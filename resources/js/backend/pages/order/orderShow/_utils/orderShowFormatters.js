export function formatDate(value) {
    if (!value) {
        return '-';
    }

    return new Intl.DateTimeFormat('en', {
        year: 'numeric',
        month: 'short',
        day: '2-digit',
    }).format(new Date(value));
}

export function formatMoney(value, currency = 'BDT') {
    const currencyCode = String(currency || 'BDT').trim().toUpperCase();

    return formatAmount(value, currencyCode);
}

export function formatItemMoney(value, currency = 'BDT') {
    const currencyCode = String(currency || 'BDT').trim().toUpperCase();

    return formatItemAmount(value, currencyCode);
}

export function formatNumber(value) {
    return formatGlobalNumber(value);
}

export function formatQuantityWithUnit(quantity, unit) {
    return `${formatNumber(quantity)} ${unit || ''}`.trim();
}

export function titleize(value) {
    if (!value) {
        return '-';
    }

    return String(value)
        .replaceAll('_', ' ')
        .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export function badgeClass(value) {
    const toneMap = {
        completed: 'badge-success',
        delivered: 'badge-success',
        paid: 'badge-success',
        confirmed: 'badge-info',
        processing: 'badge-warning',
        partial: 'badge-warning',
        unpaid: 'badge-warning',
        pending: 'badge-ghost',
        draft: 'badge-ghost',
        cancelled: 'badge-error',
    };

    return `badge ${toneMap[value] || 'badge-outline'} badge-outline whitespace-nowrap`;
}
import { formatAmount, formatItemAmount, formatNumber as formatGlobalNumber } from '@/shared/numberFormat';
