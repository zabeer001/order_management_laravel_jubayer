import React from 'react';
import CustomerFields from './CustomerFields';

function CustomerSection({
    form,
    onChange,
    customers,
    isSearching,
    selectedCustomerId,
    selectedCustomerName,
    customerSearchField,
    onSelectCustomer,
}) {
    return (
        <section className="card bg-base-100 shadow-xl">
            <div className="card-body">
                <div className="flex items-center gap-2">
                    <h2 className="text-lg font-bold">Customer</h2>
                    {selectedCustomerId ? <span className="badge badge-info badge-sm">Customer Master</span> : null}
                </div>
                <CustomerFields
                    form={form}
                    onChange={onChange}
                    customers={customers}
                    isSearching={isSearching}
                    selectedCustomerId={selectedCustomerId}
                    selectedCustomerName={selectedCustomerName}
                    customerSearchField={customerSearchField}
                    onSelectCustomer={onSelectCustomer}
                />
            </div>
        </section>
    );
}

export default CustomerSection;
