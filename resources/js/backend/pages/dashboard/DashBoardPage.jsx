import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { BadgeCheck, ClipboardList, TrendingUp, WalletCards } from 'lucide-react';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import Link from '@/shared/CachedLink';
import { fetchDashboardSummary } from './api/dashboardApi';
import { formatAmount, formatInteger, formatNumber } from '@/shared/numberFormat';

function formatMoney(value, currency = 'BDT') {
    return formatAmount(value, currency);
}

function StatCard({ label, value, helper, icon: Icon }) {
    return (
        <article className="rounded-box border border-base-300 bg-base-100 p-4 shadow-sm">
            <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                    <p className="text-xs font-semibold text-base-content/60">{label}</p>
                    <p className="mt-2 break-words text-xl font-bold">{value}</p>
                    {helper ? <p className="mt-1 text-xs text-base-content/60">{helper}</p> : null}
                </div>
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                    <Icon className="size-5" />
                </span>
            </div>
        </article>
    );
}

function DashBoardPage() {
    const [yearlyChart, setYearlyChart] = useState('challan');
    const dashboardQuery = useQuery({
        queryKey: ['dashboard-summary'],
        queryFn: fetchDashboardSummary,
        retry: false,
        refetchOnWindowFocus: false,
    });

    const summary = dashboardQuery.data?.data || {};
    const stats = summary.stats || {};
    const currency = stats.currency || 'BDT';
    const customerDues = Array.isArray(summary.customer_dues) ? summary.customer_dues : [];
    const yearlyOrderAmounts = Array.isArray(summary.yearly_order_amounts) ? summary.yearly_order_amounts : [];
    const yearlyChartConfig = yearlyChart === 'payment'
        ? { dataKey: 'payment_amount', name: 'Payment Amount', color: '#f59e0b' }
        : { dataKey: 'amount', name: 'Challan Amount', color: 'var(--color-primary)' };
    const isLoading = dashboardQuery.isLoading || dashboardQuery.isFetching;
    const error = dashboardQuery.error?.message || '';

    return (
        <div className="mx-auto max-w-7xl space-y-5">
           

            {error ? <div className="alert alert-error py-2 text-sm">{error}</div> : null}

            <section className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
                <StatCard
                    label="Open Orders"
                    value={`${formatInteger(stats.open_orders)} Open ${Number(stats.open_orders || 0) === 1 ? 'Order' : 'Orders'}`}
                    helper={`Total: ${formatMoney(stats.open_order_amount_bdt, 'BDT')} · USD rate ${formatNumber(stats.usd_to_bdt_rate || 120)}`}
                    icon={ClipboardList}
                />
                <StatCard label="Order Received Amount" value={formatMoney(stats.current_month_order_amount_bdt, 'BDT')} helper="Orders received in the current month" icon={TrendingUp} />
                <StatCard label="Current Month Challan Amount" value={formatMoney(stats.current_month_challan_amount_bdt, 'BDT')} helper="Value delivered through this month's challans" icon={BadgeCheck} />
                <StatCard label="Customer Due Amount" value={formatMoney(stats.customer_due_amount, currency)} helper="Outstanding customer PI balances" icon={WalletCards} />
            </section>

            <section className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_22rem]">
                <div className="rounded-box border border-base-300 bg-base-100 p-4 shadow-sm">
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                        <div>
                            <h2 className="text-lg font-bold">Yearly Order Amount</h2>
                            <p className="text-sm text-base-content/60">Monthly challan and payment values in the current year</p>
                        </div>
                        <div className="flex items-center gap-2">
                            <div className="join" aria-label="Select yearly chart">
                                <button
                                    type="button"
                                    className={`btn join-item btn-sm ${yearlyChart === 'challan' ? 'btn-primary' : 'btn-outline'}`}
                                    aria-pressed={yearlyChart === 'challan'}
                                    onClick={() => setYearlyChart('challan')}
                                >
                                    Challan
                                </button>
                                <button
                                    type="button"
                                    className={`btn join-item btn-sm ${yearlyChart === 'payment' ? 'btn-warning' : 'btn-outline'}`}
                                    aria-pressed={yearlyChart === 'payment'}
                                    onClick={() => setYearlyChart('payment')}
                                >
                                    Payment
                                </button>
                            </div>
                            {isLoading ? <span className="loading loading-spinner loading-sm" /> : null}
                        </div>
                    </div>
                    {yearlyOrderAmounts.length ? (
                        <div className="h-80 w-full" aria-label="Yearly challan and payment amount chart">
                            <ResponsiveContainer width="100%" height="100%">
                                <LineChart data={yearlyOrderAmounts} margin={{ top: 12, right: 18, left: 4, bottom: 8 }}>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} opacity={0.25} />
                                    <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                                    <YAxis tickFormatter={(value) => formatInteger(value)} width={72} tick={{ fontSize: 11 }} />
                                    <Tooltip
                                        labelFormatter={(_, payload) => payload?.[0]?.payload?.label || ''}
                                        formatter={(value, name) => [formatMoney(value, 'BDT'), name]}
                                    />
                                    <Line
                                        type="monotone"
                                        dataKey={yearlyChartConfig.dataKey}
                                        name={yearlyChartConfig.name}
                                        stroke={yearlyChartConfig.color}
                                        strokeWidth={3}
                                        dot={{ r: 4, fill: yearlyChartConfig.color }}
                                        activeDot={{ r: 6 }}
                                    />
                                </LineChart>
                            </ResponsiveContainer>
                        </div>
                    ) : (
                        <div className="grid h-80 place-items-center rounded-lg border border-dashed border-base-300 text-sm text-base-content/60">
                            No delivered challan amounts found for the current year.
                        </div>
                    )}
                </div>

                <div className="rounded-box border border-base-300 bg-base-100 p-4 shadow-sm">
                    <h2 className="text-lg font-bold">Customers with Due Amount</h2>
                    <p className="text-sm text-base-content/60">Outstanding PI balances</p>
                    <div className="mt-3 max-h-80 space-y-2 overflow-auto pr-1">
                        {customerDues.length ? customerDues.map((customer) => (
                            <Link
                                key={customer.customer_id}
                                href={`/dashboard/customers/${customer.customer_id}`}
                                className="block rounded-lg border border-base-300 bg-base-200/50 p-3 transition hover:bg-base-200"
                            >
                                <div className="flex items-center justify-between gap-3">
                                    <div className="min-w-0">
                                        <p className="truncate text-sm font-semibold">
                                            {customer.customer_name || `Customer #${customer.customer_id}`}
                                        </p>
                                        <p className="mt-1 text-xs text-base-content/60">
                                            {formatInteger(customer.outstanding_pi_count)} outstanding {Number(customer.outstanding_pi_count) === 1 ? 'PI' : 'PIs'}
                                        </p>
                                    </div>
                                    <span className="shrink-0 text-sm font-bold text-error">
                                        {formatMoney(customer.due_amount, customer.currency || currency)}
                                    </span>
                                </div>
                            </Link>
                        )) : (
                            <p className="rounded-lg border border-base-300 bg-base-200/50 p-3 text-sm text-base-content/60">
                                No customers have outstanding dues.
                            </p>
                        )}
                    </div>
                </div>
            </section>
        </div>
    );
}

export default DashBoardPage;
