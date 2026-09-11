import { create } from 'zustand';

const emptyState = {
    order: null,
    sections: {},
    items: [],
    deliveryChallans: [],
    invoices: [],
    payments: [],
    rawMaterialPurchases: [],
    proformaInvoice: null,
    invoice: null,
    deliveryProgress: {},
    variantDeliveryInventory: { variants: [], legacy_unallocated: [] },
    paymentSummary: {},
    orderitemsPagination: 4,
    currency: 'BDT',
};

function normalizeOrderPayload(payload = {}) {
    const order = payload.order || null;
    const sections = payload.sections || {};
    const proformaInvoice = sections.proforma_invoice || null;
    const invoices = Array.isArray(sections.invoices) ? sections.invoices : (sections.invoice ? [sections.invoice] : []);
    const invoice = sections.invoice || invoices[0] || null;

    return {
        order,
        sections,
        items: Array.isArray(sections.order_items) ? sections.order_items : [],
        deliveryChallans: Array.isArray(sections.delivery_challans) ? sections.delivery_challans : [],
        invoices,
        payments: Array.isArray(sections.payments) ? sections.payments : [],
        rawMaterialPurchases: Array.isArray(sections.raw_material_purchases) ? sections.raw_material_purchases : [],
        proformaInvoice,
        invoice,
        deliveryProgress: payload.delivery_progress || {},
        variantDeliveryInventory: payload.variant_delivery_inventory || { variants: [], legacy_unallocated: [] },
        paymentSummary: payload.payment_summary || {},
        orderitemsPagination: Number(sections.orderitemsPagination) || 4,
        currency: order?.currency || invoice?.currency || proformaInvoice?.currency || 'BDT',
    };
}

function normalizePurchase(form, order, supplierId) {
    const isLc = form.payment_mode === 'lc';

    return {
        supplier_id: supplierId,
        order_id: Number(order.id),
        purchase_number: form.purchase_number,
        source_type: form.source_type,
        payment_mode: form.payment_mode,
        lc_type: isLc ? 'own_lc' : null,
        purchase_date: form.purchase_date || null,
        currency: form.currency || 'BDT',
        exchange_rate: Number(form.exchange_rate || 1),
        tax_amount: Number(form.tax_amount || 0),
        shipping_cost: Number(form.shipping_cost || 0),
        customs_cost: Number(form.customs_cost || 0),
        other_cost: Number(form.other_cost || 0),
        status: 'draft',
        remarks: form.remarks || null,
        lc_number: isLc ? form.lc_number : null,
        lc_bank_name: isLc ? form.lc_bank_name : null,
        lc_value: isLc ? Number(form.lc_value || 0) : null,
        lc_currency: isLc ? form.lc_currency || form.currency : null,
        lc_charges: isLc ? Number(form.lc_charges || 0) : 0,
        items: form.items.map((item) => ({
            raw_material_id: Number(item.raw_material_id),
            received_quantity: Number(item.received_quantity || 0),
            description: item.description || null,
            unit: item.unit || null,
            quantity: Number(item.quantity || 0),
            remarks: item.remarks || null,
        })),
    };
}

const useOrderShowStore = create((set) => ({
    ...emptyState,

    setOrderPayload: (payload) => set(normalizeOrderPayload(payload)),
    resetOrderShow: () => set({ ...emptyState }),
}));

export { normalizePurchase };
export default useOrderShowStore;
