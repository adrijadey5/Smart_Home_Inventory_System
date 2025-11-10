import React, { useEffect, useState } from "react";
import ItemForm from "../components/ItemForm";
import InventoryTable from "../components/InventoryTable";
import BarcodeSimulator from "../components/BarcodeSimulator";
import { PREDEFINED_ITEMS } from "../utils/templates.js";
import { listItems, addItem, deleteItem } from "../services/api";

export default function InventoryPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expiringSoon, setExpiringSoon] = useState([]);
  const [lowStockItems, setLowStockItems] = useState([]);

  // New UI state
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState("none");
  const [currentPage, setCurrentPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
  const [errorMsg, setErrorMsg] = useState("");
  const [toast, setToast] = useState(null);

  // ✅ Fetch all items
  const fetchItems = async () => {
    setLoading(true);
    setErrorMsg("");
    try {
      const data = await listItems();
      const validItems = Array.isArray(data) ? data : [];
      setItems(validItems);
      checkExpiringSoon(validItems);
      checkLowStock(validItems);
    } catch (error) {
      console.error("❌ Failed to fetch items:", error);
      setErrorMsg("Failed to load items. Check backend connection.");
      setToast({ type: "error", message: "Failed to load items." });
    } finally {
      setLoading(false);
    }
  };

  // ✅ Check for items expiring in 1 day
  const checkExpiringSoon = (itemsList) => {
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);

    const expiring = itemsList.filter((item) => {
      if (!item.expiry_date) return false;
      const expiry = new Date(item.expiry_date);
      return (
        expiry.getFullYear() === tomorrow.getFullYear() &&
        expiry.getMonth() === tomorrow.getMonth() &&
        expiry.getDate() === tomorrow.getDate()
      );
    });

    setExpiringSoon(expiring);
  };

  // ✅ Check for low-stock items (threshold ≤ 3)
  const checkLowStock = (itemsList) => {
    const low = itemsList.filter((item) => item.quantity <= 3);
    setLowStockItems(low);
  };

  useEffect(() => {
    fetchItems();
  }, []);

  // auto-clear toast
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  // Reset page when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, perPage, sortBy]);

  // ✅ Add new item
  const handleAddItem = async (newItem) => {
    try {
      const addedItem = await addItem(newItem);
      if (addedItem) {
        await fetchItems();
        setToast({ type: "success", message: "Item added." });
      } else {
        setToast({ type: "error", message: "Failed to add item." });
      }
    } catch (error) {
      console.error("❌ Failed to add item:", error);
      setToast({ type: "error", message: "Failed to add item." });
    }
  };

  // ✅ Delete item (optimistic UI)
  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this item?")) return;
    // optimistic update
    const previous = items;
    const updated = items.filter((item) => item.id !== id);
    setItems(updated);
    checkExpiringSoon(updated);
    checkLowStock(updated);

    try {
      const success = await deleteItem(id);
      if (success) {
        setToast({ type: "success", message: "Item deleted." });
      } else {
        throw new Error("Delete failed");
      }
    } catch (error) {
      console.error("❌ Failed to delete item:", error);
      setItems(previous);
      checkExpiringSoon(previous);
      checkLowStock(previous);
      setToast({ type: "error", message: "Failed to delete item." });
    }
  };

  // ✅ Quick Add Quantity
  const handleQuickAdd = async (item, quantity) => {
    try {
      const added = await addItem({
        name: item.name,
        quantity,
        expiry_date: item.expiry_date || "",
      });
      if (added) {
        await fetchItems();
        setToast({ type: "success", message: `Added ${quantity} to ${item.name}.` });
      } else {
        setToast({ type: "error", message: "Quick add failed." });
      }
    } catch (error) {
      console.error("❌ Failed to quick-add item:", error);
      setToast({ type: "error", message: "Quick add failed." });
    }
  };

  // ✅ Recurring Items
  const handleRecurring = async (item) => {
    try {
      const added = await addItem({
        name: item.name,
        quantity: item.quantity,
        expiry_date: item.expiry_date || "",
        frequency: item.frequency || "",
        code: item.code || "",
      });
      if (added) {
        await fetchItems();
        setToast({ type: "success", message: "Recurring item scheduled." });
      } else {
        setToast({ type: "error", message: "Failed to schedule recurring item." });
      }
    } catch (error) {
      console.error("❌ Failed to schedule recurring item:", error);
      setToast({ type: "error", message: "Failed to schedule recurring item." });
    }
  };

  // ✅ Barcode Simulation (updated to include expiry)
  const handleBarcode = async (code) => {
    const found = PREDEFINED_ITEMS.find((i) => i.code === code);

    if (!found) {
      console.error("❌ Unknown barcode scanned:", code);
      setToast({ type: "error", message: "Unknown barcode." });
      return;
    }

    try {
      // include expiry date if barcode provides it
      const payload = {
        name: found.name,
        quantity: 1,
        expiry_date: found.expiry_date || "", // ✅ new
        code: found.code,
        frequency: found.frequency || "once",
      };

      const added = await addItem(payload);

      if (added) {
        await fetchItems();

        // ✅ Improved toast message with expiry info
        setToast({
          type: "success",
          message: found.expiry_date
            ? `📦 Scanned: ${found.name} (expires ${found.expiry_date})`
            : `📦 Scanned: ${found.name}`,
        });
      } else {
        setToast({ type: "error", message: "Failed to add scanned item." });
      }
    } catch (error) {
      console.error("❌ Failed to add item from barcode:", error);
      setToast({ type: "error", message: "Failed to add scanned item." });
    }
  };

  // Derived: filtering, sorting, pagination
  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filtered = items.filter((it) => {
    if (!normalizedQuery) return true;
    return (
      (it.name || "").toLowerCase().includes(normalizedQuery) ||
      (it.code || "").toLowerCase().includes(normalizedQuery)
    );
  });

  const sorted = [...filtered].sort((a, b) => {
    if (sortBy === "name_asc") return (a.name || "").localeCompare(b.name || "");
    if (sortBy === "qty_asc") return (a.quantity || 0) - (b.quantity || 0);
    if (sortBy === "qty_desc") return (b.quantity || 0) - (a.quantity || 0);
    if (sortBy === "expiry_asc") {
      const da = a.expiry_date ? new Date(a.expiry_date) : null;
      const db = b.expiry_date ? new Date(b.expiry_date) : null;
      if (!da && !db) return 0;
      if (!da) return 1;
      if (!db) return -1;
      return da - db;
    }
    return 0;
  });

  const totalPages = Math.max(1, Math.ceil(sorted.length / perPage));
  const page = Math.min(currentPage, totalPages);
  const paginatedItems = sorted.slice((page - 1) * perPage, page * perPage);

  // small helper for toast class
  const toastClass = (type) =>
    type === "success"
      ? "bg-emerald-600 text-emerald-100 ring-emerald-400/30"
      : "bg-rose-600 text-rose-100 ring-rose-400/30";

  // ✅ Render UI - refined & professional
  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-900 via-slate-900 to-gray-800 text-gray-100 py-12">
      <div className="max-w-7xl mx-auto px-6">
        {/* Hero */}
        <header className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-slate-800/60 to-sky-900/40 border border-slate-700/60 p-8 mb-8 shadow-xl">
          <div className="flex items-center justify-between gap-6">
            <div className="flex items-center gap-4">
              <div className="flex items-center justify-center w-16 h-16 rounded-xl bg-gradient-to-tr from-indigo-500 to-sky-400 shadow-lg">
                <svg xmlns="http://www.w3.org/2000/svg" className="w-8 h-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V7M7 7V5a2 2 0 012-2h6a2 2 0 012 2v2" />
                </svg>
              </div>
              <div>
                <h1 className="text-2xl md:text-3xl font-semibold tracking-tight text-white">
                  Smart Home Inventory
                </h1>
                <p className="text-sm text-slate-300 mt-1">
                  Track items, expiry, and stock — powerful, simple, and beautiful.
                </p>
              </div>
            </div>

            <div className="hidden md:flex items-center gap-4">
              <div className="text-right">
                <div className="text-xs text-slate-300">Items tracked</div>
                <div className="text-lg font-semibold text-white">{items.length}</div>
              </div>

              <button
                onClick={() => window.scrollTo({ top: 9999, behavior: "smooth" })}
                className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-sky-500 to-indigo-500 hover:from-sky-600 hover:to-indigo-600 rounded-lg text-white shadow-md text-sm"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor"><path d="M2 5a2 2 0 012-2h3v2H4v10h12V5h-3V3h3a2 2 0 012 2v10a2 2 0 01-2 2H4a2 2 0 01-2-2V5z" /></svg>
                Add Item
              </button>
            </div>
          </div>

          {/* decorative overlay */}
          <div className="pointer-events-none absolute right-6 top-6 opacity-10">
            <svg width="160" height="120" viewBox="0 0 160 120" fill="none">
              <rect x="0" y="0" width="160" height="120" rx="16" fill="url(#g)" />
              <defs>
                <linearGradient id="g" x1="0" x2="1"><stop offset="0" stopColor="#7dd3fc" /><stop offset="1" stopColor="#a78bfa" /></linearGradient>
              </defs>
            </svg>
          </div>
        </header>

        {/* Controls + Stats */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 mb-6">
          <div className="lg:col-span-2 bg-slate-800/60 p-4 rounded-2xl border border-slate-700 shadow-sm">
            <div className="relative">
              <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none text-slate-400">
                <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-4.35-4.35M10.5 18a7.5 7.5 0 100-15 7.5 7.5 0 000 15z" /></svg>
              </div>
              <input
                aria-label="Search items"
                placeholder="Search by name or code..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-transparent border border-slate-700/50 rounded-lg pl-12 pr-4 py-3 text-slate-200 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-400"
              />
            </div>

            <div className="mt-3 flex flex-wrap gap-2 items-center">
              <select
                aria-label="Sort items"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="bg-slate-900/40 border border-slate-700 rounded-lg px-3 py-2 text-slate-200"
              >
                <option value="none">Sort: Default</option>
                <option value="name_asc">Name ↑</option>
                <option value="expiry_asc">Expiry ↑</option>
                <option value="qty_asc">Qty ↑</option>
                <option value="qty_desc">Qty ↓</option>
              </select>

              <select
                aria-label="Items per page"
                value={perPage}
                onChange={(e) => setPerPage(Number(e.target.value))}
                className="bg-slate-900/40 border border-slate-700 rounded-lg px-3 py-2 text-slate-200"
              >
                <option value={5}>5 / page</option>
                <option value={10}>10 / page</option>
                <option value={25}>25 / page</option>
              </select>

              <div className="ml-auto flex gap-2">
                <button
                  onClick={() => { setSearchQuery(""); setSortBy("none"); }}
                  className="px-3 py-2 bg-slate-700/40 hover:bg-slate-700 rounded-lg text-sm text-slate-200"
                >
                  Reset
                </button>
                <button
                  onClick={() => fetchItems()}
                  className="px-3 py-2 bg-sky-600 hover:bg-sky-500 rounded-lg text-sm text-white"
                >
                  Refresh
                </button>
              </div>
            </div>
          </div>

          {/* stat cards */}
          <div className="bg-gradient-to-tr from-indigo-600 to-sky-500 p-4 rounded-2xl text-white shadow-lg border border-indigo-700 flex flex-col justify-between">
            <div className="flex items-center gap-3">
              <div className="bg-white/20 p-2 rounded-lg">
                <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V7" /></svg>
              </div>
              <div>
                <div className="text-xs opacity-90">Total Items</div>
                <div className="text-lg font-semibold">{items.length}</div>
              </div>
            </div>
            <div className="mt-3 text-sm opacity-90">Synced with backend</div>
          </div>

          <div className="bg-white/5 p-4 rounded-2xl border border-slate-700 flex flex-col justify-between">
            <div className="flex items-center gap-3">
              <div className="bg-yellow-500/20 p-2 rounded-lg text-yellow-300">
                ⚠️
              </div>
              <div>
                <div className="text-xs text-slate-300">Expiring Tomorrow</div>
                <div className="text-lg font-semibold text-amber-300">{expiringSoon.length}</div>
              </div>
            </div>
            <div className="mt-3 text-sm text-slate-400">{expiringSoon.length > 0 ? expiringSoon.map(i => i.name).slice(0,3).join(", ") : "All good"}</div>
          </div>
        </div>

        {/* Main grid: form + table */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left: Add form */}
          <div className="lg:col-span-1 bg-slate-800/60 p-6 rounded-2xl border border-slate-700 shadow-sm">
            <h3 className="text-lg font-semibold text-white mb-3">Add new item</h3>
            <div className="text-sm text-slate-300 mb-4">Quickly add an item to your inventory.</div>
            <ItemForm onItemAdded={handleAddItem} />
            <div className="mt-4">
              <BarcodeSimulator onScan={handleBarcode} />
            </div>
          </div>

          {/* Right: Table */}
          <div className="lg:col-span-2 bg-gradient-to-b from-slate-800/40 to-slate-800/10 p-6 rounded-2xl border border-slate-700 shadow-lg">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-white">Inventory Overview</h3>
              <div className="text-sm text-slate-300">Showing {sorted.length} items</div>
            </div>

            {errorMsg && (
              <div className="mb-4 text-rose-200 bg-rose-900/20 p-3 rounded">{errorMsg}</div>
            )}

            {loading ? (
              <div className="space-y-3 py-8">
                {/* subtle loading skeleton */}
                <div className="h-4 rounded bg-slate-700/50 w-3/5 animate-pulse" />
                <div className="h-4 rounded bg-slate-700/40 w-full animate-pulse" />
                <div className="h-4 rounded bg-slate-700/40 w-full animate-pulse" />
              </div>
            ) : sorted.length === 0 ? (
              <div className="p-12 text-center text-slate-400">
                <div className="text-2xl mb-2">No items found</div>
                <div className="mb-4">Add items using the form — or scan a barcode.</div>
                <button onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} className="px-4 py-2 bg-sky-600 rounded-lg text-white">Add first item</button>
              </div>
            ) : (
              <>
                <InventoryTable
                  items={paginatedItems}
                  onDelete={handleDelete}
                  onQuickAdd={handleQuickAdd}
                  onAddRecurring={handleRecurring}
                />

                {/* Pagination */}
                <div className="mt-4 flex items-center justify-between text-slate-300">
                  <div className="text-sm">
                    Showing {Math.min((page - 1) * perPage + 1, sorted.length)} - {Math.min(page * perPage, sorted.length)} of {sorted.length}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      disabled={page <= 1}
                      onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                      className="px-3 py-1 rounded bg-slate-700/40 border border-slate-700 disabled:opacity-40"
                    >
                      Prev
                    </button>
                    <div className="text-sm">Page {page} / {totalPages}</div>
                    <button
                      disabled={page >= totalPages}
                      onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                      className="px-3 py-1 rounded bg-slate-700/40 border border-slate-700 disabled:opacity-40"
                    >
                      Next
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Toast */}
      <div className="fixed right-6 top-6 z-50 flex flex-col gap-3">
        {toast && (
          <div
            role="status"
            aria-live="polite"
            className={`transform transition-all duration-300 ease-out translate-y-0 ${toastClass(toast.type)} ring-1 ring-opacity-30 px-4 py-2 rounded-lg shadow-lg`}
          >
            <div className="flex items-center gap-3">
              <div className="text-sm font-medium">{toast.type === "success" ? "Success" : "Error"}</div>
              <div className="text-sm opacity-90">{toast.message}</div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
