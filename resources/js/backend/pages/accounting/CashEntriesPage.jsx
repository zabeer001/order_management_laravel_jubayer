import React from "react";
import AccountingRecordsPage from "./components/AccountingRecordsPage";

const columns = ["date", "kind", "direction", "amount", "reference"];

export default function CashEntriesPage() {
    return <AccountingRecordsPage section="cash-entries" columns={columns} />;
}
