import { apiRequest } from "@/shared/apiClient";

export const api = (path, options = {}) =>
    apiRequest(`/api/accounting${path}`, { auth: true, ...options });
export const today = () => new Date().toLocaleDateString("en-CA");
export const money = (n) =>
    Number(n || 0).toLocaleString("en-BD", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });
export const title = (s) =>
    String(s || "")
        .replaceAll("_", " ")
        .replace(/\b\w/g, (c) => c.toUpperCase());
export const blankLine = () => ({
    account_id: "",
    supplier_id: "",
    description: "",
    debit: "0",
    credit: "0",
});


export const numberColumn = (key) => ({ key, render: (row) => money(row[key]) });

export const ledgerLink = (filters, accountId) =>
    `/dashboard/accounting/ledger?${new URLSearchParams({
        from: filters.from,
        to: filters.to,
        account_id: String(accountId),
    })}`;
