import React, { useEffect } from 'react';
import { usePage } from '@inertiajs/react';
import { useQuery } from '@tanstack/react-query';
import { fetchOrder } from '../api/orderApi';
import CustomerDetailsSection from './_components/CustomerDetailsSection';
import FulfillmentSections from './_components/FulfillmentSections';
import InvoiceSections from './_components/InvoiceSections';
import OrderDetailsSection from './_components/OrderDetailsSection';
import OrderItemsSection from './_components/OrderItemsSection';
import OrderShowHeader from './_components/OrderShowHeader';
import OrderSummaryCards from './_components/OrderSummaryCards';
import RawMaterialsSection from './_components/RawMaterialsSection';
import SectionCard from './_components/SectionCard';
import useOrderShowStore from './_store/useOrderShowStore';
import VariantDeliveryInventorySection from './_components/VariantDeliveryInventorySection';

function OrderShowPage() {
    const { orderId } = usePage().props;
    const order = useOrderShowStore((state) => state.order);
    const setOrderPayload = useOrderShowStore((state) => state.setOrderPayload);
    const resetOrderShow = useOrderShowStore((state) => state.resetOrderShow);
    const orderQuery = useQuery({
        queryKey: ['order-show', orderId],
        queryFn: () => fetchOrder(orderId),
        enabled: Boolean(orderId),
        retry: false,
        refetchOnWindowFocus: false,
    });

    useEffect(() => {
        if (orderQuery.data?.data) {
            setOrderPayload(orderQuery.data.data);
        }
    }, [orderQuery.data, setOrderPayload]);

    useEffect(() => () => resetOrderShow(), [resetOrderShow]);

    const isLoading = orderQuery.isLoading || orderQuery.isFetching;
    const error = orderQuery.error?.message || '';

    return (
        <div className="mx-auto max-w-7xl space-y-6">
            <OrderShowHeader />

            {isLoading ? (
                <SectionCard>
                    <p className="text-sm text-base-content/70">Loading order...</p>
                </SectionCard>
            ) : null}

            {error ? (
                <SectionCard>
                    <div className="alert alert-error py-2 text-sm">{error}</div>
                </SectionCard>
            ) : null}

            {!isLoading && !error && order ? (
                <div className="space-y-6">
                    <OrderSummaryCards />
                    <SectionCard>
                        <div className="grid gap-6 xl:grid-cols-2">
                            <OrderDetailsSection />
                            <CustomerDetailsSection />
                        </div>
                    </SectionCard>
                    <OrderItemsSection />
                    <VariantDeliveryInventorySection />
                    {/* <RawMaterialsSection /> */}
                    {/* <InvoiceSections /> */}
                    {/* <FulfillmentSections /> */}
                </div>
            ) : null}
        </div>
    );
}

export default OrderShowPage;
