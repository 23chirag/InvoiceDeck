import React from 'react';

const STATUS_MAP = {
  PENDING_EXTRACTION: {
    label: 'Extracting',
    dot: 'bg-zinc-400',
    pill: 'bg-zinc-100 text-zinc-700 border-zinc-200/80',
  },
  EXTRACTED: {
    label: 'Extracted',
    dot: 'bg-sky-500',
    pill: 'bg-sky-50 text-sky-700 border-sky-200/80',
  },
  PENDING_CONVERSION: {
    label: 'Converting FX',
    dot: 'bg-indigo-500',
    pill: 'bg-indigo-50 text-indigo-700 border-indigo-200/80',
  },
  CONVERTED: {
    label: 'Converted',
    dot: 'bg-indigo-500',
    pill: 'bg-indigo-50 text-indigo-700 border-indigo-200/80',
  },
  PENDING_MATCHING: {
    label: 'Matching PO',
    dot: 'bg-violet-500',
    pill: 'bg-violet-50 text-violet-700 border-violet-200/80',
  },
  MATCHED: {
    label: 'Matched',
    dot: 'bg-emerald-500',
    pill: 'bg-emerald-50 text-emerald-700 border-emerald-200/80',
  },
  APPROVED: {
    label: 'Approved',
    dot: 'bg-teal-600',
    pill: 'bg-teal-50 text-teal-800 border-teal-200/80',
  },
  NEEDS_REVIEW: {
    label: 'Needs Review',
    dot: 'bg-amber-500',
    pill: 'bg-amber-50 text-amber-800 border-amber-200/80',
  },
  REJECTED: {
    label: 'Rejected',
    dot: 'bg-rose-500',
    pill: 'bg-rose-50 text-rose-700 border-rose-200/80',
  },
  ERROR: {
    label: 'Error',
    dot: 'bg-red-500',
    pill: 'bg-red-50 text-red-700 border-red-200/80',
  },
};

export default function StatusBadge({ status }) {
  const cfg = STATUS_MAP[status] || {
    label: status || 'Unknown',
    dot: 'bg-zinc-400',
    pill: 'bg-zinc-100 text-zinc-700 border-zinc-200/80',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium border whitespace-nowrap ${cfg.pill}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${cfg.dot}`} />
      {cfg.label}
    </span>
  );
}
