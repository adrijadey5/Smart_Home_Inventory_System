// Predefined items with optional codes (for barcode simulation)
export const PREDEFINED_ITEMS = [
  { name: "Milk", code: "101", frequency: "daily" },
  { name: "Eggs", code: "102", frequency: "daily" },
  { name: "Sugar", code: "103", frequency: "monthly" },
  { name: "Toothpaste", code: "104", frequency: "monthly" },
  { name: "Rice", code: "105", frequency: "monthly" },
  { name: "Cooking Oil", code: "106", frequency: "monthly" },
  { name: "Bread", code: "107", frequency: "weekly" },
  { name: "Butter", code: "108", frequency: "weekly" },
  { name: "Mad Angles", code: "8901725013790", frequency: "weekly" },
]

// Default quantities for quick-add buttons
export const QUICK_QUANTITIES = [1, 5, 10];

// Helper function to get item by barcode code
export function getItemByCode(code) {
  return PREDEFINED_ITEMS.find((item) => String(item.code) === String(code));
}

// Optional: helper to get names array for dropdown
export function getPredefinedNames() {
  return PREDEFINED_ITEMS.map((item) => item.name);
}
