import React, { useMemo, useState } from 'react';
import { formatDate, formatMoney, titleize } from '../_utils/orderShowFormatters';
import useSectionPagination from '../_hooks/useSectionPagination';
import useOrderShowStore from '../_store/useOrderShowStore';
import AddPaymentModal from './AddPaymentModal';
import SectionCard from './SectionCard';
import SectionPagination from './SectionPagination';
import SectionTitle from './SectionTitle';
import SimpleList from './SimpleList';

function PaymentsSection() {
    const [isAddPaymentOpen, setIsAddPaymentOpen] = useState(false);
    const order = useOrderShowStore((state) => state.order);
    const invoices = useOrderShowStore((state) => state.invoices);
    const payments = useOrderShowStore((state) => state.payments);
    const currency = useOrderShowStore((state) => state.currency);
    const paymentPagination = useSectionPagination(payments, 3);
    const invoiceById = useMemo(() => new Map(invoices.map((invoice) => [Number(invoice.id), invoice])), [invoices]);

    return (
        <SectionCard className="h-[28rem]" bodyClassName="flex min-h-0 flex-col overflow-hidden">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                <SectionTitle>Payments</SectionTitle>
                <button
                    type="button"
                    className="btn btn-sm btn-neutral text-neutral-content"
                    onClick={() => setIsAddPaymentOpen(true)}
                    disabled={!order || invoices.length === 0}
                >
                    Add Payment
                </button>
            </div>
            <div className="flex min-h-0 flex-1 flex-col gap-3">
                <div className="h-[17rem] w-full overflow-hidden">
                    <SimpleList
                        rows={paymentPagination.paginatedRows}
                        emptyText="No payments found."
                        renderRow={(payment) => {
                            const invoice = invoiceById.get(Number(payment.invoice_id));

                            return (
                                <div key={payment.id} className="min-h-20 w-full rounded-lg border border-base-300 bg-base-200 p-4">
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <div className="min-w-0">
                                            <p className="font-semibold">{formatMoney(payment.paid_amount, invoice?.currency || currency)}</p>
                                            <p className="mt-1 truncate text-xs text-base-content/60">{invoice?.invoice_number || 'Invoice'}</p>
                                        </div>
                                        <span className="badge badge-outline whitespace-nowrap">{titleize(payment.payment_method)}</span>
                                    </div>
                                    <p className="mt-2 truncate text-sm text-base-content/70">
                                        {formatDate(payment.payment_date)} · Ref: {payment.reference_number || '-'}
                                    </p>
                                </div>
                            );
                        }}
                    />
                </div>
                <SectionPagination
                    page={paymentPagination.page}
                    lastPage={paymentPagination.lastPage}
                    from={paymentPagination.from}
                    to={paymentPagination.to}
                    total={paymentPagination.total}
                    onPageChange={paymentPagination.setPage}
                />
            </div>
            {isAddPaymentOpen ? (
                <AddPaymentModal
                    isOpen={isAddPaymentOpen}
                    onClose={() => setIsAddPaymentOpen(false)}
                    order={order}
                    invoices={invoices}
                    currency={currency}
                />
            ) : null}
        </SectionCard>
    );
}

export default PaymentsSection;
