import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Cell,
} from 'recharts';
import {
  FileText,
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  ArrowUpRight,
  UploadCloud,
  Globe,
  ArrowRight,
} from 'lucide-react';
import { listInvoices, listPendingReviews, listPurchaseOrders } from '../services/api';
import StatusBadge from '../components/StatusBadge';
import EmptyState from '../components/EmptyState';
import { formatMoney } from '../utils/format';

const BAR_COLORS = ['#0D9488', '#18181B', '#0284C7', '#D97706', '#6366F1', '#E11D48'];

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg bg-zinc-950 text-white px-3 py-2 text-xs shadow-elevated border border-zinc-800">
      <div className="font-mono font-semibold text-teal-400">{label}</div>
      <div className="mt-0.5 text-zinc-200 tabular-nums">
        {payload[0].value} {payload[0].value === 1 ? 'invoice' : 'invoices'}
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { data: invoices = [], isLoading: invLoading } = useQuery({
    queryKey: ['invoices'],
    queryFn: () => listInvoices(),
  });

  const { data: reviews = [] } = useQuery({
    queryKey: ['pendingReviews'],
    queryFn: listPendingReviews,
  });

  const { data: pos = [] } = useQuery({
    queryKey: ['purchaseOrders'],
    queryFn: () => listPurchaseOrders(),
  });

  const metrics = useMemo(() => {
    const matchedOrApproved = invoices.filter(
      (i) => i.status === 'MATCHED' || i.status === 'APPROVED'
    ).length;
    const fxConverted = invoices.filter((i) => i.conversion_info?.conversion_needed).length;
    const rejectedOrError = invoices.filter(
      (i) => i.status === 'REJECTED' || i.status === 'ERROR'
    ).length;

    const currencyMap = {};
    invoices.forEach((inv) => {
      const code = inv.original_amounts?.currency || 'UNK';
      currencyMap[code] = (currencyMap[code] || 0) + 1;
    });
    const currencyChart = Object.entries(currencyMap).map(([currency, count]) => ({
      currency,
      count,
    }));

    const matchRate = invoices.length
      ? Math.round((matchedOrApproved / invoices.length) * 100)
      : 0;

    return {
      total: invoices.length,
      needsReview: reviews.length,
      matchedOrApproved,
      rejectedOrError,
      fxConverted,
      matchRate,
      openPOs: pos.filter((p) => p.status === 'OPEN').length,
      currencyChart,
    };
  }, [invoices, reviews, pos]);

  if (invLoading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="flex justify-between items-center">
          <div className="space-y-2">
            <div className="h-6 w-52 bg-zinc-200 rounded-md" />
            <div className="h-4 w-80 bg-zinc-100 rounded-md" />
          </div>
          <div className="h-9 w-36 bg-zinc-200 rounded-lg" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-28 bg-white rounded-xl border border-zinc-200/80" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="h-72 bg-white rounded-xl border border-zinc-200/80" />
          <div className="lg:col-span-2 h-72 bg-white rounded-xl border border-zinc-200/80" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-950">
            Reconciliation Overview
          </h1>
          <p className="text-sm text-zinc-500 mt-1">
            Multi-currency invoice extraction, deterministic FX conversion, and PO matching.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <Link to="/purchase-orders" className="btn-secondary">
            <ClipboardList className="w-3.5 h-3.5 text-zinc-500" />
            Manage POs
          </Link>
          <Link to="/upload" className="btn-primary">
            <UploadCloud className="w-3.5 h-3.5 text-teal-400" />
            Process Invoice
          </Link>
        </div>
      </div>

      {/* Attention Callout if pending reviews exist */}
      {metrics.needsReview > 0 && (
        <Link
          to="/review"
          className="flex items-center justify-between gap-4 px-4 py-3 rounded-xl bg-amber-50/70 border border-amber-200/90 hover:bg-amber-50 transition-colors group"
        >
          <div className="flex items-center gap-3">
            <div className="w-7 h-7 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-4 h-4" />
            </div>
            <div>
              <span className="text-xs font-semibold text-amber-950">
                {metrics.needsReview} {metrics.needsReview === 1 ? 'invoice requires' : 'invoices require'} manual review
              </span>
              <span className="text-xs text-amber-800/80 ml-2 hidden sm:inline">
                Verify discrepancies, vendor mismatches, or FX edge cases before posting to PO balances.
              </span>
            </div>
          </div>
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-900 shrink-0 group-hover:translate-x-0.5 transition-transform">
            Open Queue <ArrowRight className="w-3.5 h-3.5" />
          </span>
        </Link>
      )}

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          label="Total Invoices"
          value={metrics.total}
          sub={`${metrics.fxConverted} with FX conversion`}
          icon={FileText}
          to="/invoices"
        />
        <KpiCard
          label="Needs Review"
          value={metrics.needsReview}
          sub={metrics.needsReview > 0 ? 'Awaiting manual sign-off' : 'Queue is clear'}
          icon={AlertTriangle}
          tone={metrics.needsReview > 0 ? 'amber' : 'neutral'}
          to="/review"
        />
        <KpiCard
          label="Matched / Approved"
          value={metrics.matchedOrApproved}
          sub={`${metrics.matchRate}% straight-through rate`}
          icon={CheckCircle2}
          tone="teal"
          to="/invoices"
        />
        <KpiCard
          label="Open Purchase Orders"
          value={metrics.openPOs}
          sub={`${pos.length} total POs tracked`}
          icon={ClipboardList}
          to="/purchase-orders"
        />
      </div>

      {/* Charts + Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Currency Breakdown Chart */}
        <div className="surface-card p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-1">
              <h2 className="text-sm font-semibold text-zinc-950">Invoices by Currency</h2>
              <Globe className="w-4 h-4 text-zinc-400" />
            </div>
            <p className="text-xs text-zinc-500">ISO 4217 extracted document currencies</p>
          </div>

          {metrics.currencyChart.length === 0 ? (
            <EmptyState
              icon={Globe}
              title="No currency data"
              description="Process invoices to visualize multi-currency distribution."
            />
          ) : (
            <div className="h-56 w-full mt-4">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={metrics.currencyChart}
                  margin={{ top: 8, right: 8, left: -24, bottom: 0 }}
                >
                  <XAxis
                    dataKey="currency"
                    tick={{ fontSize: 11, fill: '#71717A', fontFamily: 'JetBrains Mono' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 11, fill: '#71717A', fontFamily: 'JetBrains Mono' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip cursor={{ fill: '#F4F4F5' }} content={<CustomTooltip />} />
                  <Bar dataKey="count" radius={[6, 6, 0, 0]} maxBarSize={40}>
                    {metrics.currencyChart.map((_, idx) => (
                      <Cell key={idx} fill={BAR_COLORS[idx % BAR_COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          {metrics.total > 0 && (
            <div className="pt-3 mt-3 border-t border-zinc-100 flex items-center justify-between text-xs text-zinc-500">
              <span>Rejected / Errors</span>
              <span className="font-mono font-semibold text-zinc-800 tabular-nums">
                {metrics.rejectedOrError}
              </span>
            </div>
          )}
        </div>

        {/* Recent Invoices */}
        <div className="lg:col-span-2 surface-card overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-zinc-100 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-zinc-950">Recent Invoices</h2>
              <p className="text-xs text-zinc-500 mt-0.5">
                Latest documents processed through the pipeline
              </p>
            </div>
            <Link
              to="/invoices"
              className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:text-teal-800 transition-colors"
            >
              View all <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {invoices.length === 0 ? (
            <EmptyState
              icon={FileText}
              title="No invoices processed yet"
              description="Upload a PDF, image, or folder of invoices to extract amounts and reconcile against POs."
              action={
                <Link to="/upload" className="btn-primary">
                  <UploadCloud className="w-3.5 h-3.5 text-teal-400" />
                  Process First Invoice
                </Link>
              }
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-zinc-100 bg-zinc-50/60 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                    <th className="py-2.5 px-5">Invoice</th>
                    <th className="py-2.5 px-3">Original</th>
                    <th className="py-2.5 px-3">Converted</th>
                    <th className="py-2.5 px-3">PO</th>
                    <th className="py-2.5 px-5 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 text-sm">
                  {invoices.slice(0, 6).map((inv) => (
                    <tr key={inv.id} className="hover:bg-zinc-50/80 transition-colors group">
                      <td className="py-3 px-5">
                        <Link
                          to={`/invoices/${inv.id}`}
                          className="font-semibold text-zinc-950 group-hover:text-teal-700 transition-colors"
                        >
                          {inv.invoice_number || inv.source_filename || 'Untitled'}
                        </Link>
                        <div className="text-xs text-zinc-500 truncate max-w-[190px]">
                          {inv.vendor_name || 'Unknown vendor'}
                        </div>
                      </td>
                      <td className="py-3 px-3 font-mono tabular-nums text-xs font-medium text-zinc-900">
                        {formatMoney(
                          inv.original_amounts?.total_amount,
                          inv.original_amounts?.currency
                        )}
                      </td>
                      <td className="py-3 px-3 font-mono tabular-nums text-xs text-zinc-500">
                        {inv.converted_amounts
                          ? formatMoney(
                              inv.converted_amounts.total_amount,
                              inv.converted_amounts.currency
                            )
                          : '—'}
                      </td>
                      <td className="py-3 px-3 font-mono text-xs text-zinc-600">
                        {inv.po_number || '—'}
                      </td>
                      <td className="py-3 px-5 text-right">
                        <StatusBadge status={inv.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function KpiCard({ label, value, sub, icon: Icon, tone = 'neutral', to }) {
  const iconStyles = {
    neutral: 'bg-zinc-100 text-zinc-600 border-zinc-200/70',
    teal: 'bg-teal-50 text-teal-700 border-teal-200/70',
    amber: 'bg-amber-50 text-amber-700 border-amber-200/70',
  };

  return (
    <Link
      to={to}
      className="group surface-card p-5 hover:border-zinc-300 hover:shadow-elevated transition-all duration-200 block"
    >
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-zinc-500">{label}</span>
        <span
          className={`w-7 h-7 rounded-lg border flex items-center justify-center ${iconStyles[tone]}`}
        >
          <Icon className="w-3.5 h-3.5" />
        </span>
      </div>
      <div className="mt-3 text-3xl font-semibold font-mono tabular-nums tracking-tight text-zinc-950">
        {value}
      </div>
      <div className="mt-1.5 flex items-center justify-between text-xs text-zinc-500">
        <span>{sub}</span>
        <ArrowUpRight className="w-3.5 h-3.5 text-zinc-300 group-hover:text-zinc-700 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
      </div>
    </Link>
  );
}
