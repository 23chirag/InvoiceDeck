import React from 'react';

export default function EmptyState({ icon: Icon, title, description, action }) {
  return (
    <div className="py-14 px-6 text-center flex flex-col items-center justify-center">
      {Icon && (
        <div className="w-11 h-11 rounded-xl bg-zinc-100 border border-zinc-200/80 flex items-center justify-center text-zinc-500 mb-3.5">
          <Icon className="w-5 h-5" />
        </div>
      )}
      <h3 className="text-sm font-semibold text-zinc-900">{title}</h3>
      {description && (
        <p className="text-xs text-zinc-500 mt-1 max-w-sm leading-relaxed">{description}</p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
