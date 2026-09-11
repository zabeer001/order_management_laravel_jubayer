import React from 'react';
import DeliveryChallansSection from './DeliveryChallansSection';
import PaymentsSection from './PaymentsSection';

function FulfillmentSections() {
    return (
        <section className="grid gap-6 lg:grid-cols-2">
            <DeliveryChallansSection />
            <PaymentsSection />
        </section>
    );
}

export default FulfillmentSections;
