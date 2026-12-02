import React, { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'framer-motion';
import { toast } from 'sonner';
import { Plus, FileJson, X, UploadCloud, ClipboardList } from 'lucide-react';
import {
  listPurchaseOrders,
  createPurchaseOrder,
  bulkCreatePurchaseOrders,
  uploadPurchaseOrdersJson,
} from '../services/api';
import EmptyState from '../components/EmptyState';
import { formatMoney } from '../utils/format';

export default function PurchaseOrders() {
  const [currencyFilter, setCurrencyFilter] = useState('');
  const [modalMode, setModalMode] = useState(null); // 'single' | 'bulk' | null
  const [jsonInput, setJsonInput] = useState('');
  const [jsonFile, setJsonFile] = useState(null);
  const [form, setForm] = useState({
    po_number: '',
    vendor_name: '',
    currency: 'USD',
    subtotal_amount: '',
    tax_amount: '0',
    total_amount: '',
    po_date: new Date().toISOString().slice(0, 10),
    description: '',
  });

  const queryClient = useQueryClient();

  const { data: pos = [], isLoading } = useQuery({
    queryKey: ['purchaseOrders'],
    queryFn: () => listPurchaseOrders(),
  });

  const currencies = useMemo(() => [...new Set(pos.map((p) => p.currency))], [pos]);

  const filteredPOs = useMemo(
    () => (currencyFilter ? pos.filter((p) => p.currency === currencyFilter) : pos),
    [pos, currencyFilter]
  );

  const singleMutation = useMutation({
    mutationFn: (payload) => createPurchaseOrder(payload),
    onSuccess: () => {
      toast.success('Purchase Order created');
      queryClient.invalidateQueries({ queryKey: ['purchaseOrders'] });
      setModalMode(null);
    },
    onError: (err) => {
      toast.error(err.response?.data?.detail || err.message);
    },
  });

  const bulkMutation = useMutation({
    mutationFn: async () => {
      if (jsonFile) {
        return uploadPurchaseOrdersJson(jsonFile);
      }
      const parsed = JSON.parse(jsonInput);
      return bulkCreatePurchaseOrders(parsed);
    },
    onSuccess: (res) => {
      toast.success(`Imported ${res.created_count} POs (${res.skipped_count} skipped)`);
      queryClient.invalidateQueries({ queryKey: ['purchaseOrders'] });
      setModalMode(null);
      setJsonInput('');
      setJsonFile(null);
    },
    onError: (err) => {
      const detail = err.response?.data?.detail;
      toast.error(typeof detail === 'string' ? detail : err.message || 'Invalid JSON');
    },
  });

  const handleSingleSubmit = (e) => {
    e.preventDefault();
    singleMutation.mutate({
      ...form,
      currency: form.currency.toUpperCase(),
      subtotal_amount: parseFloat(form.subtotal_amount),
      tax_amount: parseFloat(form.tax_amount || '0'),
      total_amount: parseFloat(form.total_amount),
    });
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-950">Purchase Orders</h1>
          <p className="text-sm text-zinc-500 mt-1">
            PO currency defines the target currency and balance ceiling for invoice matching.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setModalMode('bulk')} className="btn-secondary">
            <FileJson className="w-3.5 h-3.5 text-teal-700" />
            Import JSON Array
          </button>
          <button onClick={() => setModalMode('single')} className="btn-primary">
            <Plus className="w-3.5 h-3.5 text-teal-400" />
            New PO
          </button>
        </div>
      </div>

      {/* Currency Filter Pills */}
      {currencies.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            onClick={() => setCurrencyFilter('')}
            className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors ${
              !currencyFilter
                ? 'bg-zinc-950 text-white border-zinc-950'
                : 'bg-white border-zinc-200 text-zinc-600 hover:bg-zinc-50'
            }`}
          >
            All ({pos.length})
          </button>
          {currencies.map((code) => (
            <button
              key={code}
              onClick={() => setCurrencyFilter(code)}
              className={`px-3 py-1 rounded-full text-xs font-mono font-medium border transition-colors ${
                currencyFilter === code
                  ? 'bg-teal-700 text-white border-teal-700'
                  : 'bg-white border-zinc-200 text-zinc-600 hover:bg-zinc-50'
              }`}
            >
              {code}
            </button>
          ))}
        </div>
      )}

      {/* PO Table */}
      <div className="surface-card overflow-hidden">
        {isLoading ? (
          <div className="p-6 space-y-3 animate-pulse">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-11 bg-zinc-100 rounded-lg" />
            ))}
          </div>
        ) : filteredPOs.length === 0 ? (
          <EmptyState
            icon={ClipboardList}
            title="No purchase orders found"
            description="Create a single PO or bulk-import a JSON array to start reconciling invoices."
            action={
              <button onClick={() => setModalMode('bulk')} className="btn-primary">
                <FileJson className="w-3.5 h-3.5 text-teal-400" />
                Import JSON Array
              </button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-zinc-200/80 bg-zinc-50/70 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                  <th className="py-3 px-5">PO Number</th>
                  <th className="py-3 px-4">Vendor</th>
                  <th className="py-3 px-4">Currency</th>
                  <th className="py-3 px-4 text-right">Total</th>
                  <th className="py-3 px-4 text-right">Remaining</th>
                  <th className="py-3 px-4 w-40">Utilization</th>
                  <th className="py-3 px-5 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 text-sm">
                {filteredPOs.map((po) => {
                  const total = Number(po.total_amount) || 0;
                  const invoiced = Number(po.total_invoiced_amount) || 0;
                  const pct = total > 0 ? Math.min(100, Math.round((invoiced / total) * 100)) : 0;

                  return (
                    <tr key={po.id} className="hover:bg-zinc-50/80 transition-colors">
                      <td className="py-3.5 px-5 font-mono text-xs font-semibold text-zinc-950">
                        {po.po_number}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-zinc-700">{po.vendor_name}</td>
                      <td className="py-3.5 px-4">
                        <span className="px-2 py-0.5 rounded-md bg-zinc-100 text-zinc-800 font-mono text-[11px] font-semibold">
                          {po.currency}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-xs font-medium text-zinc-900">
                        {formatMoney(po.total_amount, po.currency)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-xs text-zinc-600">
                        {formatMoney(po.remaining_balance, po.currency)}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2">
                          <div className="flex-1 h-1.5 bg-zinc-100 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-teal-600 rounded-full transition-all duration-300"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span className="text-[11px] font-mono tabular-nums text-zinc-500 w-9 text-right">
                            {pct}%
                          </span>
                        </div>
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <span
                          className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-medium border ${
                            po.status === 'OPEN'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200/80'
                              : 'bg-zinc-100 text-zinc-600 border-zinc-200/80'
                          }`}
                        >
                          {po.status}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal */}
      <AnimatePresence>
        {modalMode && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setModalMode(null)}
              className="fixed inset-0 bg-zinc-950/35 backdrop-blur-[2px]"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.97, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 8 }}
              transition={{ duration: 0.14 }}
              className="relative bg-white rounded-2xl border border-zinc-200 shadow-elevated w-full max-w-lg p-6 z-10 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-zinc-950">
                  {modalMode === 'single' ? 'Create Purchase Order' : 'Import POs (JSON Array)'}
                </h2>
                <button
                  onClick={() => setModalMode(null)}
                  className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-700 hover:bg-zinc-100 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {modalMode === 'single' ? (
                <form onSubmit={handleSingleSubmit} className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <Field
                      label="PO Number *"
                      value={form.po_number}
                      onChange={(v) => setForm({ ...form, po_number: v })}
                      placeholder="PO-2026-001"
                      required
                    />
                    <Field
                      label="Vendor Name *"
                      value={form.vendor_name}
                      onChange={(v) => setForm({ ...form, vendor_name: v })}
                      required
                    />
                    <Field
                      label="Currency (ISO 4217) *"
                      value={form.currency}
                      onChange={(v) => setForm({ ...form, currency: v.toUpperCase() })}
                      maxLength={3}
                      required
                    />
                    <Field
                      label="PO Date *"
                      type="date"
                      value={form.po_date}
                      onChange={(v) => setForm({ ...form, po_date: v })}
                      required
                    />
                    <Field
                      label="Subtotal *"
                      type="number"
                      step="0.01"
                      value={form.subtotal_amount}
                      onChange={(v) => setForm({ ...form, subtotal_amount: v })}
                      required
                    />
                    <Field
                      label="Tax Amount"
                      type="number"
                      step="0.01"
                      value={form.tax_amount}
                      onChange={(v) => setForm({ ...form, tax_amount: v })}
                    />
                    <Field
                      label="Total Amount *"
                      type="number"
                      step="0.01"
                      value={form.total_amount}
                      onChange={(v) => setForm({ ...form, total_amount: v })}
                      required
                    />
                    <Field
                      label="Description"
                      value={form.description}
                      onChange={(v) => setForm({ ...form, description: v })}
                    />
                  </div>
                  <div className="pt-2 flex justify-end gap-2">
                    <button type="button" onClick={() => setModalMode(null)} className="btn-secondary">
                      Cancel
                    </button>
                    <button type="submit" disabled={singleMutation.isPending} className="btn-primary">
                      {singleMutation.isPending ? 'Creating...' : 'Create PO'}
                    </button>
                  </div>
                </form>
              ) : (
                <div className="space-y-4">
                  <label className="flex items-center justify-center gap-2 p-5 rounded-xl border-2 border-dashed border-zinc-200 hover:border-teal-600 hover:bg-zinc-50/70 cursor-pointer text-xs text-zinc-600 transition-colors">
                    <UploadCloud className="w-4 h-4 text-teal-700" />
                    <span>{jsonFile ? jsonFile.name : 'Choose a .json file (or paste array below)'}</span>
                    <input
                      type="file"
                      accept=".json,application/json"
                      className="hidden"
                      onChange={(e) => setJsonFile(e.target.files[0] || null)}
                    />
                  </label>

                  {!jsonFile && (
                    <textarea
                      rows={7}
                      value={jsonInput}
                      onChange={(e) => setJsonInput(e.target.value)}
                      placeholder='[{"po_number": "PO-101", "vendor_name": "Acme", "currency": "USD", ...}]'
                      className="input-field font-mono text-xs"
                    />
                  )}

                  <div className="flex justify-end gap-2">
                    <button type="button" onClick={() => setModalMode(null)} className="btn-secondary">
                      Cancel
                    </button>
                    <button
                      onClick={() => bulkMutation.mutate()}
                      disabled={bulkMutation.isPending || (!jsonFile && !jsonInput.trim())}
                      className="btn-primary"
                    >
                      {bulkMutation.isPending ? 'Importing...' : 'Import POs'}
                    </button>
                  </div>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Field({ label, value, onChange, ...rest }) {
  return (
    <div>
      <label className="block text-[11px] font-semibold text-zinc-600 mb-1">{label}</label>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="input-field py-1.5 text-xs"
        {...rest}
      />
    </div>
  );
}
