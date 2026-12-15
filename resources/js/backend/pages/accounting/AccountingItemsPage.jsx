import React from "react";
import AccountingRecordsPage from "./components/AccountingRecordsPage";

const columns = ["name", "code", "category", "unit"];

export default function AccountingItemsPage() {
    return <AccountingRecordsPage section="items" columns={columns} />;
}
