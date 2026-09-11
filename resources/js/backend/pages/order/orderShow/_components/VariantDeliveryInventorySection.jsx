import React from 'react';
import useOrderShowStore from '../_store/useOrderShowStore';
import { formatNumber } from '../_utils/orderShowFormatters';
import SectionCard from './SectionCard';
import SectionTitle from './SectionTitle';

function VariantDeliveryInventorySection() {
    const inventory = useOrderShowStore((state) => state.variantDeliveryInventory);
    const variants = inventory?.variants || [];
    const legacy = inventory?.legacy_unallocated || [];

    if (!variants.length && !legacy.length) {
        return null;
    }

    return (
        <SectionCard>
            <SectionTitle>Variant Delivery Inventory</SectionTitle>

            {legacy.length ? (
                <div className="alert alert-warning mt-4 py-3 text-sm">
                    {formatNumber(legacy.reduce((total, line) => total + Number(line.quantity || 0), 0))} remains in legacy challans without a variant allocation.
                </div>
            ) : null}

            <div className="mt-4 overflow-x-auto">
                <table className="table table-zebra table-sm">
                    <thead>
                        <tr>
                            <th>Item / Variant</th>
                            <th className="text-right">Ordered</th>
                            <th className="text-right">Sent</th>
                            <th className="text-right">Remaining</th>
                            <th>Challan History</th>
                        </tr>
                    </thead>
                    <tbody>
                        {variants.map((variant) => (
                            <tr key={variant.order_item_style_id}>
                                <td>
                                    <p className="font-semibold">{variant.item_name || variant.item_code || 'Order item'} · Variant #{variant.variant_number}</p>
                                    {Object.keys(variant.custom_fields || {}).length ? (
                                        <p className="text-xs text-base-content/60">
                                            {Object.entries(variant.custom_fields).map(([key, value]) => `${key}: ${value}`).join(' · ')}
                                        </p>
                                    ) : null}
                                </td>
                                <td className="text-right">{formatNumber(variant.ordered_qty)} {variant.unit || ''}</td>
                                <td className="text-right">{formatNumber(variant.delivered_qty)} {variant.unit || ''}</td>
                                <td className="text-right font-semibold">{formatNumber(variant.remaining_qty)} {variant.unit || ''}</td>
                                <td>
                                    {variant.history?.length ? (
                                        <details>
                                            <summary className="cursor-pointer text-xs text-primary">{variant.history.length} challan(s)</summary>
                                            <div className="mt-2 space-y-1 text-xs">
                                                {variant.history.map((entry) => (
                                                    <p key={`${variant.order_item_style_id}-${entry.challan_id}`}>
                                                        <span className="font-semibold">{entry.challan_number || `#${entry.challan_id}`}</span>
                                                        {' · '}{entry.challan_date || '-'} · {entry.status} · {formatNumber(entry.quantity)} {entry.unit || variant.unit || ''}
                                                    </p>
                                                ))}
                                            </div>
                                        </details>
                                    ) : '-'}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </SectionCard>
    );
}

export default VariantDeliveryInventorySection;
