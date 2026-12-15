import React from "react";
import { label } from "../accounting";

export default function DataTable({ columns, rows }) {
    return (
        <div className="overflow-x-auto">
            <table className="table table-zebra table-sm">
                <thead>
                    <tr>
                        {columns.map((c) => (
                            <th key={c.key}>{c.title || label(c.key)}</th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {rows.map((row, i) => (
                        <tr key={row.id ?? i}>
                            {columns.map((c) => (
                                <td key={c.key}>
                                    {c.render
                                        ? c.render(row)
                                        : (row[c.key] ?? "—")}
                                </td>
                            ))}
                        </tr>
                    ))}
                    {!rows.length && (
                        <tr>
                            <td
                                colSpan={columns.length}
                                className="py-8 text-center text-base-content/60"
                            >
                                No records found.
                            </td>
                        </tr>
                    )}
                </tbody>
            </table>
        </div>
    );
}

