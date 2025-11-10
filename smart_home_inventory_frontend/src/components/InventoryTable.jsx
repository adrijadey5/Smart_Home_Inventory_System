import React from "react";
import LowStockBadge from "./LowStockBadge";
import RecurringManager from "./RecurringManager";
import QuickAddButtons from "./QuickAddButtons";

const formatExpiry = (expiry) => {
  if (!expiry) return "—";
  const d = new Date(expiry);
  if (isNaN(d)) return expiry;
  return d.toLocaleDateString();
};

const qtyVariant = (qty) => {
  if (qty <= 0) return "bg-rose-600 text-white";
  if (qty <= 3) return "bg-amber-500 text-amber-900";
  return "bg-emerald-600 text-white";
};

export default function InventoryTable({ items, onDelete, onAddRecurring, onQuickAdd }) {
  if (!items || items.length === 0) {
    return (
      <div className="p-6 text-center text-slate-400">
        <div className="text-base font-semibold mb-1">No items</div>
        <div className="text-sm">Use Add or scan to populate inventory.</div>
      </div>
    );
  }

  return (
    <div className="overflow-auto rounded-lg border border-slate-700 bg-slate-900/40">
      <table className="w-full min-w-[640px] table-auto text-sm">
        <thead className="text-xs text-slate-400 uppercase tracking-wide">
          <tr>
            <th className="text-left px-3 py-2">Item</th>
            <th className="text-left px-3 py-2">Code</th>
            <th className="text-center px-3 py-2">Qty</th>
            <th className="text-left px-3 py-2">Expiry</th>
            <th className="text-right px-3 py-2">Actions</th>
          </tr>
        </thead>

        <tbody>
          {items.map((item) => {
            const expiry = formatExpiry(item.expiry_date);
            return (
              <tr
                key={item.id || `${item.name}-${item.code}`}
                className="group transition-colors hover:bg-slate-800/30"
              >
                <td className="px-3 py-2 align-middle">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-md bg-slate-700/40 flex items-center justify-center text-xs font-semibold text-slate-200 flex-shrink-0">
                      {item.name ? item.name.charAt(0).toUpperCase() : "?"}
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-slate-100 truncate">{item.name}</div>
                      <div className="text-xs text-slate-400 truncate">{item.id ? `#${item.id}` : ""}</div>
                    </div>
                  </div>
                </td>

                <td className="px-3 py-2 align-middle">
                  <div
                    className="inline-flex items-center px-2 py-0.5 rounded-md bg-slate-900 border border-slate-700 text-xs font-mono text-slate-300 max-w-[140px] truncate"
                    title={item.code || ""}
                  >
                    {item.code || "—"}
                  </div>
                </td>

                <td className="px-3 py-2 text-center align-middle">
                  <div className={`inline-flex items-center gap-2 px-2 py-0.5 rounded-full text-sm font-semibold ${qtyVariant(item.quantity)}`}>
                    <span className="min-w-[24px] text-center text-xs">{item.quantity}</span>
                    <LowStockBadge quantity={item.quantity} />
                  </div>
                </td>

                <td className="px-3 py-2 align-middle">
                  <div className={`text-sm ${item.expiry_date ? "text-slate-200" : "text-slate-400"}`}>{expiry}</div>
                </td>

                <td className="px-3 py-2 text-right align-middle">
                  <div className="inline-flex items-center gap-2">
                    {/* compact quick-add */}
                    <QuickAddButtons compact onAdd={(q) => onQuickAdd(item, q)} />

                    {/* delete - small icon */}
                    <button
                      onClick={() => onDelete(item.id)}
                      title="Delete"
                      className="w-8 h-8 inline-flex items-center justify-center rounded-md bg-rose-600 hover:bg-rose-500 text-white shadow-sm"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>

                    {/* recurring hidden on very small screens; shown as compact icon */}
                    <div className="hidden sm:block">
                      <RecurringManager item={item} onAddRecurring={onAddRecurring} />
                    </div>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
