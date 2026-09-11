import React from 'react';
import { FileText, ReceiptText, Truck } from 'lucide-react';
import { formatMoney, formatNumber, titleize } from '../_utils/orderShowFormatters';
import useOrderShowStore from '../_store/useOrderShowStore';
import SummaryCard from './SummaryCard';

function OrderSummaryCards() {
    const deliveryProgress = useOrderShowStore((state) => state.deliveryProgress);
    const paymentSummary = useOrderShowStore((state) => state.paymentSummary);
    const order = useOrderShowStore((state) => state.order);
    const currency = useOrderShowStore((state) => state.currency);
    const dueAmount = order?.due_amount ?? paymentSummary.due_total;

    return (
        <div className="grid gap-4 md:grid-cols-3">
            <SummaryCard
                icon={FileText}
                label="Ordered Qty"
                value={formatNumber(deliveryProgress.ordered_qty)}
                hint={`${formatNumber(deliveryProgress.remaining_qty)} remaining`}
            />
            <SummaryCard
                icon={Truck}
                label="Delivered Qty"
                value={formatNumber(deliveryProgress.delivered_qty)}
                hint={titleize(order?.delivery_status)}
            />
            <SummaryCard
                icon={ReceiptText}
                label="Due Total"
                value={formatMoney(dueAmount, currency)}
                hint={`${formatMoney(paymentSummary.paid_total, currency)} paid`}
            />
        </div>
    );
}

export default OrderSummaryCards;
