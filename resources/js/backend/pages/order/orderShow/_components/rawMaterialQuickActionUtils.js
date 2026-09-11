async function findSupplierByMobile(fetchSuppliers, mobile) {
    const normalizedMobile = String(mobile || '').trim();
    if (!normalizedMobile) return null;

    const response = await fetchSuppliers({ search: normalizedMobile, per_page: 25 });
    const suppliers = response?.data?.data || [];

    return suppliers.find((supplier) => String(supplier.mobile || '').trim() === normalizedMobile) || null;
}

async function findOrCreateSupplier({ fetchSuppliers, createSupplier, supplier }) {
    const existingSupplier = await findSupplierByMobile(fetchSuppliers, supplier.mobile);
    if (existingSupplier) return existingSupplier;

    const response = await createSupplier({
        company_name: supplier.company_name,
        contact_person: supplier.contact_person || null,
        mobile: supplier.mobile,
        email: supplier.email || null,
        country: supplier.country || null,
        supplier_type: supplier.supplier_type || 'local',
        address: supplier.address || null,
        notes: supplier.notes || null,
        is_active: true,
    });

    return response?.data;
}

export { findOrCreateSupplier, findSupplierByMobile };
