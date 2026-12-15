import React from "react";
import AccountingReportPage from "./components/AccountingReportPage";
import DataTable from "./components/DataTable";
import { label, money } from "./accounting";

function Report({ data }) {
    return (
        <>
            <p className="mb-3 text-sm">
                {data.from} to {data.to} · BDT
            </p>
            <div className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                {Object.entries(data)
                    .filter(
                        ([k, v]) =>
                            !["from", "to", "rows"].includes(k) &&
                            !Array.isArray(v),
                    )
                    .map(([k, v]) => (
                        <div key={k} className="rounded-box bg-base-200 p-4">
                            <p className="text-sm">{label(k)}</p>
                            <strong className="text-xl">{money(v)}</strong>
                        </div>
                    ))}
            </div>
            <DataTable
                rows={data.rows}
                columns={(["date", "kind", "reference", "inflow", "outflow"]).map((key) => ({
                    key,
                    render: (row) =>
                        [
                            "debit",
                            "credit",
                            "balance",
                            "inflow",
                            "outflow",
                        ].includes(key)
                            ? money(row[key])
                            : row[key],
                }))}
            />

        </>
    );
}

export default function CashFlowPage() {
    return <AccountingReportPage section="cash-flow">{(data) => <Report data={data} />}</AccountingReportPage>;
}
