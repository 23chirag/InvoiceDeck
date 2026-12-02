import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'framer-motion';
import { Search, X, ArrowUpRight, UploadCloud, FileText } from 'lucide-react';
import { listInvoices } from '../services/api';
import StatusBadge from '../components/StatusBadge';
import AmountDisplay from '../components/AmountDisplay';
import EmptyState from '../components/EmptyState';
import { formatMoney } from '../utils/format';

const STATUS_FILTERS = ['', 'NEEDS_REVIEW', 'MATCHED', 'APPROVED', 'REJECTED', 'ERROR'];

export default function InvoiceList() {
  const [search, setSearch] = useState('');
  const [filterCurrency, setFilterCurrency] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [selectedInvoice, setSelectedInvoice] = useState(null);

  const { data: invoices = [], isLoading } = useQuery({
    queryKey: ['invoices', filterCurrency, filterStatus],
    queryFn: () =>
      listInvoices({
        ...(filterCurrency ? { currency: filterCurrency } : {}),
        ...(filterStatus ? { status: filterStatus } : {}),
      }),
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return invoices;
    return invoices.filter(
      (inv) =>
        (inv.invoice_number || '').toLowerCase().includes(q) ||
        (inv.vendor_name || '').toLowerCase().includes(q) ||
        (inv.po_number || '').toLowerCase().includes(q) ||
        (inv.source_filename || '').toLowerCase().includes(q)
    );
  }, [invoices, search]);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-950">Invoices</h1>
          <p className="text-sm text-zinc-500 mt-1">
            Inspect extracted amounts, FX rates, and PO match status across all documents.
          </p>
        </div>
        <Link to="/upload" className="btn-primary self-start">
          <UploadCloud className="w-3.5 h-3.5 text-teal-400" />
          Upload Invoice
        </Link>
      </div>

      {/* Search & Filters */}
      <div className="surface-card p-3 flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search invoice #, vendor, PO #..."
            className="input-field pl-9 py-1.5 text-xs"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={filterCurrency}
            onChange={(e) => setFilterCurrency(e.target.value.toUpperCase())}
            placeholder="CCY"
            maxLength={3}
            className="w-20 px-2.5 py-1.5 rounded-lg border border-zinc-200 bg-white text-xs font-mono uppercase placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-teal-600/15 focus:border-teal-600"
          />

          <div className="flex flex-wrap gap-1 bg-zinc-100/80 p-1 rounded-lg border border-zinc-200/70">
            {STATUS_FILTERS.map((st) => (
              <button
                key={st || 'ALL'}
                onClick={() => setFilterStatus(st)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-all ${
                  filterStatus === st
                    ? 'bg-white text-zinc-950 shadow-sm font-semibold'
                    : 'text-zinc-600 hover:text-zinc-950'
                }`}
              >
                {st ? st.replace('_', ' ') : 'All'}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="surface-card overflow-hidden">
        {isLoading ? (
          <div className="p-6 space-y-3 animate-pulse">
            {[1, 2, 3, 4, 5].map((n) => (
              <div key={n} className="h-11 bg-zinc-100 rounded-lg" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={FileText}
            title="No invoices match your filters"
            description="Try clearing your search or status filters, or upload a new invoice."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-zinc-200/80 bg-zinc-50/70 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                  <th className="py-3 px-5">Invoice / Vendor</th>
                  <th className="py-3 px-4">Original</th>
                  <th className="py-3 px-4">Converted</th>
                  <th className="py-3 px-4">PO #</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-5 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 text-sm">
                {filtered.map((inv) => (
                  <tr
                    key={inv.id}
                    onClick={() => setSelectedInvoice(inv)}
                    className="hover:bg-zinc-50/90 cursor-pointer transition-colors group"
                  >
                    <td className="py-3.5 px-5">
                      <div className="font-semibold text-zinc-950 group-hover:text-teal-700 transition-colors">
                        {inv.invoice_number || inv.source_filename || 'Untitled'}
                      </div>
                      <div className="text-xs text-zinc-500 mt-0.5">{inv.vendor_name || '—'}</div>
                    </td>
                    <td className="py-3.5 px-4 font-mono tabular-nums text-xs font-medium text-zinc-900">
                      {formatMoney(
                        inv.original_amounts?.total_amount,
                        inv.original_amounts?.currency
                      )}
                    </td>
                    <td className="py-3.5 px-4 font-mono tabular-nums text-xs text-zinc-500">
                      {inv.converted_amounts
                        ? formatMoney(
                            inv.converted_amounts.total_amount,
                            inv.converted_amounts.currency
                          )
                        : '—'}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs text-zinc-600">
                      {inv.po_number || '—'}
                    </td>
                    <td className="py-3.5 px-4 font-mono tabular-nums text-xs text-zinc-500">
                      {inv.invoice_date || '—'}
                    </td>
                    <td className="py-3.5 px-5 text-right">
                      <StatusBadge status={inv.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Quick-Inspect Slide-Over Drawer */}
      <AnimatePresence>
        {selectedInvoice && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedInvoice(null)}
              className="fixed inset-0 bg-zinc-950/30 backdrop-blur-[2px] z-40"
            />
            <motion.aside
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 32, stiffness: 320 }}
              className="fixed inset-y-0 right-0 w-full max-w-xl bg-white border-l border-zinc-200 shadow-elevated z-50 flex flex-col"
            >
              <div className="px-6 py-4 border-b border-zinc-200/80 flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2.5">
                    <h2 className="text-base font-semibold text-zinc-950">
                      {selectedInvoice.invoice_number || selectedInvoice.source_filename}
                    </h2>
                    <StatusBadge status={selectedInvoice.status} />
                  </div>
                  <p className="text-xs text-zinc-500 mt-0.5">
                    {selectedInvoice.vendor_name || 'Unknown vendor'}
                  </p>
                </div>
                <button
                  onClick={() => setSelectedInvoice(null)}
                  className="p-1.5 rounded-lg text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-6 space-y-5">
                {selectedInvoice.review_reason && (
                  <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200/90 text-xs text-amber-900 leading-relaxed">
                    <span className="font-semibold">Flag: </span>
                    {selectedInvoice.review_reason}
                  </div>
                )}

                <AmountDisplay invoice={selectedInvoice} />

                <div className="rounded-xl border border-zinc-200/80 bg-zinc-50/50 divide-y divide-zinc-200/70 text-xs">
                  <div className="px-4 py-2.5 flex justify-between">
                    <span className="text-zinc-500">PO Reference</span>
                    <span className="font-mono font-semibold text-zinc-900">
                      {selectedInvoice.po_number || '—'}
                    </span>
                  </div>
                  <div className="px-4 py-2.5 flex justify-between">
                    <span className="text-zinc-500">Invoice Date</span>
                    <span className="font-mono text-zinc-900">
                      {selectedInvoice.invoice_date || '—'}
                    </span>
                  </div>
                  <div className="px-4 py-2.5 flex justify-between">
                    <span className="text-zinc-500">Source File</span>
                    <span className="font-mono text-zinc-900 truncate max-w-[240px]">
                      {selectedInvoice.source_filename || '—'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="px-6 py-4 border-t border-zinc-200/80 bg-zinc-50/70 flex items-center justify-between">
                <button onClick={() => setSelectedInvoice(null)} className="btn-secondary">
                  Close
                </button>
                <Link to={`/invoices/${selectedInvoice.id}`} className="btn-primary">
                  Open Full Audit <ArrowUpRight className="w-3.5 h-3.5 text-teal-400" />
                </Link>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
