import React, { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import {
  ArrowLeft,
  AlertTriangle,
  Check,
  X,
  FileText,
  Globe,
  ShieldCheck,
} from 'lucide-react';
import {
  getInvoice,
  getValidationHistory,
  getConversionHistory,
  reviewInvoice,
} from '../services/api';
import AmountDisplay from '../components/AmountDisplay';
import StatusBadge from '../components/StatusBadge';
import EmptyState from '../components/EmptyState';
import { formatMoney } from '../utils/format';

export default function InvoiceDetail() {
  const { id } = useParams();
  const [activeTab, setActiveTab] = useState('overview');
  const [notes, setNotes] = useState('');
  const queryClient = useQueryClient();

  const { data: invoice, isLoading } = useQuery({
    queryKey: ['invoice', id],
    queryFn: () => getInvoice(id),
  });

  const { data: validations = [] } = useQuery({
    queryKey: ['validations', id],
    queryFn: () => getValidationHistory(id),
  });

  const { data: conversions = [] } = useQuery({
    queryKey: ['conversions', id],
    queryFn: () => getConversionHistory(id),
  });

  const reviewMutation = useMutation({
    mutationFn: ({ action }) => reviewInvoice(id, action, notes || null),
    onSuccess: (_, { action }) => {
      toast.success(`Invoice ${action}d`);
      queryClient.invalidateQueries({ queryKey: ['invoice', id] });
      queryClient.invalidateQueries({ queryKey: ['invoices'] });
      queryClient.invalidateQueries({ queryKey: ['pendingReviews'] });
      queryClient.invalidateQueries({ queryKey: ['purchaseOrders'] });
    },
    onError: (err) => {
      toast.error(err.response?.data?.detail || err.message);
    },
  });

  if (isLoading) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-5 w-32 bg-zinc-200 rounded" />
        <div className="h-56 bg-white rounded-xl border border-zinc-200/80" />
        <div className="h-44 bg-white rounded-xl border border-zinc-200/80" />
      </div>
    );
  }

  if (!invoice) {
    return (
      <div className="surface-card">
        <EmptyState
          icon={FileText}
          title="Invoice not found"
          description="This invoice may have been removed or the ID is invalid."
          action={
            <Link to="/invoices" className="btn-secondary">
              Back to Invoices
            </Link>
          }
        />
      </div>
    );
  }

  const tabs = [
    { id: 'overview', label: 'Overview & Line Items', icon: FileText, count: invoice.line_items?.length || 0 },
    { id: 'conversions', label: 'FX Audit Trail', icon: Globe, count: conversions.length },
    { id: 'validations', label: 'Validation Runs', icon: ShieldCheck, count: validations.length },
  ];

  return (
    <div className="space-y-6">
      <Link
        to="/invoices"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 hover:text-zinc-950 transition-colors"
      >
        <ArrowLeft className="w-3.5 h-3.5" /> Back to Invoices
      </Link>

      {/* Header Card */}
      <div className="surface-card p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-xl font-semibold tracking-tight text-zinc-950">
                {invoice.invoice_number || invoice.source_filename || 'Untitled Invoice'}
              </h1>
              <StatusBadge status={invoice.status} />
            </div>
            <p className="text-sm text-zinc-500 mt-1">
              {invoice.vendor_name || 'Unknown Vendor'}
              {invoice.vendor_id ? ` • ID: ${invoice.vendor_id}` : ''}
              {invoice.source_filename ? ` • ${invoice.source_filename}` : ''}
            </p>
          </div>
          <div className="text-right text-xs text-zinc-500 font-mono space-y-0.5">
            <div>PO: <span className="text-zinc-900 font-semibold">{invoice.po_number || '—'}</span></div>
            <div>Date: {invoice.invoice_date || '—'}</div>
          </div>
        </div>

        {invoice.review_reason && (
          <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-amber-50/80 border border-amber-200/90 text-xs text-amber-900 leading-relaxed">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold">Review Reason: </span>
              {invoice.review_reason}
            </div>
          </div>
        )}

        <AmountDisplay invoice={invoice} />

        {/* Inline Review Controls */}
        {invoice.status === 'NEEDS_REVIEW' && (
          <div className="pt-4 border-t border-zinc-100 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Add optional reviewer notes..."
              className="input-field flex-1 text-xs"
            />
            <div className="flex items-center gap-2">
              <button
                onClick={() => reviewMutation.mutate({ action: 'approve' })}
                disabled={reviewMutation.isPending}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-medium transition-all active:scale-[0.98] disabled:opacity-50"
              >
                <Check className="w-3.5 h-3.5" /> Approve
              </button>
              <button
                onClick={() => reviewMutation.mutate({ action: 'reject' })}
                disabled={reviewMutation.isPending}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-medium transition-all active:scale-[0.98] disabled:opacity-50"
              >
                <X className="w-3.5 h-3.5" /> Reject
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="border-b border-zinc-200/80 flex gap-6 overflow-x-auto">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`relative pb-3 inline-flex items-center gap-2 text-xs font-medium whitespace-nowrap transition-colors ${
                active ? 'text-zinc-950 font-semibold' : 'text-zinc-500 hover:text-zinc-800'
              }`}
            >
              <Icon className={`w-3.5 h-3.5 ${active ? 'text-teal-700' : 'text-zinc-400'}`} />
              {tab.label}
              <span className="px-1.5 py-0.5 rounded-md bg-zinc-100 text-zinc-600 font-mono text-[10px]">
                {tab.count}
              </span>
              {active && (
                <motion.div
                  layoutId="invoice-detail-tab"
                  className="absolute bottom-0 inset-x-0 h-0.5 bg-zinc-950 rounded-full"
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Tab Panels */}
      {activeTab === 'overview' && (
        <div className="space-y-4">
          <div className="surface-card p-5 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
            <MetaItem label="Invoice Date" value={invoice.invoice_date || '—'} mono />
            <MetaItem label="Due Date" value={invoice.due_date || '—'} mono />
            <MetaItem label="PO Number" value={invoice.po_number || '—'} mono />
            <MetaItem
              label="OCR Confidence"
              value={
                invoice.extraction_confidence
                  ? `${(Number(invoice.extraction_confidence) * 100).toFixed(1)}%`
                  : '—'
              }
              mono
            />
          </div>

          <div className="surface-card overflow-hidden">
            <div className="px-5 py-3.5 border-b border-zinc-100">
              <h3 className="text-sm font-semibold text-zinc-950">Extracted Line Items</h3>
            </div>
            {invoice.line_items?.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-zinc-100 bg-zinc-50/70 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                      <th className="py-2.5 px-5">#</th>
                      <th className="py-2.5 px-4">Description</th>
                      <th className="py-2.5 px-4 text-right">Qty</th>
                      <th className="py-2.5 px-4 text-right">Unit Price</th>
                      <th className="py-2.5 px-4 text-right">Total</th>
                      <th className="py-2.5 px-5">HSN/SAC</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100 text-xs">
                    {invoice.line_items.map((li) => (
                      <tr key={li.id} className="hover:bg-zinc-50/60">
                        <td className="py-3 px-5 font-mono text-zinc-400">{li.line_number}</td>
                        <td className="py-3 px-4 font-medium text-zinc-900">{li.description || '—'}</td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-zinc-600">
                          {li.quantity ?? '—'}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-zinc-600">
                          {formatMoney(li.original_unit_price, li.original_currency)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-zinc-900">
                          {formatMoney(li.original_total_price, li.original_currency)}
                        </td>
                        <td className="py-3 px-5 font-mono text-zinc-500">{li.hsn_sac_code || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <EmptyState
                icon={FileText}
                title="No line items extracted"
                description="This document had no itemized table or only header totals were extracted."
              />
            )}
          </div>
        </div>
      )}

      {activeTab === 'conversions' && (
        <div className="space-y-3">
          {conversions.length === 0 ? (
            <div className="surface-card">
              <EmptyState
                icon={Globe}
                title="No FX conversion needed"
                description="Invoice currency matched the PO currency directly."
              />
            </div>
          ) : (
            conversions.map((c) => (
              <div key={c.id} className="surface-card p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-semibold font-mono text-zinc-950">
                    {c.source_currency} → {c.target_currency}
                  </span>
                  <span className="text-xs font-mono text-zinc-500">
                    Rate: {c.exchange_rate} ({c.exchange_rate_date})
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs pt-3 border-t border-zinc-100">
                  <MetaItem label="Source Total" value={formatMoney(c.source_total_amount, c.source_currency)} mono />
                  <MetaItem label="Converted Total" value={formatMoney(c.converted_total_amount, c.target_currency)} mono />
                  <MetaItem label="Provider" value={c.exchange_rate_provider} />
                  <MetaItem label="Policy & Rounding" value={`${c.exchange_rate_date_policy} / ${c.rounding_mode}`} />
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === 'validations' && (
        <div className="space-y-3">
          {validations.length === 0 ? (
            <div className="surface-card">
              <EmptyState
                icon={ShieldCheck}
                title="No validation runs recorded"
                description="Validation history appears once the invoice is matched against a PO."
              />
            </div>
          ) : (
            validations.map((v) => (
              <div key={v.id} className="surface-card p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <StatusBadge status={v.result === 'PASS' ? 'MATCHED' : v.result} />
                  <span className="text-xs font-mono text-zinc-400">
                    {new Date(v.created_at).toLocaleString()}
                  </span>
                </div>
                {v.result_details && (
                  <p className="text-xs text-zinc-700 leading-relaxed">{v.result_details}</p>
                )}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs pt-3 border-t border-zinc-100">
                  <MetaItem label="Currency" value={v.comparison_currency} mono />
                  <MetaItem
                    label="Invoice Effective"
                    value={formatMoney(v.invoice_effective_total, v.comparison_currency)}
                    mono
                  />
                  <MetaItem
                    label="PO Total"
                    value={v.po_total_amount ? formatMoney(v.po_total_amount, v.comparison_currency) : '—'}
                    mono
                  />
                  <MetaItem
                    label="Discrepancy"
                    value={
                      v.amount_discrepancy != null
                        ? `${formatMoney(v.amount_discrepancy, v.comparison_currency)} (${v.discrepancy_percent ?? 0}%)`
                        : '—'
                    }
                    mono
                  />
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}

function MetaItem({ label, value, mono }) {
  return (
    <div>
      <div className="text-[11px] text-zinc-400 font-medium">{label}</div>
      <div className={`mt-0.5 font-semibold text-zinc-900 ${mono ? 'font-mono tabular-nums' : ''}`}>
        {value}
      </div>
    </div>
  );
}
