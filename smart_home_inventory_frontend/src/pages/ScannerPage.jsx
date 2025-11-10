import React, { useEffect, useState } from "react";
import BarcodeSimulator from "../components/BarcodeSimulator";

const BACKEND_SCAN_URL = "http://localhost:9090/api";;

export default function ScannerPage() {
  const [lastScan, setLastScan] = useState(null); // stores backend response or scanned info
  const [toast, setToast] = useState(null);

  // called by BarcodeSimulator when backend returns data
  const handleScan = (data) => {
    // data shape depends on backend; keep generic
    setLastScan(data || { product: null });
    if (data?.success) setToast({ type: "success", message: data.message || "Scan processed" });
    else setToast({ type: "error", message: data?.error || "Scan failed" });
  };

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  // manual action: send code + action to backend (for quick adjust)
  const sendAction = async (code, action) => {
    if (!code) {
      setToast({ type: "error", message: "No barcode available." });
      return;
    }
    try {
      const res = await fetch(BACKEND_SCAN_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, action }),
      });
      const body = await res.json().catch(() => ({}));
      if (res.ok) {
        setLastScan(body);
        setToast({ type: "success", message: body.message || `${action} successful` });
      } else {
        setToast({ type: "error", message: body.error || `Action failed (${res.status})` });
      }
    } catch (err) {
      console.error("sendAction error", err);
      setToast({ type: "error", message: "Network error" });
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-900 to-slate-800 text-gray-100 py-10 px-4">
      <div className="max-w-6xl mx-auto">
        <header className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-2xl md:text-3xl font-semibold">Barcode Scanner</h1>
            <p className="text-sm text-slate-400 mt-1">Dedicated scanner page — large view, quick actions.</p>
          </div>
        </header>

        <main className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Large scanner area */}
          <section className="lg:col-span-2 rounded-2xl bg-gradient-to-br from-slate-800/60 to-slate-900/30 p-6 border border-slate-700 shadow-lg">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-lg font-medium">Live Scanner</h2>
                <p className="text-sm text-slate-400">Camera feed with live decode. Backend endpoint: <span className="font-mono text-xs text-slate-300">/api/barcode/scan</span></p>
              </div>
            </div>

            <div className="rounded-xl overflow-hidden bg-slate-900/60 p-4">
              {/* BarcodeSimulator contains camera + upload + backend logic; keep it intact */}
              <BarcodeSimulator onScan={handleScan} />
            </div>

            <div className="mt-4 text-sm text-slate-300">
              Tip: Allow camera access and hold the barcode steady for reliable scans.
            </div>
          </section>

          {/* Right preview & quick actions */}
          <aside className="rounded-2xl p-5 bg-gradient-to-br from-white/3 to-white/2 border border-white/6 shadow-lg">
            <div className="flex items-start justify-between">
              <h3 className="text-sm font-semibold text-slate-100">Scan Preview</h3>
              <div className="text-xs text-slate-400">{lastScan ? "Recent" : "Idle"}</div>
            </div>

            <div className="mt-4 space-y-3">
              {lastScan && lastScan.product ? (
                <div>
                  <div className="h-28 rounded-md bg-slate-800 flex items-center justify-center overflow-hidden">
                    {lastScan.image ? (
                      <img src={lastScan.image} alt={lastScan.product} className="w-full h-full object-cover" />
                    ) : (
                      <div className="text-slate-300">{lastScan.product}</div>
                    )}
                  </div>

                  <div className="mt-3 text-sm space-y-1">
                    <div className="font-medium text-slate-100 truncate">{lastScan.product}</div>
                    <div className="text-xs text-slate-400">Code: <span className="font-mono text-slate-200">{lastScan.code || lastScan.barcode || "—"}</span></div>
                    {lastScan.expiry && <div className="text-xs text-amber-300">Expiry: {lastScan.expiry}</div>}
                    {lastScan.message && <div className="text-xs text-slate-400 mt-1">{lastScan.message}</div>}
                  </div>
                </div>
              ) : (
                <div className="text-sm text-slate-400">No recent scan. Use the camera or upload an image to scan a barcode.</div>
              )}
            </div>

            <div className="mt-5 flex flex-col gap-3">
              <button
                onClick={() => sendAction(lastScan?.code || lastScan?.barcode, "restock")}
                className="w-full px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-medium"
              >
                ➕ Restock (manual)
              </button>

              <button
                onClick={() => sendAction(lastScan?.code || lastScan?.barcode, "consume")}
                className="w-full px-3 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-medium"
              >
                🍽 Consume (manual)
              </button>

              <button
                onClick={() => { setLastScan(null); setToast({ type: "success", message: "Cleared preview" }); }}
                className="w-full px-3 py-2 rounded-lg bg-slate-700 text-slate-200"
              >
                Clear
              </button>
            </div>

            {toast && (
              <div className={`mt-4 px-3 py-2 rounded-lg text-sm ${toast.type === "success" ? "bg-emerald-600 text-white" : "bg-rose-600 text-white"}`}>
                {toast.message}
              </div>
            )}
          </aside>
        </main>
      </div>
    </div>
  );
}
