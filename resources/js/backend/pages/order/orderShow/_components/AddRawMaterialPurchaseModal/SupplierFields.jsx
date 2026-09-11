import React from 'react';

function SupplierFields({ form, suppliers, isSearching, selectedSupplier, updateField, selectSupplier }) {
    const supplierMobile = String(form.supplier_mobile || '').trim();
    const showSupplierMatches = supplierMobile.length > 0 && !selectedSupplier && (isSearching || suppliers.length > 0);
    const onFieldChange = (event) => {
        const { name, value } = event.target;
        updateField(name, value);
    };

    return (
        <div className="md:col-span-3">
            <h4 className="mb-3 font-bold">Supplier Information</h4>
            <div className="grid gap-4 md:grid-cols-3">
                <div className="form-control">
                    <span className="label-text mb-2">Supplier Mobile</span>
                    <input type="text" name="supplier_mobile" className="input input-bordered w-full" value={form.supplier_mobile} onChange={onFieldChange} />
                    {selectedSupplier ? (
                        <div className="mt-2 rounded-lg border border-success/30 bg-success/10 px-3 py-2 text-xs text-success">
                            Selected: {selectedSupplier.company_name || form.supplier_company_name || '-'} / {selectedSupplier.mobile || form.supplier_mobile || '-'}
                        </div>
                    ) : null}
                    {showSupplierMatches ? (
                        <div className="mt-2 overflow-hidden rounded-lg border border-base-300 bg-base-100 shadow-sm">
                            {isSearching ? <div className="px-3 py-2 text-sm text-base-content/60">Searching suppliers...</div> : null}
                            {!isSearching && suppliers.map((supplier) => (
                                <button
                                    key={supplier.id}
                                    type="button"
                                    className="block w-full border-b border-base-200 px-3 py-2 text-left last:border-b-0 hover:bg-base-200"
                                    onClick={() => selectSupplier(supplier)}
                                >
                                    <span className="block text-sm font-semibold">{supplier.mobile || '-'}</span>
                                    <span className="block text-xs text-base-content/60">{supplier.company_name || '-'} · {supplier.email || supplier.contact_person || '-'}</span>
                                </button>
                            ))}
                        </div>
                    ) : null}
                </div>
                <label className="form-control">
                    <span className="label-text mb-2">Supplier Company</span>
                    <input type="text" name="supplier_company_name" className="input input-bordered w-full" value={form.supplier_company_name} onChange={onFieldChange} />
                </label>
                <label className="form-control">
                    <span className="label-text mb-2">Supplier Type</span>
                    <select name="supplier_type" className="select select-bordered w-full" value={form.supplier_type} onChange={onFieldChange}>
                        <option value="local">Local</option>
                        <option value="foreign">Foreign</option>
                        <option value="both">Both</option>
                    </select>
                </label>
                <label className="form-control">
                    <span className="label-text mb-2">Contact Person</span>
                    <input type="text" name="supplier_contact_person" className="input input-bordered w-full" value={form.supplier_contact_person} onChange={onFieldChange} />
                </label>
                <label className="form-control">
                    <span className="label-text mb-2">Email</span>
                    <input type="email" name="supplier_email" className="input input-bordered w-full" value={form.supplier_email} onChange={onFieldChange} />
                </label>
                <label className="form-control">
                    <span className="label-text mb-2">Country</span>
                    <input type="text" name="supplier_country" className="input input-bordered w-full" value={form.supplier_country} onChange={onFieldChange} />
                </label>
                <label className="form-control md:col-span-3">
                    <span className="label-text mb-2">Address</span>
                    <textarea name="supplier_address" className="textarea textarea-bordered min-h-20 w-full" value={form.supplier_address} onChange={onFieldChange} />
                </label>
                <label className="form-control md:col-span-3">
                    <span className="label-text mb-2">Supplier Notes</span>
                    <textarea name="supplier_notes" className="textarea textarea-bordered min-h-20 w-full" value={form.supplier_notes} onChange={onFieldChange} />
                </label>
            </div>
        </div>
    );
}

export default SupplierFields;
