const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://localhost:9090/api";

/* ------------------------------------------
   ✅ GET all items
------------------------------------------- */
export async function listItems() {
  try {
    const res = await fetch(`${API_BASE}/items`);
    if (!res.ok) throw new Error("Failed to fetch items");
    return await res.json();
  } catch (err) {
    console.error("listItems error:", err);
    return [];
  }
}

/* ------------------------------------------
   ✅ ADD or UPDATE item (manual or scanned)
------------------------------------------- */
export async function addItem(item) {
  try {
    // 🧩 Ensure expiry_date and barcode fields are always sent
    const payload = {
      name: item.name || "",
      quantity: item.quantity || 1,
      expiry_date: item.expiry_date || "", // support expiry
      code: item.code || "",
      frequency: item.frequency || "once",
    };

    const res = await fetch(`${API_BASE}/items`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const text = await res.text();
      throw new Error(`Failed to add item: ${text}`);
    }

    return await res.json();
  } catch (err) {
    console.error("addItem error:", err);
    return null;
  }
}
export async function decodeBarcodeImage(file) {
  const formData = new FormData();
  formData.append("file", file);

  const res = await fetch(`${API_BASE}/barcode/decode`, {
    method: "POST",
    body: formData,
  });

  if (!res.ok) throw new Error("Failed to decode barcode image");
  return await res.json();
}


/* ------------------------------------------
   ✅ DELETE item
------------------------------------------- */
export async function deleteItem(id) {
  try {
    const res = await fetch(`${API_BASE}/items/${id}`, { method: "DELETE" });
    if (!res.ok) throw new Error("Failed to delete item");
    return true;
  } catch (err) {
    console.error("deleteItem error:", err);
    return false;
  }
}

/* ------------------------------------------
   ✅ BARCODE scan (NEW)
   Sends { barcode, action } → backend
   Returns product info (name, expiry, etc.)
------------------------------------------- */
export async function scanBarcode(barcode, action = "restock") {
  try {
    const res = await fetch(`${API_BASE}/barcode/scan`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ barcode, action }),
    });

    const data = await res.json();

    if (!res.ok) throw new Error(data.error || "Failed to scan barcode");
    return data;
  } catch (err) {
    console.error("scanBarcode error:", err);
    return { success: false, error: err.message };
  }
}

/* ------------------------------------------
   ✅ SUMMARY data (optional dashboard info)
------------------------------------------- */
export async function getSummary() {
  try {
    const res = await fetch(`${API_BASE}/summary`);
    if (!res.ok) throw new Error("Failed to get summary");
    return await res.json();
  } catch (err) {
    console.error("getSummary error:", err);
    return { lowStock: [], expiring: [] };
  }
}
