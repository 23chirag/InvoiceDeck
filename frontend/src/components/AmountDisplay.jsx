import React from 'react';
import { ArrowRight, Globe, ShieldCheck } from 'lucide-react';
import { formatMoney } from '../utils/format';

/**
 * Split-ledger comparison showing Original (immutable), Converted (if FX applied),
 * and Effective PO-currency amounts side by side.
 */
export default function AmountDisplay({ invoice }) {
  const { original_amounts, converted_amounts, effective_amounts, conversion_info } = invoice;
  const hasConversion = Boolean(conversion_info?.conversion_needed && converted_amounts);

  return (
    <div className="space-y-2.5">
      {hasConversion && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 rounded-lg bg-zinc-950 text-zinc-100 text-xs">
          <div className="flex items-center gap-2">
            <Globe className="w-3.5 h-3.5 text-teal-400 shrink-0" />
            <span className="font-mono font-semibold tracking-wide">
              {conversion_info.source_currency}
            </span>
            <ArrowRight className="w-3.5 h-3.5 text-zinc-500" />
            <span className="font-mono font-semibold tracking-wide text-teal-300">
              {conversion_info.target_currency}
            </span>
            <span className="text-zinc-600">|</span>
            <span className="font-mono tabular-nums text-zinc-300">
              1 {conversion_info.source_currency} = {Number(conversion_info.exchange_rate).toFixed(6)}{' '}
              {conversion_info.target_currency}
            </span>
          </div>
          <div className="flex items-center gap-2 text-zinc-400 text-[11px]">
            <span className="capitalize">
              {(conversion_info.exchange_rate_provider || '').replace(/_/g, ' ')}
            </span>
            {conversion_info.exchange_rate_date && (
              <>
                <span className="text-zinc-600">•</span>
                <span className="font-mono tabular-nums">{conversion_info.exchange_rate_date}</span>
              </>
            )}
          </div>
        </div>
      )}

      <div
        className={`grid gap-2.5 ${
          hasConversion ? 'grid-cols-1 md:grid-cols-3' : 'grid-cols-1 md:grid-cols-2'
        }`}
      >
        {/* Original Extracted Amounts */}
        <div className="rounded-xl border border-zinc-200/80 bg-white p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
              Original Extracted
            </span>
            <span className="px-2 py-0.5 rounded-md bg-zinc-100 text-zinc-700 font-mono text-[11px] font-semibold">
              {original_amounts?.currency || 'N/A'}
            </span>
          </div>
          <div className="text-2xl font-semibold font-mono tabular-nums text-zinc-950 tracking-tight">
            {formatMoney(original_amounts?.total_amount, original_amounts?.currency)}
          </div>
          <div className="mt-2.5 pt-2.5 border-t border-zinc-100 flex flex-wrap gap-x-4 gap-y-1 text-xs text-zinc-500 font-mono tabular-nums">
            <span>Sub {formatMoney(original_amounts?.subtotal, original_amounts?.currency)}</span>
            <span>
              Tax {formatMoney(original_amounts?.tax_amount, original_amounts?.currency)}
              {original_amounts?.gst_rate ? ` (${original_amounts.gst_rate}%)` : ''}
            </span>
          </div>
        </div>

        {/* Converted Amounts */}
        {hasConversion && (
          <div className="rounded-xl border border-teal-200/80 bg-teal-50/40 p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-teal-800">
                Converted to PO
              </span>
              <span className="px-2 py-0.5 rounded-md bg-teal-100/80 text-teal-800 font-mono text-[11px] font-semibold">
                {converted_amounts.currency}
              </span>
            </div>
            <div className="text-2xl font-semibold font-mono tabular-nums text-teal-950 tracking-tight">
              {formatMoney(converted_amounts.total_amount, converted_amounts.currency)}
            </div>
            <div className="mt-2.5 pt-2.5 border-t border-teal-200/50 flex flex-wrap gap-x-4 gap-y-1 text-xs text-teal-800/80 font-mono tabular-nums">
              <span>Sub {formatMoney(converted_amounts.subtotal, converted_amounts.currency)}</span>
              <span>Tax {formatMoney(converted_amounts.tax_amount, converted_amounts.currency)}</span>
            </div>
          </div>
        )}

        {/* Effective Amounts */}
        <div className="rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-zinc-600">
              <ShieldCheck className="w-3.5 h-3.5 text-zinc-500" />
              PO Match Basis
            </span>
            <span className="px-2 py-0.5 rounded-md bg-zinc-200/70 text-zinc-800 font-mono text-[11px] font-semibold">
              {effective_amounts?.currency || 'N/A'}
            </span>
          </div>
          <div className="text-2xl font-semibold font-mono tabular-nums text-zinc-950 tracking-tight">
            {formatMoney(effective_amounts?.total_amount, effective_amounts?.currency)}
          </div>
          <div className="mt-2.5 pt-2.5 border-t border-zinc-200/60 text-xs text-zinc-500">
            {hasConversion ? 'Deterministic FX applied' : 'Matched in native currency'}
          </div>
        </div>
      </div>
    </div>
  );
}
