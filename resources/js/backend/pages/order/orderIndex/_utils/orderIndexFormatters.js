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
    return formatAmount(value, currency);
}

export function titleize(value) {
    if (!value) {
        return '-';
    }

    return String(value)
        .replaceAll('_', ' ')
        .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export function badgeClass(value, type = 'status') {
    const toneMap = {
        completed: 'badge-success',
        delivered: 'badge-success',
        confirmed: 'badge-info',
        processing: 'badge-warning',
        partial: 'badge-warning',
        pending: 'badge-ghost',
        draft: 'badge-ghost',
        cancelled: 'badge-error',
    };

    return `badge ${toneMap[value] || (type === 'delivery' ? 'badge-outline' : 'badge-neutral')} badge-outline whitespace-nowrap`;
}
import { formatAmount } from '@/shared/numberFormat';
