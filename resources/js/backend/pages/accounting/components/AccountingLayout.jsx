import React from "react";
import { Head } from "@inertiajs/react";
import { names } from "../accounting";

export default function AccountingLayout({ section, error, notice, actions, children }) {
    return (
        <div className="mx-auto max-w-[1600px] space-y-5">
            <Head title={names[section]} />
            <style>{`@media print { body * { visibility: hidden; } #accounting-report, #accounting-report * { visibility: visible; } #accounting-report { position: absolute; left: 0; top: 0; width: 100%; color: black; background: white; } #accounting-report .overflow-x-auto { overflow: visible; } @page { size: landscape; margin: 10mm; } }`}</style>
            <section className="card bg-base-100 shadow-sm print:hidden">
                <div className="card-body">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <h1 className="text-2xl font-extrabold">
                                {names[section]}
                            </h1>
                            <p className="mt-1 text-sm text-base-content/60">
                                Accounting & Expense Management · BDT
                            </p>
                        </div>
                        <div className="flex flex-wrap gap-2">{actions}</div>
                    </div>
                </div>
            </section>
            {error && (
                <div role="alert" className="alert alert-error print:hidden">
                    {error}
                </div>
            )}
            {notice && (
                <div role="status" className="alert alert-success print:hidden">
                    {notice}
                </div>
            )}
            {children}
        </div>
    );
}
