import React from "react";
import AccountingRecordsPage from "./components/AccountingRecordsPage";

const columns = ["year", "month", "category", "amount"];

export default function MonthlySalesPage() {
    return <AccountingRecordsPage section="sales" columns={columns} />;
}
