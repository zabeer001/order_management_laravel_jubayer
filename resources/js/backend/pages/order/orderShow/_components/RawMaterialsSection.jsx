import React from 'react';
import { Boxes, Eye, PackagePlus, Truck } from 'lucide-react';
import useOrderShowStore from '../_store/useOrderShowStore';
import AddRawMaterialModal from './AddRawMaterialModal';
import AddRawMaterialPurchaseModal from './AddRawMaterialPurchaseModal/AddRawMaterialPurchaseModal';
import AddSupplierModal from './AddSupplierModal';
import RawMaterialPurchaseDetailsModal from './RawMaterialPurchaseDetailsModal';
import SectionTitle from './SectionTitle';
import SectionCard from './SectionCard';
import { formatNumber } from '../_utils/orderShowFormatters';

function RawMaterialsSection() {
    const order = useOrderShowStore((state) => state.order);
    const purchasesForOrder = useOrderShowStore((state) => state.rawMaterialPurchases);
    const [activeModal, setActiveModal] = React.useState(null);
    const [selectedPurchaseId, setSelectedPurchaseId] = React.useState(null);
    const closeModal = () => setActiveModal(null);

    return (
        <SectionCard>
            <div className="flex flex-wrap items-start justify-between gap-3">
                <SectionTitle>Raw Materials</SectionTitle>
                <div className="flex flex-wrap gap-2">
                    <button type="button" className="btn btn-sm btn-outline" onClick={() => setActiveModal('material')}>
                        <Boxes className="size-4" />
                        Add Material
                    </button>
                   
                    <button type="button" className="btn btn-sm btn-outline" onClick={() => setActiveModal('purchase')}>
                        <PackagePlus className="size-4" />
                        Purchase / Import
                    </button>
                </div>
            </div>

            <div className="overflow-x-auto">
                <table className="table table-sm">
                    <thead>
                        <tr>
                            <th>Purchase</th>
                            <th>Supplier</th>
                            <th>Source</th>
                            <th>Mode</th>
                            <th>Items</th>
                            <th>Total</th>
                            <th className="text-right">Action</th>
                        </tr>
                    </thead>
                    <tbody>
                        {purchasesForOrder.length === 0 ? (
                            <tr>
                                <td colSpan={7} className="py-5 text-center text-base-content/60">No purchase/import is marked under this order.</td>
                            </tr>
                        ) : purchasesForOrder.map((purchase) => (
                            <tr key={purchase.id}>
                                <td className="font-medium">{purchase.purchase_number}</td>
                                <td>{purchase.supplier?.company_name || '-'}</td>
                                <td>{purchase.source_type || '-'}</td>
                                <td>{purchase.payment_mode === 'lc' ? purchase.lc_type : 'cash'}</td>
                                <td>{purchase.items?.length || 0}</td>
                                <td>{formatNumber(purchase.grand_total || 0)}</td>
                                <td className="text-right">
                                    <button type="button" className="btn btn-xs btn-outline" onClick={() => setSelectedPurchaseId(purchase.id)} aria-label={`View purchase ${purchase.purchase_number}`}>
                                        <Eye className="size-3.5" />
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            {activeModal === 'material' ? (
                <AddRawMaterialModal isOpen onClose={closeModal} order={order} />
            ) : null}
            {activeModal === 'supplier' ? (
                <AddSupplierModal isOpen onClose={closeModal} order={order} />
            ) : null}
            {activeModal === 'purchase' ? (
                <AddRawMaterialPurchaseModal isOpen onClose={closeModal} order={order} />
            ) : null}
            {selectedPurchaseId ? (
                <RawMaterialPurchaseDetailsModal purchaseId={selectedPurchaseId} onClose={() => setSelectedPurchaseId(null)} />
            ) : null}
        </SectionCard>
    );
}

export default RawMaterialsSection;
