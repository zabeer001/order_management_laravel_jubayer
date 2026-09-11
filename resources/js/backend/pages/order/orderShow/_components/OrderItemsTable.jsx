import React from 'react';
import { formatItemMoney, formatNumber } from '../_utils/orderShowFormatters';
import useOrderShowStore from '../_store/useOrderShowStore';

function OrderItemsTable() {
    const items = useOrderShowStore((state) => state.items);
    const currency = useOrderShowStore((state) => state.currency);

    return (
        <div className="overflow-x-auto">
            <table className="table table-zebra w-full">
                <thead>
                    <tr>
                        <th>Item</th>
                        <th>Size</th>
                        <th className="text-right">Qty</th>
                        <th>Unit</th>
                        <th className="text-right">Unit Price</th>
                        <th className="text-right">Line Total</th>
                    </tr>
                </thead>
                <tbody>
                    {items.length === 0 ? (
                        <tr>
                            <td colSpan={6} className="py-6 text-center text-base-content/70">No items found.</td>
                        </tr>
                    ) : (
                        items.map((item) => (
                            <tr key={item.id}>
                                <td>
                                    <div className="font-semibold">{item.item_name || item.description || '-'}</div>
                                    {item.description && item.item_name ? <div className="text-xs text-base-content/60">{item.description}</div> : null}
                                </td>
                                <td>{item.size_type || '-'}</td>
                                <td className="text-right">{formatNumber(item.quantity)}</td>
                                <td>{item.unit || '-'}</td>
                                <td className="text-right">{formatItemMoney(item.unit_price, item.currency || currency)}</td>
                                <td className="text-right font-semibold">{formatItemMoney(item.line_total, item.currency || currency)}</td>
                            </tr>
                        ))
                    )}
                </tbody>
            </table>
        </div>
    );
}

export default OrderItemsTable;
