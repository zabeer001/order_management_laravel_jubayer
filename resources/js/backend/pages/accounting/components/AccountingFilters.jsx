import React from "react";
import Field from "./Field";
import { label, statuses, types } from "../accounting";

export default function AccountingFilters({ section, state }) {
    const { filters, setFilters, setApplied, setPage, setError, lookups, loading } = state;
    return (
                <form
                    className="flex flex-wrap items-end gap-3 rounded-box bg-base-100 p-4 print:hidden"
                    onSubmit={(e) => {
                        e.preventDefault();
                        setApplied({ ...filters });
                        setPage(1);
                        setError("");
                    }}
                >
                    {section === "profit-loss" || section === "sales" ? (
                        <>
                            <Field
                                title="Year"
                                type="number"
                                min="2000"
                                max="2100"
                                value={filters.year}
                                onChange={(v) =>
                                    setFilters((f) => ({ ...f, year: v }))
                                }
                            />
                            {section === "sales" && (
                                <Field
                                    title="Month (optional)"
                                    required={false}
                                    type="number"
                                    min="1"
                                    max="12"
                                    value={filters.month}
                                    onChange={(v) =>
                                        setFilters((f) => ({ ...f, month: v }))
                                    }
                                />
                            )}
                        </>
                    ) : (
                        !["items", "heads"].includes(section) && (
                            <>
                                <Field
                                    title="From"
                                    type="date"
                                    value={filters.from}
                                    onChange={(v) =>
                                        setFilters((f) => ({ ...f, from: v }))
                                    }
                                />
                                <Field
                                    title="To"
                                    type="date"
                                    value={filters.to}
                                    onChange={(v) =>
                                        setFilters((f) => ({ ...f, to: v }))
                                    }
                                />
                            </>
                        )
                    )}
                    {[
                        "purchase-orders",
                        "bills",
                        "payments",
                        "supplier-ledger",
                    ].includes(section) && (
                        <Field
                            title="Supplier"
                            required={false}
                            value={filters.supplier_id}
                            onChange={(v) =>
                                setFilters((f) => ({ ...f, supplier_id: v }))
                            }
                            options={lookups.suppliers.map((s) => ({
                                value: s.id,
                                label: s.company_name,
                            }))}
                        />
                    )}
                    {statuses[section] && (
                        <Field
                            title="Status"
                            required={false}
                            value={filters.status}
                            onChange={(v) =>
                                setFilters((f) => ({ ...f, status: v }))
                            }
                            options={statuses[section].map((s) => ({
                                value: s,
                                label: label(s),
                            }))}
                        />
                    )}
                    {(["items", "heads"].includes(section) ||
                        types[section]) && (
                        <Field
                            title="Search"
                            required={false}
                            value={filters.search}
                            onChange={(v) =>
                                setFilters((f) => ({ ...f, search: v }))
                            }
                        />
                    )}
                    <button className="btn btn-sm" disabled={loading}>
                        Apply filters
                    </button>
                </form>
    );
}
