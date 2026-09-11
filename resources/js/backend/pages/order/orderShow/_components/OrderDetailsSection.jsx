import React from 'react';
import { badgeClass, formatDate, formatMoney, formatNumber, titleize } from '../_utils/orderShowFormatters';
import useOrderShowStore from '../_store/useOrderShowStore';
import DetailRow from './DetailRow';
import SectionTitle from './SectionTitle';

function OrderDetailsSection() {
    const order = useOrderShowStore((state) => state.order);
    const currency = useOrderShowStore((state) => state.currency);

    if (!order) {
        return null;
    }

    return (
        <section>
            <SectionTitle>Order Details</SectionTitle>
            <div className="grid gap-3 md:grid-cols-3">
                <DetailRow label="Status" value={<span className={badgeClass(order.status)}>{titleize(order.status)}</span>} />
                <DetailRow label="Delivery Status" value={<span className={badgeClass(order.delivery_status)}>{titleize(order.delivery_status)}</span>} />
                <DetailRow label="Order Date" value={formatDate(order.order_date)} />
                <DetailRow label="Delivery Date" value={formatDate(order.delivery_date)} />
                <DetailRow label="PO Number" value={order.po_number} />
                <DetailRow label="Work Order" value={order.work_order_number} />
                <DetailRow label="Reference" value={order.reference_number} />
                <DetailRow label="Payment Type" value={titleize(order.payment_type)} />
                <DetailRow label="Material Amount" value={formatMoney(order.material_amount, currency)} />
                <DetailRow label="Order Total" value={formatMoney(order.total_amount, currency)} />
                <DetailRow label="Ordered Qty" value={formatNumber(order.ordered_qty)} />
                <DetailRow label="PP Qty" value={formatNumber(order.pp_qty)} />
                <DetailRow label="Yarn Qty" value={formatNumber(order.yarn_qty)} />
            </div>
        </section>
    );
}

export default OrderDetailsSection;
