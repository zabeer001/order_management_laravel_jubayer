import React from "react";
import Link from "@/shared/CachedLink";
import LedgerPageLayout from "./components/LedgerPageLayout";
import { Table } from "./components/LedgerControls";
import useLedgerPage from "./useLedgerPage";
import { ledgerLink, money, numberColumn, title } from "./ledger";

export default function GeneralLedgerPage() {
    const state = useLedgerPage("/reports/ledger", "general-ledger");
    const { accounts, applied, data } = state;
    const account = accounts.find((a) => String(a.id) === String(applied.account_id));
    const rows = data?.rows || [];
    const journalButton = (r) => (
        <button
            className="btn btn-xs btn-outline print:hidden"
            onClick={() => state.show(r.journal_id ?? r.id)}
        >
            JV-{r.journal_id ?? r.id}
        </button>
    );
    const ledgerColumns = [
        { key: "date" },
        { key: "journal", render: journalButton },
        { key: "code" },
        { key: "account" },
        {
            key: "source_type",
            label: "Source",
            render: (r) => title(r.source_type),
        },
        { key: "reference" },
        {
            key: "description",
            render: (r) => r.description || r.journal_description,
        },
        { key: "supplier" },
        numberColumn("debit"),
        numberColumn("credit"),
        {
            key: "balance",
            label: "Account balance",
            render: (r) => `${money(r.balance)} ${r.balance_side}`,
        },
    ];
    return (
        <LedgerPageLayout state={state} pageTitle="General Ledger"
            reportTitle={account ? `${account.code} · ${account.name}` : "General Ledger · All Accounts"}
            description="View postings and running balances for each account." accountFilters>
                                <>
                                    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                                        {(account
                                            ? [
                                                  [
                                                      "Opening balance",
                                                      `${money(data?.opening_balance)} ${data?.opening_side}`,
                                                  ],
                                                  [
                                                      "Period debits",
                                                      money(data?.total_debits),
                                                  ],
                                                  [
                                                      "Period credits",
                                                      money(
                                                          data?.total_credits,
                                                      ),
                                                  ],
                                                  [
                                                      "Closing balance",
                                                      `${money(data?.closing_balance)} ${data?.closing_side}`,
                                                  ],
                                              ]
                                            : [
                                                  [
                                                      "Period debits",
                                                      money(data?.total_debits),
                                                  ],
                                                  [
                                                      "Period credits",
                                                      money(
                                                          data?.total_credits,
                                                      ),
                                                  ],
                                              ]
                                        ).map(([name, value]) => (
                                            <div
                                                key={name}
                                                className="rounded-box bg-base-200 p-3"
                                            >
                                                <p className="text-sm">
                                                    {name}
                                                </p>
                                                <strong className="text-xl">
                                                    {value}
                                                </strong>
                                            </div>
                                        ))}
                                    </div>
                                    <p className="my-3 text-sm text-base-content/60">
                                        Running balances are shown separately
                                        for each account. Dr = debit balance; Cr
                                        = credit balance.
                                    </p>
                                    <Table
                                        rows={rows}
                                        columns={ledgerColumns}
                                    />
                                </>
        </LedgerPageLayout>
    );
}
