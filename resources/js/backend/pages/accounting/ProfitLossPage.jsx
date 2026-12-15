import React from "react";
import AccountingReportPage from "./components/AccountingReportPage";
import DataTable from "./components/DataTable";
import { label, money } from "./accounting";

export function ProfitLossReport({ data }) {
    if (!Array.isArray(data?.months)) {
        return (
            <p role="alert" className="text-error">
                Profit &amp; Loss data is unavailable. Apply the year filter to try again.
            </p>
        );
    }

    const months = data.months;
    if (!months.length) {
        return <p role="status">No monthly data found for this year.</p>;
    }

    const rows = [];
    for (const category of ["hook", "wax_yarn", "lock_string"]) {
        rows.push({
            metric: `${label(category)} sales`,
            values: months.map((month) => money(month.sales?.[category])),
        });
    }
    for (const key of [
        "total_sales",
        "raw_material",
        "factory_overhead",
        "total_cost",
        "gross_profit",
        "administration",
        "net_profit",
        "raw_material_ratio",
    ]) {
        rows.push({
            metric: label(key),
            values: months.map((month) =>
                key === "raw_material_ratio"
                    ? month[key] == null ? "—" : `${month[key]}%`
                    : money(month[key]),
            ),
        });
    }
    const heads = new Set(months.flatMap((month) => Object.keys(month.heads || {})));
    for (const head of heads) {
        rows.push({
            metric: head,
            values: months.map((month) => money(month.heads?.[head])),
        });
    }

    return (
        <>
            <p className="mb-4 text-sm">
                Year {data.year} · BDT · Includes all posted revenue and
                expense journals, including manual adjustments. Sales
                entries are independent of cash receipts.
            </p>
            <DataTable
                rows={rows}
                columns={[
                    { key: "metric" },
                    ...months.map((month, index) => ({
                        key: String(month.month),
                        title: new Date(2000, month.month - 1, 1).toLocaleString("en", {
                            month: "short",
                        }),
                        render: (row) => row.values[index],
                    })),
                ]}
            />
        </>
    );
}

export default function ProfitLossPage() {
    return (
        <AccountingReportPage section="profit-loss">
            {(data) => <ProfitLossReport data={data} />}
        </AccountingReportPage>
    );
}
