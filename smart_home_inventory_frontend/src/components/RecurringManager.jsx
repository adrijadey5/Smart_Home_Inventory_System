import React, { useEffect, useMemo, useState } from "react";

export default function RecurringManager({ item, onAddRecurring }) {
  const [frequency, setFrequency] = useState("weekly");
  const [quantity, setQuantity] = useState(item?.quantity || 1);
  const [error, setError] = useState("");

  useEffect(() => {
    // sync defaults when item changes
    setQuantity(item?.quantity || 1);
  }, [item]);

  const increment = () => setQuantity((q) => Math.min(999, q + 1));
  const decrement = () => setQuantity((q) => Math.max(1, q - 1));
  const onChangeQty = (v) => {
    const n = Number(v) || 0;
    setQuantity(Math.max(1, Math.min(999, Math.floor(n))));
  };

  const computeNextRun = useMemo(() => {
    const now = new Date();
    const next = new Date(now);
    if (frequency === "daily") next.setDate(now.getDate() + 1);
    if (frequency === "weekly") next.setDate(now.getDate() + 7);
    if (frequency === "monthly") next.setMonth(now.getMonth() + 1);
    return next;
  }, [frequency]);

  function formatDate(d) {
    if (!d) return "—";
    try {
      return new Date(d).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
    } catch {
      return String(d);
    }
  }

  const handleSchedule = () => {
    setError("");
    if (!quantity || quantity <= 0) {
      setError("Enter a valid quantity (≥ 1).");
      return;
    }
    onAddRecurring?.({ ...item, quantity, frequency });
  };

  return (
    <div className="bg-slate-800/60 border border-slate-700 rounded-2xl p-4 shadow-sm w-full">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-md bg-indigo-600 flex items-center justify-center text-white">
              <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M8 7V3m8 4V3M3 11h18M5 21h14a2 2 0 002-2V7H3v12a2 2 0 002 2z" />
              </svg>
            </div>
            <div>
              <div className="text-sm font-semibold text-slate-100">Recurring</div>
              <div className="text-xs text-slate-400">Auto-add schedule</div>
            </div>
          </div>
        </div>

        <div className="text-xs text-slate-400">Preview</div>
      </div>

      <div className="mt-3 grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-3 items-center">
        {/* Frequency pills */}
        <div className="flex gap-2 flex-wrap">
          {["daily", "weekly", "monthly"].map((f) => (
            <button
              key={f}
              onClick={() => setFrequency(f)}
              className={`px-3 py-1 rounded-full text-sm font-medium transition ${
                frequency === f
                  ? "bg-indigo-500 text-white shadow"
                  : "bg-slate-700/40 text-slate-200 hover:bg-slate-700/60"
              }`}
              aria-pressed={frequency === f}
            >
              {f[0].toUpperCase() + f.slice(1)}
            </button>
          ))}
        </div>

        {/* Quantity stepper */}
        <div className="flex items-center gap-2 justify-end">
          <div className="text-xs text-slate-400 mr-2 hidden sm:block">Qty</div>
          <div className="inline-flex items-center bg-slate-900/50 border border-slate-700 rounded-full">
            <button
              onClick={decrement}
              className="px-3 py-2 rounded-l-full text-slate-200 hover:bg-slate-800"
              aria-label="Decrease quantity"
            >
              −
            </button>
            <input
              aria-label="Recurring quantity"
              value={quantity}
              onChange={(e) => onChangeQty(e.target.value)}
              className="w-16 text-center bg-transparent px-2 py-2 text-sm focus:outline-none"
            />
            <button
              onClick={increment}
              className="px-3 py-2 rounded-r-full text-slate-200 hover:bg-slate-800"
              aria-label="Increase quantity"
            >
              +
            </button>
          </div>
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between">
        <div className="text-xs text-slate-400">
          Next run: <span className="text-slate-200 font-medium">{formatDate(computeNextRun)}</span>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleSchedule}
            className="px-3 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-sm rounded-lg shadow-sm"
          >
            Schedule
          </button>
        </div>
      </div>

      {error && <div className="mt-2 text-xs text-rose-400">{error}</div>}
    </div>
  );
}
