import { apiRequest } from "@/shared/apiClient";

export const BASE = "/api/accounting";
export const names = {
    overview: "Accounting & Expenses",
    items: "Accounting Items",
    heads: "Expense Heads",
    "purchase-orders": "Purchase Orders",
    bills: "Payable Bills",
    payments: "Supplier Payments & Advances",
    ious: "IOU / Advance Vouchers",
    sales: "Monthly Sales",
    "cash-entries": "Cash Receipts & Opening Balances",
    ledger: "General Ledger",
    "supplier-ledger": "Supplier Ledger",
    "profit-loss": "Profit & Loss",
    "cash-flow": "Cash Flow",
};
export const types = {
    "purchase-orders": "purchase_order",
    bills: "bill",
    ious: "iou",
};
export const statuses = {
    "purchase-orders": ["open", "billed"],
    bills: ["unpaid", "partially_paid", "paid"],
    ious: ["open", "settled"],
    payments: ["pending", "cleared", "cancelled"],
};
export const today = () => new Date().toLocaleDateString("en-CA");
export const money = (value) =>
    Number(value || 0).toLocaleString("en-BD", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    });
export const label = (value) =>
    String(value || "")
        .replaceAll("_", " ")
        .replace(/\b\w/g, (c) => c.toUpperCase());
export const call = (path, options) =>
    apiRequest(BASE + path, { auth: true, ...options });
export const blankLine = () => ({
    item_id: "",
    head_id: "",
    description: "",
    quantity: "1",
    rate: "",
});
export const pathFor = (section) =>
    types[section]
        ? `/documents/${types[section]}`
        : ["items", "heads"].includes(section)
          ? `/catalog/${section}`
          : ["profit-loss", "cash-flow", "ledger", "supplier-ledger"].includes(
                  section,
              )
            ? `/reports/${section}`
            : `/${section}`;

