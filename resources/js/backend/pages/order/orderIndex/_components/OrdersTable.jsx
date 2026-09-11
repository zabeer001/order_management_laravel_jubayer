import React from 'react';
import Link from '@/shared/CachedLink';
import { Edit3, Eye, Trash2 } from 'lucide-react';
import { badgeClass, formatDate, formatMoney, titleize } from '../_utils/orderIndexFormatters';

function OrdersTable({ orders, onDelete, isDeleting }) {
    return (
        <div className="overflow-x-auto">
            <table className="table w-full">
                <thead>
                    <tr>
                        <th>Order</th>
                        <th>Customer</th>
                        <th>Date</th>
                        <th>Items</th>
                        <th>Amount</th>
                        <th>Status</th>
                        <th>Delivery</th>
                        <th className="text-right">Actions</th>
                    </tr>
                </thead>
                <tbody>
                    {orders.length === 0 ? (
                        <tr>
                            <td colSpan={8} className="py-8 text-center text-base-content/70">
                                No orders found.
                            </td>
                        </tr>
                    ) : (
                        orders.map((order) => (
                            <tr key={order.id}>
                                <td>
                                    <div className="font-semibold">{order.order_number}</div>
                                    <div className="text-xs text-base-content/60">
                                        PO: {order.po_number || '-'}
                                    </div>
                                </td>
                                <td>
                                    <div className="font-medium">{order.customer?.name || '-'}</div>
                                    <div className="text-xs text-base-content/60">{order.customer?.mobile || order.customer?.email || '-'}</div>
                                </td>
                                <td className="whitespace-nowrap">{formatDate(order.order_date)}</td>
                                <td className="whitespace-nowrap">{order.items_count || 0}</td>
                                <td className="whitespace-nowrap">{formatMoney(order.total_amount, order.currency || 'BDT')}</td>
                                <td>
                                    <span className={badgeClass(order.status)}>{titleize(order.status)}</span>
                                </td>
                                <td>
                                    <span className={badgeClass(order.delivery_status, 'delivery')}>{titleize(order.delivery_status)}</span>
                                </td>
                                <td className="text-right">
                                    <div className="flex justify-end gap-1">
                                        <Link href={`/dashboard/order/${order.id}`} className="btn btn-xs btn-outline" aria-label={`View ${order.order_number}`}>
                                            <Eye className="size-3.5" />
                                        </Link>
                                        <Link href={`/dashboard/order/${order.id}/edit`} className="btn btn-xs btn-info btn-outline" aria-label={`Edit ${order.order_number}`}>
                                            <Edit3 className="size-3.5" />
                                        </Link>
                                        <button type="button" className="btn btn-xs btn-error btn-outline" onClick={() => onDelete(order)} disabled={isDeleting} aria-label={`Delete ${order.order_number}`}>
                                            <Trash2 className="size-3.5" />
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        ))
                    )}
                </tbody>
            </table>
        </div>
    );
}

export default OrdersTable;
