import React from "react";
import Link from "@/shared/CachedLink";
import LedgerPageLayout from "./components/LedgerPageLayout";
import { Table } from "./components/LedgerControls";
import useLedgerPage from "./useLedgerPage";
import { ledgerLink, money, numberColumn, title } from "./ledger";

export default function TrialBalancePage() {
    const state = useLedgerPage("/reports/trial-balance", "trial-balance");
    const { applied, data } = state;
    const columns = [
        { key: "code" },
        { key: "account", render: (row) => (
            <Link className="text-left hover:underline" href={ledgerLink(applied, row.account_id)}>
                {row.account}
            </Link>
        ) },
        { key: "type", render: (row) => title(row.type) },
        ...["opening_debit", "opening_credit", "period_debit", "period_credit", "closing_debit", "closing_credit"].map(numberColumn),
    ];
    return (
        <LedgerPageLayout state={state} pageTitle="Trial Balance" description="Review account balances for the selected period.">
                                    <div className="my-3 flex flex-wrap gap-4 font-bold">
                                        <span>
                                            Closing debits:{" "}
                                            {money(data?.total_debits)}
                                        </span>
                                        <span>
                                            Closing credits:{" "}
                                            {money(data?.total_credits)}
                                        </span>
                                        <span
                                            className={
                                                data?.balanced
                                                    ? "text-success"
                                                    : "text-error"
                                            }
                                        >
                                            {data?.balanced
                                                ? "Balanced"
                                                : "Out of balance"}
                                        </span>
                                    </div>
            <Table rows={data?.rows || []} columns={columns} />
        </LedgerPageLayout>
    );
}
