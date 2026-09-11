import React, { useState } from 'react';
import { Eye } from 'lucide-react';
import { badgeClass, formatDate, formatMoney, titleize } from '../_utils/orderShowFormatters';
import useSectionPagination from '../_hooks/useSectionPagination';
import useOrderShowStore from '../_store/useOrderShowStore';
import AddInvoiceModal from './AddInvoiceModal';
import AddProformaInvoiceModal from './AddProformaInvoiceModal';
import DetailRow from './DetailRow';
import InvoiceDetailsModal from './InvoiceDetailsModal';
import ProformaInvoiceDetailsModal from './ProformaInvoiceDetailsModal';
import SectionCard from './SectionCard';
import SectionPagination from './SectionPagination';
import SectionTitle from './SectionTitle';

function EmptyPanel({ children }) {
    return <p className="rounded-lg border border-base-300 bg-base-200 p-4 text-sm text-base-content/70">{children}</p>;
}

function InvoiceSections() {
    const [isAddProformaInvoiceOpen, setIsAddProformaInvoiceOpen] = useState(false);
    const [isAddInvoiceOpen, setIsAddInvoiceOpen] = useState(false);
    const [selectedProformaInvoice, setSelectedProformaInvoice] = useState(null);
    const [selectedInvoice, setSelectedInvoice] = useState(null);
    const order = useOrderShowStore((state) => state.order);
    const proformaInvoice = useOrderShowStore((state) => state.proformaInvoice);
    const invoices = useOrderShowStore((state) => state.invoices);
    const currency = useOrderShowStore((state) => state.currency);
    const invoicePagination = useSectionPagination(invoices, 3);

    return (
        <div className="grid gap-6 lg:grid-cols-2">
            <SectionCard className="min-h-[22rem]">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                    <SectionTitle>Proforma Invoice</SectionTitle>
                    {proformaInvoice ? (
                        <button
                            type="button"
                            className="btn btn-sm btn-outline"
                            onClick={() => setSelectedProformaInvoice(proformaInvoice)}
                            aria-label={`View ${proformaInvoice.pi_number || 'proforma invoice'}`}
                        >
                            <Eye className="size-3.5" />
                            View
                        </button>
                    ) : (
                        <button
                            type="button"
                            className="btn btn-sm btn-neutral text-neutral-content"
                            onClick={() => setIsAddProformaInvoiceOpen(true)}
                            disabled={!order}
                        >
                            Add PI
                        </button>
                    )}
                </div>
                {proformaInvoice ? (
                    <div className="grid gap-3">
                        <DetailRow label="PI Number" value={proformaInvoice.pi_number} />
                        <DetailRow label="PI Date" value={formatDate(proformaInvoice.pi_date)} />
                        <DetailRow label="Grand Total" value={formatMoney(proformaInvoice.grand_total, proformaInvoice.currency || currency)} />
                        <DetailRow label="Status" value={<span className={badgeClass(proformaInvoice.status)}>{titleize(proformaInvoice.status)}</span>} />
                    </div>
                ) : (
                    <EmptyPanel>No proforma invoice found.</EmptyPanel>
                )}
            </SectionCard>

            <SectionCard bodyClassName="flex flex-col">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                    <SectionTitle>Invoice</SectionTitle>
                    <button
                        type="button"
                        className="btn btn-sm btn-neutral text-neutral-content"
                        onClick={() => setIsAddInvoiceOpen(true)}
                        disabled={!order}
                    >
                        Add Invoice
                    </button>
                </div>
                {invoices.length ? (
                    <div className="flex flex-1 flex-col gap-3">
                        <div className="space-y-3 md:min-h-[17rem]">
                            {invoicePagination.paginatedRows.map((invoice) => (
                                <div key={invoice.id} className="rounded-lg border border-base-300 bg-base-200 p-4">
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <div className="min-w-0">
                                            <p className="font-semibold">{invoice.invoice_number}</p>
                                            <p className="mt-2 text-sm text-base-content/70">
                                                {formatDate(invoice.invoice_date)} · {formatMoney(invoice.total_amount, invoice.currency || currency)}
                                            </p>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <span className={badgeClass(invoice.payment_status)}>{titleize(invoice.payment_status)}</span>
                                            <button
                                                type="button"
                                                className="btn btn-xs btn-outline"
                                                onClick={() => setSelectedInvoice(invoice)}
                                                aria-label={`View ${invoice.invoice_number || 'invoice'}`}
                                            >
                                                <Eye className="size-3.5" />
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                        <SectionPagination
                            page={invoicePagination.page}
                            lastPage={invoicePagination.lastPage}
                            from={invoicePagination.from}
                            to={invoicePagination.to}
                            total={invoicePagination.total}
                            onPageChange={invoicePagination.setPage}
                        />
                    </div>
                ) : (
                    <EmptyPanel>No invoice found.</EmptyPanel>
                )}
            </SectionCard>
            {isAddProformaInvoiceOpen ? (
                <AddProformaInvoiceModal isOpen={isAddProformaInvoiceOpen} onClose={() => setIsAddProformaInvoiceOpen(false)} order={order} />
            ) : null}
            {selectedProformaInvoice ? (
                <ProformaInvoiceDetailsModal proformaInvoice={selectedProformaInvoice} order={order} onClose={() => setSelectedProformaInvoice(null)} />
            ) : null}
            {isAddInvoiceOpen ? (
                <AddInvoiceModal isOpen={isAddInvoiceOpen} onClose={() => setIsAddInvoiceOpen(false)} order={order} />
            ) : null}
            {selectedInvoice ? (
                <InvoiceDetailsModal invoice={selectedInvoice} order={order} onClose={() => setSelectedInvoice(null)} />
            ) : null}
        </div>
    );
}

export default InvoiceSections;
