import React from "react";

/**
 * Props:
 * - quantity: current quantity of item
 * - threshold: optional low-stock threshold (default = 3)
 */
export default function LowStockBadge({ quantity, threshold = 3 }) {
  if (quantity > threshold) return null;

  return (
    <span className="bg-red-500 text-white text-xs px-2 py-1 rounded-full">
      Low Stock ({quantity})
    </span>
  );
}
