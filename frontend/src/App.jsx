import React, { useEffect, useState } from 'react';
import { Routes, Route, NavLink, Link, useLocation } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'framer-motion';
import {
  LayoutDashboard,
  UploadCloud,
  FileText,
  AlertCircle,
  ClipboardList,
  ArrowLeftRight,
  Menu,
  X,
  Plus,
  SlidersHorizontal,
  Search,
} from 'lucide-react';
import { listPendingReviews } from './services/api';
import CommandPalette from './components/CommandPalette';
import Dashboard from './pages/Dashboard';
import InvoiceUpload from './pages/InvoiceUpload';
import InvoiceList from './pages/InvoiceList';
import InvoiceDetail from './pages/InvoiceDetail';
import ReviewQueue from './pages/ReviewQueue';
import PurchaseOrders from './pages/PurchaseOrders';
import MatchingSettings from './pages/MatchingSettings';

const PAGE_TITLES = {
  '/': 'Overview',
  '/upload': 'Process Invoice',
  '/invoices': 'Invoices',
  '/review': 'Review Queue',
  '/purchase-orders': 'Purchase Orders',
  '/settings': 'Tolerance & Rules',
};

export default function App() {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const location = useLocation();

  const { data: pendingReviews = [] } = useQuery({
    queryKey: ['pendingReviews'],
    queryFn: listPendingReviews,
  });

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const workspaceItems = [
    { to: '/', label: 'Overview', icon: LayoutDashboard, end: true },
    { to: '/upload', label: 'Process Invoice', icon: UploadCloud },
    { to: '/invoices', label: 'Invoices', icon: FileText },
    {
      to: '/review',
      label: 'Review Queue',
      icon: AlertCircle,
      badge: pendingReviews.length > 0 ? pendingReviews.length : null,
    },
    { to: '/purchase-orders', label: 'Purchase Orders', icon: ClipboardList },
  ];

  const configItems = [
    { to: '/settings', label: 'Tolerance & Rules', icon: SlidersHorizontal },
  ];

  const currentPageLabel = location.pathname.startsWith('/invoices/')
    ? 'Invoice Audit'
    : PAGE_TITLES[location.pathname] || 'Workspace';

  const renderNavLink = (item) => {
    const Icon = item.icon;
    return (
      <NavLink
        key={item.to}
        to={item.to}
        end={item.end}
        onClick={() => setMobileNavOpen(false)}
        className={({ isActive }) =>
          `group relative flex items-center justify-between px-2.5 py-2 rounded-lg text-[13px] transition-all ${
            isActive
              ? 'bg-zinc-100 text-zinc-950 font-semibold'
              : 'text-zinc-600 font-medium hover:bg-zinc-100/60 hover:text-zinc-950'
          }`
        }
      >
        {({ isActive }) => (
          <>
            <span className="flex items-center gap-2.5">
              <Icon
                className={`w-4 h-4 transition-colors ${
                  isActive ? 'text-teal-700' : 'text-zinc-400 group-hover:text-zinc-600'
                }`}
              />
              {item.label}
            </span>
            {item.badge != null && (
              <span className="px-1.5 py-0.5 min-w-[20px] text-center text-[11px] font-mono font-semibold rounded-md bg-amber-100/90 text-amber-800 border border-amber-200/80">
                {item.badge}
              </span>
            )}
          </>
        )}
      </NavLink>
    );
  };

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-white">
      {/* Brand */}
      <div className="h-14 px-4 border-b border-zinc-200/80 flex items-center justify-between">
        <Link
          to="/"
          className="flex items-center gap-2.5 group"
          onClick={() => setMobileNavOpen(false)}
        >
          <div className="w-7 h-7 rounded-lg bg-zinc-950 text-teal-400 flex items-center justify-center shadow-sm group-hover:bg-teal-700 group-hover:text-white transition-colors">
            <ArrowLeftRight className="w-3.5 h-3.5" />
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-sm font-bold tracking-tight text-zinc-950">invoiceDeck</span>
            <span className="text-[10px] font-mono font-medium text-zinc-400">v1.0</span>
          </div>
        </Link>
        <button
          className="lg:hidden p-1.5 rounded-md text-zinc-500 hover:bg-zinc-100"
          onClick={() => setMobileNavOpen(false)}
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Primary CTA */}
      <div className="px-3.5 pt-4 pb-2">
        <Link
          to="/upload"
          onClick={() => setMobileNavOpen(false)}
          className="btn-primary w-full py-2"
        >
          <Plus className="w-3.5 h-3.5 text-teal-400" />
          Upload Invoice
        </Link>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-2 space-y-5 overflow-y-auto">
        <div>
          <div className="px-2.5 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
            Workspace
          </div>
          <div className="space-y-0.5">{workspaceItems.map(renderNavLink)}</div>
        </div>

        <div>
          <div className="px-2.5 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-400">
            Configuration
          </div>
          <div className="space-y-0.5">{configItems.map(renderNavLink)}</div>
        </div>
      </nav>

      {/* Footer */}
      <div className="p-3.5 border-t border-zinc-200/80">
        <div className="rounded-lg bg-zinc-50 border border-zinc-200/80 p-3">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-[11px] font-semibold text-zinc-700">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              FX Engine Active
            </span>
            <span className="text-[10px] font-mono text-zinc-400">ISO 4217</span>
          </div>
          <p className="mt-1 text-[11px] text-zinc-500 leading-relaxed">
            Deterministic conversion &amp; PO tolerance checks enabled.
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#FAFAFA] text-zinc-950">
      <CommandPalette open={cmdOpen} onClose={() => setCmdOpen(false)} />

      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-60 shrink-0 border-r border-zinc-200/80 sticky top-0 h-screen">
        <SidebarContent />
      </aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileNavOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileNavOpen(false)}
              className="fixed inset-0 bg-zinc-950/35 backdrop-blur-[2px] z-40 lg:hidden"
            />
            <motion.aside
              initial={{ x: -240 }}
              animate={{ x: 0 }}
              exit={{ x: -240 }}
              transition={{ type: 'spring', damping: 30, stiffness: 320 }}
              className="fixed inset-y-0 left-0 w-60 border-r border-zinc-200 z-50 lg:hidden"
            >
              <SidebarContent />
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Command Header */}
        <header className="h-14 bg-white/80 backdrop-blur-md border-b border-zinc-200/80 px-4 sm:px-6 lg:px-8 flex items-center justify-between sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden p-1.5 rounded-lg text-zinc-600 hover:bg-zinc-100"
              aria-label="Open navigation"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2 text-xs">
              <span className="text-zinc-400 font-medium hidden sm:inline">invoiceDeck</span>
              <span className="text-zinc-300 hidden sm:inline">/</span>
              <span className="font-semibold text-zinc-900">{currentPageLabel}</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setCmdOpen(true)}
              className="inline-flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg border border-zinc-200/90 bg-zinc-50/70 hover:bg-zinc-100 text-xs text-zinc-500 transition-colors"
            >
              <Search className="w-3.5 h-3.5 text-zinc-400" />
              <span className="hidden sm:inline">Quick jump...</span>
              <span className="kbd-key hidden sm:inline-flex">⌘K</span>
            </button>
          </div>
        </header>

        <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -3 }}
              transition={{ duration: 0.15, ease: 'easeOut' }}
            >
              <Routes location={location}>
                <Route path="/" element={<Dashboard />} />
                <Route path="/upload" element={<InvoiceUpload />} />
                <Route path="/invoices" element={<InvoiceList />} />
                <Route path="/invoices/:id" element={<InvoiceDetail />} />
                <Route path="/review" element={<ReviewQueue />} />
                <Route path="/purchase-orders" element={<PurchaseOrders />} />
                <Route path="/settings" element={<MatchingSettings />} />
              </Routes>
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}
