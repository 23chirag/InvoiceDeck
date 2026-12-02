import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Search,
  LayoutDashboard,
  UploadCloud,
  FileText,
  AlertCircle,
  ClipboardList,
  SlidersHorizontal,
  ArrowRight,
  CornerDownLeft,
} from 'lucide-react';

const NAV_COMMANDS = [
  { id: 'nav-overview', label: 'Overview', section: 'Navigation', to: '/', icon: LayoutDashboard },
  { id: 'nav-upload', label: 'Process Invoice / Batch Upload', section: 'Actions', to: '/upload', icon: UploadCloud },
  { id: 'nav-invoices', label: 'Invoices Ledger', section: 'Navigation', to: '/invoices', icon: FileText },
  { id: 'nav-review', label: 'Review Queue', section: 'Navigation', to: '/review', icon: AlertCircle },
  { id: 'nav-pos', label: 'Purchase Orders', section: 'Navigation', to: '/purchase-orders', icon: ClipboardList },
  { id: 'nav-settings', label: 'Tolerance & Matching Rules', section: 'Configuration', to: '/settings', icon: SlidersHorizontal },
];

export default function CommandPalette({ open, onClose }) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const cachedInvoices = queryClient.getQueryData(['invoices']) || [];

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    const navMatches = NAV_COMMANDS.filter(
      (c) => !q || c.label.toLowerCase().includes(q) || c.section.toLowerCase().includes(q)
    );
    const invMatches = q
      ? cachedInvoices
          .filter(
            (inv) =>
              (inv.invoice_number || '').toLowerCase().includes(q) ||
              (inv.vendor_name || '').toLowerCase().includes(q) ||
              (inv.po_number || '').toLowerCase().includes(q)
          )
          .slice(0, 5)
          .map((inv) => ({
            id: `inv-${inv.id}`,
            label: `${inv.invoice_number || inv.source_filename || 'Invoice'} — ${inv.vendor_name || 'Unknown'}`,
            section: 'Invoices',
            to: `/invoices/${inv.id}`,
            icon: FileText,
            meta: inv.po_number || inv.status,
          }))
      : [];
    return [...navMatches, ...invMatches];
  }, [query, cachedInvoices]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query, open]);

  useEffect(() => {
    if (!open) {
      setQuery('');
      return;
    }
    const handleKey = (e) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((prev) => (items.length ? (prev + 1) % items.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((prev) => (items.length ? (prev - 1 + items.length) % items.length : 0));
      } else if (e.key === 'Enter' && items[activeIndex]) {
        e.preventDefault();
        navigate(items[activeIndex].to);
        onClose();
      } else if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, items, activeIndex, navigate, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.12 }}
          onClick={onClose}
          className="fixed inset-0 z-50 bg-zinc-950/35 backdrop-blur-[2px] flex items-start justify-center pt-[14vh] px-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.98, y: -8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, y: -8 }}
            transition={{ duration: 0.14 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg bg-white rounded-2xl border border-zinc-200 shadow-elevated overflow-hidden"
          >
            <div className="flex items-center gap-2.5 px-4 py-3 border-b border-zinc-100">
              <Search className="w-4 h-4 text-zinc-400 shrink-0" />
              <input
                autoFocus
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Jump to page, invoice #, vendor, or PO..."
                className="flex-1 text-sm text-zinc-950 placeholder:text-zinc-400 focus:outline-none bg-transparent"
              />
              <span className="kbd-key">ESC</span>
            </div>

            <div className="max-h-72 overflow-y-auto p-1.5">
              {items.length === 0 ? (
                <div className="py-8 text-center text-xs text-zinc-400">
                  No matching commands or invoices.
                </div>
              ) : (
                items.map((item, idx) => {
                  const Icon = item.icon;
                  const isActive = idx === activeIndex;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => {
                        navigate(item.to);
                        onClose();
                      }}
                      className={`w-full flex items-center justify-between gap-3 px-3 py-2 rounded-lg text-left transition-colors ${
                        isActive ? 'bg-zinc-100 text-zinc-950' : 'text-zinc-600 hover:bg-zinc-50'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-teal-700' : 'text-zinc-400'}`} />
                        <span className="text-xs font-medium truncate">{item.label}</span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-[10px] font-medium text-zinc-400">
                          {item.meta || item.section}
                        </span>
                        {isActive && <ArrowRight className="w-3.5 h-3.5 text-zinc-400" />}
                      </div>
                    </button>
                  );
                })
              )}
            </div>

            <div className="px-3.5 py-2 bg-zinc-50 border-t border-zinc-100 flex items-center justify-between text-[11px] text-zinc-400">
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1">
                  <span className="kbd-key">↑</span>
                  <span className="kbd-key">↓</span>
                  Navigate
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="kbd-key">
                    <CornerDownLeft className="w-2.5 h-2.5" />
                  </span>
                  Open
                </span>
              </div>
              <span>invoiceDeck Command</span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
