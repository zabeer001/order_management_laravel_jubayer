import { calculateItemLineTotal } from '@/shared/numberFormat';

export const EMPTY_CUSTOMER_FORM = {
    name: '',
    contact_person: '',
    mobile: '',
    email: '',
    bin_vat_number: '',
    payment_type: '',
    payment_currency: 'BDT',
    payment_terms: '',
    address: '',
    shipping_address: '',
    notes: '',
};

export const EMPTY_ORDER_FORM = {
    customer_id: '',
    order_number: '',
    order_date: '',
    delivery_date: '',
    po_number: '',
    work_order_number: '',
    reference_number: '',
    file_reference: '',
    currency: 'BDT',
    payment_type: '',
    ordered_qty: '',
    pp_qty: '',
    yarn_qty: '',
    material_amount: '',
    status: 'draft',
    delivery_status: 'pending',
    remarks: '',
    items: [],
};

function numberOrNull(value) {
    return value === '' || value === null || value === undefined ? null : Number(value);
}

function padDatePart(value) {
    return String(value).padStart(2, '0');
}

export function generateOrderNumber(date = new Date()) {
    const year = date.getFullYear();
    const month = padDatePart(date.getMonth() + 1);
    const day = padDatePart(date.getDate());
    const hours = padDatePart(date.getHours());
    const minutes = padDatePart(date.getMinutes());
    const seconds = padDatePart(date.getSeconds());

    return `ODR-${year}${month}${day}-${hours}${minutes}${seconds}`;
}

export function normalizeOrderPayload(form, customer) {
    return {
        customer,
        order_number: form.order_number,
        order_date: form.order_date || null,
        delivery_date: form.delivery_date || null,
        po_number: form.po_number || null,
        work_order_number: form.work_order_number || null,
        reference_number: form.reference_number || null,
        file_reference: form.file_reference || null,
        currency: customer?.payment_currency || 'BDT',
        payment_type: customer?.payment_type || null,
        ordered_qty: Array.isArray(form.items) && form.items.length
            ? form.items.reduce((orderTotal, item) => {
                const styles = Array.isArray(item.styles) ? item.styles : [];

                if (styles.length) {
                    return orderTotal + styles.reduce((itemTotal, style) => {
                        const quantityField = (style.custom_fields || []).find((field) => String(field.key || '').trim().toLowerCase() === 'quantity');
                        const quantity = Number(quantityField?.value);
                        return Number.isFinite(quantity) && quantity >= 0 ? itemTotal + quantity : itemTotal;
                    }, 0);
                }

                const quantity = Number(item.quantity);
                return Number.isFinite(quantity) && quantity >= 0 ? orderTotal + quantity : orderTotal;
            }, 0)
            : numberOrNull(form.ordered_qty),
        pp_qty: numberOrNull(form.pp_qty),
        yarn_qty: numberOrNull(form.yarn_qty),
        material_amount: numberOrNull(form.material_amount),
        status: form.status || 'draft',
        delivery_status: form.delivery_status || 'pending',
        remarks: form.remarks || null,
        items: Array.isArray(form.items) ? form.items
            .filter((item) => item.item_code || item.item_name || item.description)
            .map((item) => {
                const styles = Array.isArray(item.styles) ? item.styles
                    .filter((style) => style.style_name)
                    .map((style) => {
                        const quantityField = (style.custom_fields || []).find((field) => String(field.key || '').trim().toLowerCase() === 'quantity');
                        const customQuantity = Number(quantityField?.value);
                        const styleQuantity = quantityField?.value !== '' && Number.isFinite(customQuantity) && customQuantity >= 0
                            ? customQuantity
                            : 0;
                        const styleUnitPrice = Number(style.unit_price || 0);

                        return {
                            id: style.id || null,
                            style_name: style.style_name,
                            style_code: style.style_code || null,
                            color: style.color || null,
                            size: style.size || null,
                            quantity: styleQuantity,
                            unit_price: styleUnitPrice,
                            line_total: style.line_total === '' ? calculateItemLineTotal(styleQuantity, styleUnitPrice) : Number(style.line_total || 0),
                            custom_fields: Array.isArray(style.custom_fields) ? style.custom_fields.reduce((fields, field) => {
                                const key = String(field.key || '').trim();

                                if (key) {
                                    fields[key] = field.value || '';
                                }

                                return fields;
                            }, {}) : {},
                            remarks: style.remarks || null,
                        };
                    }) : [];
                const quantity = styles.length
                    ? styles.reduce((total, style) => total + style.quantity, 0)
                    : Number(item.quantity || 0);
                const unitPrice = Number(item.unit_price || 0);

                return {
                    id: item.id || null,
                    item_code: item.item_code || null,
                    item_name: item.item_name || null,
                    item_type: item.item_type || null,
                    color: item.color || null,
                    description: item.description || null,
                    size_type: item.size_type || null,
                    currency: item.currency || null,
                    hh_code: item.hh_code || null,
                    weight: numberOrNull(item.weight),
                    quantity,
                    unit: item.unit || null,
                    unit_price: unitPrice,
                    line_total: item.line_total === '' ? calculateItemLineTotal(quantity, unitPrice) : Number(item.line_total || 0),
                    remarks: item.remarks || null,
                    styles,
                };
            }) : [],
    };
}

export function normalizeCustomerPayload(customerForm) {
    const mobile = String(customerForm.mobile || '').trim();

    return {
        name: customerForm.name,
        contact_person: customerForm.contact_person || null,
        mobile: mobile || null,
        email: customerForm.email || null,
        bin_vat_number: customerForm.bin_vat_number || null,
        payment_type: customerForm.payment_type || null,
        payment_currency: customerForm.payment_currency || 'BDT',
        payment_terms: customerForm.payment_terms || null,
        address: customerForm.address || null,
        shipping_address: customerForm.shipping_address || null,
        notes: customerForm.notes || null,
    };
}

export function customerFormFromCustomer(customer) {
    return {
        name: customer.name || '',
        contact_person: customer.contact_person || '',
        mobile: customer.mobile || '',
        email: customer.email || '',
        bin_vat_number: customer.bin_vat_number || '',
        payment_type: customer.payment_type || '',
        payment_currency: customer.payment_currency || 'BDT',
        payment_terms: customer.payment_terms || '',
        address: customer.address || '',
        shipping_address: customer.shipping_address || customer.delivery_address || '',
        notes: customer.notes || '',
    };
}
