import React from "react";
import { QUICK_QUANTITIES } from '../utils/templates'

export default function QuickAddButtons({ onAdd }) {
  return (
    <div className="flex gap-2 mt-3">
      {QUICK_QUANTITIES.map(quantity => (
        <button
          key={quantity}
          onClick={() => onAdd(quantity)}
          className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600 transition"
        >
          +{quantity} unit{quantity > 1 ? 's' : ''}
        </button>
      ))}
    </div>
  )
}
