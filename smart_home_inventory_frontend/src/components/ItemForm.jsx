import React, { useEffect, useState } from "react";
import { PREDEFINED_ITEMS } from "../utils/templates";

const ItemForm = ({ onItemAdded }) => {
  const [selectedTemplate, setSelectedTemplate] = useState(""); // new
  const [name, setName] = useState("");
  const [code, setCode] = useState(""); // new code field
  const [quantity, setQuantity] = useState(1);
  const [expiryDate, setExpiryDate] = useState("");
  const [frequency, setFrequency] = useState("once");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // apply template when selected
  useEffect(() => {
    if (!selectedTemplate) return;
    const found = PREDEFINED_ITEMS.find(
      (p) => p.code === selectedTemplate || p.name === selectedTemplate
    );
    if (found) {
      setName(found.name || "");
      setCode(found.code || "");
      setQuantity(found.quantity ?? 1);
      setExpiryDate(found.expiry_date || "");
      setFrequency(found.frequency || "once");
    }
  }, [selectedTemplate]);

  const reset = () => {
    setSelectedTemplate("");
    setName("");
    setCode("");
    setQuantity(1);
    setExpiryDate("");
    setFrequency("once");
    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!name.trim()) {
      setError("Name is required.");
      return;
    }

    if (!Number.isFinite(Number(quantity)) || Number(quantity) <= 0) {
      setError("Quantity must be a positive number.");
      return;
    }

    const payload = {
      name: name.trim(),
      code: code.trim() || undefined,
      quantity: Number(quantity),
      expiry_date: expiryDate || "",
      frequency: frequency || "once",
    };

    try {
      setLoading(true);
      await onItemAdded?.(payload);
      reset();
    } catch (err) {
      console.error("Failed to add item:", err);
      setError("Failed to add item.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-gray-800 text-gray-100 p-6 rounded-2xl shadow-xl space-y-5 border border-gray-700 transition-all duration-200"
    >
      <h2 className="text-2xl font-semibold text-center text-blue-400 mb-2">
        ➕ Add New Item
      </h2>

      {/* Template dropdown */}
      <div>
        <label className="block mb-1 text-gray-300 font-medium">Template</label>
        <select
          value={selectedTemplate}
          onChange={(e) => setSelectedTemplate(e.target.value)}
          className="w-full rounded-lg px-3 py-2 bg-slate-900/50 border border-slate-700 text-slate-100"
        >
          <option value="">-- Custom / select template --</option>
          {PREDEFINED_ITEMS.map((p) => (
            <option key={p.code || p.name} value={p.code || p.name}>
              {p.name} {p.code ? `· ${p.code}` : ""}
            </option>
          ))}
        </select>
      </div>

      {/* Item Name */}
      <div>
        <label className="block mb-1 text-gray-300 font-medium">Name</label>
        <input
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            if (selectedTemplate) setSelectedTemplate(""); // clear template when user edits
          }}
          placeholder="e.g. Milk"
          className="w-full rounded-lg px-3 py-2 bg-slate-900/50 border border-slate-700 text-slate-100"
        />
      </div>

      {/* Code (barcode / SKU) */}
      <div>
        <label className="block mb-1 text-gray-300 font-medium">
          Code (barcode / SKU)
        </label>
        <input
          value={code}
          onChange={(e) => {
            setCode(e.target.value);
            if (selectedTemplate) setSelectedTemplate("");
          }}
          placeholder="e.g. 0123456789012"
          className="w-full rounded-lg px-3 py-2 bg-slate-900/50 border border-slate-700 text-slate-100 font-mono"
        />
      </div>

      {/* Quantity & Expiry Date */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block mb-1 text-gray-300 font-medium">Quantity</label>
          <input
            type="number"
            min="1"
            value={quantity}
            onChange={(e) => setQuantity(Number(e.target.value))}
            className="w-full rounded-lg px-3 py-2 bg-slate-900/50 border border-slate-700 text-slate-100"
          />
        </div>

        <div>
          <label className="block mb-1 text-gray-300 font-medium">
            Expiry date
          </label>
          <input
            type="date"
            value={expiryDate}
            onChange={(e) => {
              setExpiryDate(e.target.value);
              if (selectedTemplate) setSelectedTemplate("");
            }}
            className="w-full rounded-lg px-3 py-2 bg-slate-900/50 border border-slate-700 text-slate-100"
          />
        </div>
      </div>

      {/* Frequency Dropdown */}
      <div>
        <label className="block mb-1 text-gray-300 font-medium">Frequency</label>
        <select
          value={frequency}
          onChange={(e) => setFrequency(e.target.value)}
          className="w-full rounded-lg px-3 py-2 bg-slate-900/50 border border-slate-700 text-slate-100"
        >
          <option value="once">Once</option>
          <option value="daily">Daily</option>
          <option value="weekly">Weekly</option>
          <option value="monthly">Monthly</option>
        </select>
      </div>

      {/* Error Message */}
      {error && <div className="text-rose-400 text-sm">{error}</div>}

      {/* Submit and Reset Buttons */}
      <div className="flex gap-2">
        <button
          type="submit"
          disabled={loading}
          className="px-4 py-2 bg-sky-600 hover:bg-sky-500 text-white rounded-lg shadow-sm"
        >
          {loading ? "Adding…" : "Add Item"}
        </button>
        <button
          type="button"
          onClick={reset}
          className="px-4 py-2 bg-slate-700 text-slate-200 rounded-lg"
        >
          Reset
        </button>
      </div>
    </form>
  );
};

export default ItemForm;
