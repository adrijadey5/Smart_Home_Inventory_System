// src/App.jsx
import React from "react";
import { Routes, Route, NavLink, Navigate } from "react-router-dom";
import InventoryPage from "./pages/InventoryPage";
import DashboardPage from "./pages/DashboardPage";

export default function App() {
  return (
    <div className="min-h-screen bg-gray-100 flex flex-col">
      {/* Header / Navigation */}
      <header className="bg-blue-600 text-white p-4 shadow-md">
        <nav className="container mx-auto flex justify-between items-center">
          <h1 className="text-xl font-bold">🏠 Smart Home Inventory</h1>

          <div className="space-x-4">
            <NavLink
              to="/inventory"
              className={({ isActive }) =>
                `hover:underline ${isActive ? "underline font-semibold" : ""}`
              }
            >
              📦 Inventory
            </NavLink>

            <NavLink
              to="/dashboard"
              className={({ isActive }) =>
                `hover:underline ${isActive ? "underline font-semibold" : ""}`
              }
            >
              📊 Dashboard
            </NavLink>
          </div>
        </nav>
      </header>

      {/* Main Content */}
      <main className="flex-grow container mx-auto p-6">
        <Routes>
          {/* Default route → redirect to inventory */}
          <Route path="/" element={<Navigate to="/inventory" replace />} />

          <Route path="/inventory" element={<InventoryPage />} />
          <Route path="/dashboard" element={<DashboardPage />} />

          {/* Fallback route */}
          <Route
            path="*"
            element={
              <div className="text-center text-gray-600 mt-20">
                <h2 className="text-2xl font-semibold">404 – Page Not Found</h2>
                <p className="mt-2">
                  Use the navigation links above to continue.
                </p>
              </div>
            }
          />
        </Routes>
      </main>
    </div>
  );
}
