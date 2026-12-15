import React from "react";
import AccountingLayout from "./AccountingLayout";
import AccountingFilters from "./AccountingFilters";
import useAccounting from "../useAccounting";
import { names } from "../accounting";

export default function AccountingReportPage({ section, children }) {
    const state = useAccounting(section);
    return (
        <AccountingLayout section={section} error={state.error} actions={
            <>
                <button className="btn btn-outline btn-sm" disabled={state.busy || state.loading} onClick={state.download}>Export Excel</button>
                <button className="btn btn-outline btn-sm" disabled={state.loading} onClick={() => window.print()}>Print</button>
            </>
        }>
            <AccountingFilters section={section} state={state} />
            <section id="accounting-report" className="card bg-base-100 shadow-sm">
                <div className="card-body">
                    <h2 className="text-lg font-bold">{names[section]}</h2>
                    {state.loading ? <p role="status">Loading…</p> : state.data && children(state.data)}
                </div>
            </section>
        </AccountingLayout>
    );
}
