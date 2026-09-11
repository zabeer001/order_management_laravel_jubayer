import React, { useState } from 'react';
import { Eye } from 'lucide-react';
import { badgeClass, formatDate, formatQuantityWithUnit, titleize } from '../_utils/orderShowFormatters';
import useSectionPagination from '../_hooks/useSectionPagination';
import useOrderShowStore from '../_store/useOrderShowStore';
import AddDeliveryChallanModal from './AddDeliveryChallanModal';
import DeliveryChallanDetailsModal from './DeliveryChallanDetailsModal';
import SectionCard from './SectionCard';
import SectionPagination from './SectionPagination';
import SectionTitle from './SectionTitle';
import SimpleList from './SimpleList';

function DeliveryChallansSection() {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedChallan, setSelectedChallan] = useState(null);
    const order = useOrderShowStore((state) => state.order);
    const proformaInvoice = useOrderShowStore((state) => state.proformaInvoice);
    const deliveryChallans = useOrderShowStore((state) => state.deliveryChallans);
    const challanPagination = useSectionPagination(deliveryChallans, 3);

    return (
        <SectionCard className="h-[28rem]" bodyClassName="flex min-h-0 flex-col overflow-hidden">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                <SectionTitle>Delivery Challans</SectionTitle>
                <button type="button" className="btn btn-sm btn-neutral text-neutral-content" onClick={() => setIsModalOpen(true)} disabled={!order || !proformaInvoice}>
                    Add Delivery Challan
                </button>
            </div>
            {!proformaInvoice ? (
                <p className="mb-3 rounded-lg border border-warning/40 bg-warning/10 p-3 text-sm text-base-content/80">
                    Create the proforma invoice first to enable delivery challans.
                </p>
            ) : null}
            <div className="flex min-h-0 flex-1 flex-col gap-3">
                <div className="h-[17rem] w-full overflow-hidden">
                    <SimpleList
                        rows={challanPagination.paginatedRows}
                        emptyText="No delivery challans found."
                        renderRow={(challan) => (
                            <div key={challan.id} className="min-h-20 w-full rounded-lg border border-base-300 bg-base-200 p-4">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div className="min-w-0">
                                        <p className="truncate font-semibold">{challan.challan_number}</p>
                                        <p className="mt-2 truncate text-sm text-base-content/70">
                                            {formatDate(challan.challan_date)} · Qty {formatQuantityWithUnit(challan.delivery_qty, challan.delivery_unit)}
                                        </p>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <span className={badgeClass(challan.status)}>{titleize(challan.status)}</span>
                                        <button
                                            type="button"
                                            className="btn btn-xs btn-outline"
                                            onClick={() => setSelectedChallan(challan)}
                                            aria-label={`View ${challan.challan_number || 'delivery challan'}`}
                                        >
                                            <Eye className="size-3.5" />
                                        </button>
                                    </div>
                                </div>
                            </div>
                        )}
                    />
                </div>
                <SectionPagination
                    page={challanPagination.page}
                    lastPage={challanPagination.lastPage}
                    from={challanPagination.from}
                    to={challanPagination.to}
                    total={challanPagination.total}
                    onPageChange={challanPagination.setPage}
                />
            </div>
            {isModalOpen ? (
                <AddDeliveryChallanModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} order={order} proformaInvoice={proformaInvoice} />
            ) : null}
            {selectedChallan ? (
                <DeliveryChallanDetailsModal challan={selectedChallan} order={order} onClose={() => setSelectedChallan(null)} />
            ) : null}
        </SectionCard>
    );
}

export default DeliveryChallansSection;
