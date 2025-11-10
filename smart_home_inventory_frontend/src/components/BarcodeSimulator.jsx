import React, { useState } from "react";
import BarcodeScannerComponent from "react-qr-barcode-scanner";

export default function BarcodeSimulator({ onScan }) {
  const [scanMode, setScanMode] = useState("restock");
  const [status, setStatus] = useState("Ready");
  const [scannedCode, setScannedCode] = useState("");
  const [product, setProduct] = useState(null);
  const BACKEND_URL = "http://localhost:9090/api";

  // When a barcode is detected
  const handleScan = async (err, result) => {
    if (result) {
      const code = result.text.trim();
      setScannedCode(code);
      setStatus(`Scanned ${code}`);
      await handleBarcode(code);
    } else if (err) {
      console.error("Camera error:", err);
      setStatus("Camera error");
    }
  };

  // Send barcode data to backend
  const handleBarcode = async (barcode) => {
    try {
      setStatus("Sending...");
      const res = await fetch(`${BACKEND_URL}/barcode/scan`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        // ✅ Ensure barcode is always a string
        body: JSON.stringify({
          barcode: String(barcode).trim(),
          action: scanMode,
          expiry: product?.expiry || null,
        }),
      });

      const data = await res.json().catch(() => ({}));

      if (res.ok && data.success) {
        // ✅ Safely handle product name and brand
        const finalName =
          (data.product && data.product.trim()) ||
          (product?.name && product.name.trim()) ||
          "Unnamed Product";
        const finalBrand = (data.brand && data.brand.trim()) || "—";

        setStatus(data.message || "OK");

        setProduct({
          name: finalName,
          code: String(barcode).trim(),
          brand: finalBrand,
          image: data.image || product?.image || "",
          expiry: data.expiry || product?.expiry || "",
        });

        if (onScan) onScan(data);
      } else {
        setStatus(data.error || "Backend error");
      }
    } catch (error) {
      console.error("Backend error:", error);
      setStatus("No backend");
    }
  };

  // Handle uploaded barcode image
  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setStatus("Decoding...");
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch(`${BACKEND_URL}/barcode/decode`, {
        method: "POST",
        body: formData,
      });

      if (!res.ok) throw new Error("Decode failed");
      const json = await res.json();
      const code = json?.code;

      if (code) {
        setStatus(`Detected ${code}`);
        await handleBarcode(code);
      } else {
        setStatus("No barcode in image");
      }
    } catch (error) {
      console.error("Image decode error:", error);
      setStatus("Decode error");
    }
  };

  // compact UI
  return (
    <div className="rounded-lg border border-slate-700 p-3 bg-slate-900 text-slate-100">
      <div className="flex items-center justify-between mb-2">
        <div>
          <div className="text-sm font-semibold">Barcode</div>
          <div className="text-xs text-slate-400">
            Scan to restock or consume
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <button
            onClick={() => setScanMode("restock")}
            className={`px-2 py-1 rounded-md ${
              scanMode === "restock"
                ? "bg-emerald-600 text-white"
                : "bg-slate-700 text-slate-200"
            }`}
            aria-pressed={scanMode === "restock"}
          >
            + Restock
          </button>
          <button
            onClick={() => setScanMode("consume")}
            className={`px-2 py-1 rounded-md ${
              scanMode === "consume"
                ? "bg-rose-600 text-white"
                : "bg-slate-700 text-slate-200"
            }`}
            aria-pressed={scanMode === "consume"}
          >
            − Consume
          </button>
        </div>
      </div>

      <div className="flex gap-3">
        <div className="flex-1">
          <div
            className="rounded-md overflow-hidden border border-slate-700 bg-black/60 flex items-center justify-center"
            style={{ minHeight: 180 }}
          >
            <BarcodeScannerComponent
              width={320}
              height={180}
              onUpdate={handleScan}
            />
          </div>

          <div className="mt-2 flex items-center justify-between text-xs text-slate-400">
            <div>
              <span className="font-mono text-slate-200">
                {scannedCode || "—"}
              </span>
            </div>
            <div>{status}</div>
          </div>

          <div className="mt-2 flex gap-2">
            <label className="text-xs bg-slate-700/40 px-2 py-1 rounded cursor-pointer">
              Upload
              <input
                type="file"
                accept="image/*"
                onChange={handleFileUpload}
                className="hidden"
              />
            </label>

            {scanMode === "restock" && (
              <input
                type="date"
                value={product?.expiry || ""}
                onChange={(e) =>
                  setProduct((p) => ({ ...(p || {}), expiry: e.target.value }))
                }
                className="text-xs bg-slate-700/40 px-2 py-1 rounded ml-2"
                aria-label="Expiry date"
              />
            )}
          </div>
        </div>

        <aside className="w-40 bg-slate-800/40 p-2 rounded-md border border-slate-700 text-xs">
          <div className="font-medium text-slate-100">Preview</div>

          {product ? (
            <div className="mt-2 space-y-1">
              <div className="h-16 bg-slate-700 rounded overflow-hidden flex items-center justify-center">
                {product.image ? (
                  <img
                    src={product.image}
                    alt={product.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="text-xs">
                    {product.name && product.name !== "Unknown"
                      ? product.name
                      : "Unnamed Product"}
                  </div>
                )}
              </div>
              <div className="font-semibold text-slate-100 truncate">
                {product.name && product.name !== "Unknown"
                  ? product.name
                  : "Unnamed Product"}
              </div>
              <div className="text-xs text-slate-400 font-mono">
                {product.code}
              </div>
              <div className="text-xs text-amber-300">
                {product.expiry || "—"}
              </div>
            </div>
          ) : (
            <div className="mt-3 text-slate-400">No product</div>
          )}

          <div className="mt-3 flex gap-2">
            <button
              onClick={() => product && handleBarcode(product.code)}
              disabled={!product}
              className="flex-1 text-xs px-2 py-1 rounded bg-emerald-600 text-white disabled:opacity-50"
            >
              Apply
            </button>
            <button
              onClick={() => {
                setProduct(null);
                setScannedCode("");
                setStatus("Ready");
              }}
              className="flex-1 text-xs px-2 py-1 rounded bg-slate-700 text-slate-200"
            >
              Clear
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
