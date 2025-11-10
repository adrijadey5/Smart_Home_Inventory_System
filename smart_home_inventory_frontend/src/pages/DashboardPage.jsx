import React, { useEffect, useState } from "react";
import { listItems, addItem, deleteItem } from "../services/api";
import ItemForm from "../components/ItemForm";
import BarcodeSimulator from "../components/BarcodeSimulator";

export default function DashboardPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [lowStock, setLowStock] = useState([]);
  const [expiringSoon, setExpiringSoon] = useState([]);
  const [search, setSearch] = useState("");
  const [toast, setToast] = useState(null);

  // ✅ Fetch items from backend
  const fetchItems = async () => {
    setLoading(true);
    try {
      const data = await listItems();
      const validItems = Array.isArray(data) ? data : [];
      setItems(validItems);

      // 🔍 Low-stock items (quantity ≤ 3)
      setLowStock(validItems.filter((item) => item.quantity <= 3));

      // ⏳ Expiring within 1 day
      const now = new Date();
      setExpiringSoon(
        validItems.filter((item) => {
          if (!item.expiry_date) return false;
          const expiry = new Date(item.expiry_date);
          const diffDays = Math.ceil((expiry - now) / (1000 * 60 * 60 * 24));
          return diffDays <= 1 && diffDays >= 0;
        })
      );
    } catch (error) {
      console.error("❌ Failed to fetch items:", error);
      setToast({ type: "error", message: "Failed to load inventory." });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchItems();
  }, []);

  // ✅ Add new item manually
  const handleAdd = async (newItem) => {
    try {
      await addItem(newItem);
      await fetchItems();
      setToast({ type: "success", message: "Item added." });
    } catch (error) {
      console.error("❌ Failed to add item:", error);
      setToast({ type: "error", message: "Add failed." });
    }
  };

  // ✅ Handle barcode scan result (with expiry)
  const handleBarcodeScan = async (scannedData) => {
    try {
      // scannedData = { product, action, expiry, success }
      if (scannedData && scannedData.success) {
        await fetchItems();
        setToast({ type: "success", message: scannedData.message || "Scan processed." });
      } else if (scannedData && scannedData.message) {
        setToast({ type: "error", message: scannedData.message });
      }
    } catch (error) {
      console.error("❌ Failed to refresh after barcode scan:", error);
      setToast({ type: "error", message: "Refresh after scan failed." });
    }
  };

  // ✅ Delete item
  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this item?")) return;
    try {
      await deleteItem(id);
      await fetchItems();
      setToast({ type: "success", message: "Deleted." });
    } catch (error) {
      console.error("❌ Failed to delete item:", error);
      setToast({ type: "error", message: "Delete failed." });
    }
  };

  // small toast auto-clear
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3000);
    return () => clearTimeout(t);
  }, [toast]);

  // filter items
  const filtered = items.filter((it) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (it.name || "").toLowerCase().includes(q) || (it.code || "").toLowerCase().includes(q);
  });

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-900 to-slate-800 text-gray-100 p-6">
      {/* Header */}
      <div className="max-w-7xl mx-auto mb-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-white">🏠 Smart Home Inventory</h1>
          <p className="mt-1 text-sm text-slate-300">Professional dashboard — quick insights, fast actions.</p>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden sm:flex flex-col text-right mr-2">
            <span className="text-xs text-slate-300">Tracked</span>
            <span className="font-semibold text-white">{items.length}</span>
          </div>
          <button
            onClick={() => fetchItems()}
            className="inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-sky-500 to-indigo-500 hover:from-sky-600 hover:to-indigo-600 rounded-full shadow-md text-white text-sm"
          >
            Sync
          </button>
        </div>
      </div>

      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left column: controls + scanner */}
        <div className="lg:col-span-4 space-y-6">
          <div className="rounded-2xl bg-slate-800/60 p-5 border border-slate-700 shadow-md">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold">Quick Add</h2>
                <p className="text-sm text-slate-400 mt-1">Add item manually to inventory.</p>
              </div>
            </div>
            <div className="mt-4">
              <ItemForm onItemAdded={handleAdd} />
            </div>
          </div>

          <div className="rounded-2xl bg-gradient-to-br from-indigo-700 to-sky-600 p-5 text-white shadow-xl border border-indigo-600">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold">Barcode Scanner</h3>
                <p className="text-sm opacity-90 mt-1">Scan to auto-add or update items.</p>
              </div>
              <div className="text-xs opacity-90">Live</div>
            </div>

            <div className="mt-4">
              <BarcodeSimulator onScan={handleBarcodeScan} />
            </div>

            <div className="mt-4 text-xs opacity-90">
              Tip: Hold barcode steady. Backend receives scan events at your configured API.
            </div>
          </div>

          <div className="rounded-2xl bg-slate-800/60 p-4 border border-slate-700 shadow-sm">
            <div className="flex justify-between items-center mb-2">
              <div>
                <h4 className="text-sm text-slate-300">Alerts</h4>
              </div>
              <div className="text-xs text-slate-400">Auto-updated</div>
            </div>

            <div className="grid grid-cols-1 gap-3">
              <div className="flex items-start gap-3 bg-white/5 p-3 rounded-lg">
                <div className="w-9 h-9 bg-amber-500/20 rounded-md flex items-center justify-center text-amber-300">⚠️</div>
                <div>
                  <div className="text-sm font-semibold">{lowStock.length}</div>
                  <div className="text-xs text-slate-400">Low stock (≤3)</div>
                </div>
              </div>

              <div className="flex items-start gap-3 bg-white/5 p-3 rounded-lg">
                <div className="w-9 h-9 bg-rose-500/20 rounded-md flex items-center justify-center text-rose-300">⏳</div>
                <div>
                  <div className="text-sm font-semibold">{expiringSoon.length}</div>
                  <div className="text-xs text-slate-400">Expiring within 24h</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right column: search + table */}
        <div className="lg:col-span-8 rounded-2xl bg-slate-800/60 p-5 border border-slate-700 shadow-md flex flex-col">
          <div className="flex items-center justify-between mb-4 gap-4">
            <div className="flex items-center gap-3 w-full">
              <div className="relative flex-1">
                <div className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
                  <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-4.35-4.35M10.5 18a7.5 7.5 0 100-15 7.5 7.5 0 000 15z" /></svg>
                </div>
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search by name or code..."
                  className="w-full bg-transparent border border-slate-700 rounded-full py-2 pl-10 pr-4 text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-sky-400"
                />
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => { setSearch(""); fetchItems(); }}
                  className="px-3 py-2 rounded-full bg-slate-700/40 text-sm text-slate-200"
                >
                  Reset
                </button>
              </div>
            </div>

            <div className="text-sm text-slate-400">
              {loading ? "Updating..." : `${filtered.length} shown`}
            </div>
          </div>

          {/* Table area */}
          <div className="overflow-x-auto rounded-lg bg-slate-900/50 p-1">
            {loading ? (
              <div className="p-6 space-y-3">
                <div className="h-4 bg-slate-700/40 rounded w-1/3 animate-pulse" />
                <div className="h-3 bg-slate-700/30 rounded w-full animate-pulse" />
                <div className="h-3 bg-slate-700/30 rounded w-full animate-pulse" />
              </div>
            ) : filtered.length === 0 ? (
              <div className="p-10 text-center text-slate-400">
                <div className="text-lg font-medium mb-2">No items found</div>
                <div className="mb-3">Try adding items or scanning a barcode.</div>
                <button onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} className="px-4 py-2 bg-sky-600 rounded-full text-white">Add item</button>
              </div>
            ) : (
              <table className="w-full min-w-[720px] text-sm">
                <thead className="text-xs text-slate-400 uppercase">
                  <tr>
                    <th className="text-left py-3 px-4">Code</th>
                    <th className="text-left py-3 px-4">Name</th>
                    <th className="text-left py-3 px-4">Qty</th>
                    <th className="text-left py-3 px-4">Expiry</th>
                    <th className="text-left py-3 px-4">Freq</th>
                    <th className="text-right py-3 px-4">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((item) => {
                    const isLow = item.quantity <= 3;
                    const isExpiring =
                      item.expiry_date &&
                      new Date(item.expiry_date) - new Date() <= 1000 * 60 * 60 * 24;
                    return (
                      <tr key={item.id} className={`border-t border-slate-700 ${isExpiring ? "bg-rose-900/10" : isLow ? "bg-amber-900/5" : ""}`}>
                        <td className="py-3 px-4 text-slate-200">{item.code || "—"}</td>
                        <td className="py-3 px-4 text-slate-100 font-medium">{item.name}</td>
                        <td className="py-3 px-4">
                          <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs ${isLow ? "bg-amber-700/20 text-amber-300" : "bg-slate-700/30 text-slate-200"}`}>
                            {item.quantity}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-slate-300">{item.expiry_date || "—"}</td>
                        <td className="py-3 px-4 text-slate-300">{item.frequency || "—"}</td>
                        <td className="py-3 px-4 text-right">
                          <button onClick={() => handleDelete(item.id)} className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-rose-600 hover:bg-rose-500 text-white text-xs shadow-sm">
                            Delete
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>

      {/* Toast */}
      <div className="fixed right-6 bottom-6 z-50">
        {toast && (
          <div className={`px-4 py-2 rounded-lg shadow-lg ${toast.type === "success" ? "bg-emerald-600 text-white" : "bg-rose-600 text-white"}`}>
            <div className="text-sm">{toast.message}</div>
          </div>
        )}
      </div>
    </div>
  );
}
