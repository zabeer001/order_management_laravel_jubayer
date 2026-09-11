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
                <h2 className="text-lg font-bold">Customer</h2>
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
