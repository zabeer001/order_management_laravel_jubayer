import React from 'react';
import useOrderShowStore from '../_store/useOrderShowStore';
import { titleize } from '../_utils/orderShowFormatters';
import DetailRow from './DetailRow';
import SectionTitle from './SectionTitle';

function CustomerDetailsSection() {
    const order = useOrderShowStore((state) => state.order);

    if (!order) {
        return null;
    }

    return (
        <section>
            <SectionTitle>Customer</SectionTitle>
            <div className="grid gap-3 md:grid-cols-3">
                <DetailRow label="Name" value={order.customer?.name} />
                <DetailRow label="Mobile" value={order.customer?.mobile} />
                <DetailRow label="Email" value={order.customer?.email} />
                <DetailRow label="BIN/VAT" value={order.customer?.bin_vat_number} />
                <DetailRow label="Attention Person" value={order.customer?.contact_person} />
                <DetailRow label="Payment Type" value={titleize(order.customer?.payment_type)} />
                <DetailRow label="Payment Currency" value={order.customer?.payment_currency} />
                <DetailRow label="Created By" value={order.creator?.name} />
            </div>
        </section>
    );
}

export default CustomerDetailsSection;
