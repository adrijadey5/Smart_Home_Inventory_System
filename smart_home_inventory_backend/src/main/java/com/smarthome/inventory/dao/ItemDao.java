package com.smarthome.inventory.dao;

import com.smarthome.inventory.model.Item;
import com.smarthome.inventory.util.DBUtil;
import org.json.JSONObject;

import java.net.*;
import java.io.*;
import java.sql.*;
import java.util.ArrayList;
import java.util.List;

public class ItemDao {

    // ✅ Fetch product info from OpenFoodFacts API by barcode
    public static Item fetchProductByBarcode(String barcode) {
        try {
            String apiUrl = "https://world.openfoodfacts.org/api/v0/product/" + barcode + ".json";
            HttpURLConnection connection = (HttpURLConnection) new URL(apiUrl).openConnection();
            connection.setRequestMethod("GET");
            connection.setConnectTimeout(5000);
            connection.setReadTimeout(5000);

            BufferedReader reader = new BufferedReader(new InputStreamReader(connection.getInputStream()));
            StringBuilder response = new StringBuilder();
            String line;
            while ((line = reader.readLine()) != null) response.append(line);
            reader.close();

            JSONObject json = new JSONObject(response.toString());
            if (json.optInt("status") != 1) {
                System.err.println("⚠️ No product found for barcode: " + barcode);
                return null;
            }

            JSONObject product = json.getJSONObject("product");
            String name = safeGet(product, "product_name", 
                          safeGet(product, "product_name_en", 
                          safeGet(product, "generic_name", "Unknown Product")));
            String brand = safeGet(product, "brands", "");
            if (!brand.isEmpty() && !name.toLowerCase().contains(brand.toLowerCase())) {
                name = brand + " " + name;
            }

            String expiry = safeGet(product, "expiration_date", "2026-01-01");

            Item item = new Item();
            item.setCode(barcode);
            item.setName(name);
            item.setExpiry_date(expiry);
            return item;

        } catch (Exception e) {
            System.err.println("⚠️ API lookup failed for barcode " + barcode + ": " + e.getMessage());
            return null;
        }
    }

    private static String safeGet(JSONObject obj, String key, String fallback) {
        try {
            if (!obj.has(key) || obj.isNull(key)) return fallback;
            Object val = obj.get(key);
            if (val instanceof org.json.JSONArray arr && arr.length() > 0) return arr.getString(0);
            String s = val.toString().trim();
            return s.isEmpty() ? fallback : s;
        } catch (Exception e) {
            return fallback;
        }
    }

    // ✅ Get all items
    public static List<Item> getAllItems() {
        List<Item> items = new ArrayList<>();
        String query = "SELECT * FROM items ORDER BY name ASC";

        try (Connection conn = DBUtil.getConnection();
             PreparedStatement ps = conn.prepareStatement(query);
             ResultSet rs = ps.executeQuery()) {
            while (rs.next()) items.add(mapItem(rs));
        } catch (SQLException e) {
            System.err.println("❌ Error fetching items: " + e.getMessage());
        }

        return items;
    }

    // ✅ Add or update item
    public static boolean addItem(Item item) {
        String checkQuery = "SELECT id FROM items WHERE code = ?";
        String updateQuery = "UPDATE items SET quantity = quantity + ? WHERE id = ?";
        String insertQuery = "INSERT INTO items (name, quantity, expiry_date, code, frequency) VALUES (?, ?, ?, ?, ?)";

        try (Connection conn = DBUtil.getConnection()) {
            PreparedStatement checkStmt = conn.prepareStatement(checkQuery);
            checkStmt.setString(1, item.getCode());
            ResultSet rs = checkStmt.executeQuery();

            if (rs.next()) {
                int id = rs.getInt("id");
                PreparedStatement updateStmt = conn.prepareStatement(updateQuery);
                updateStmt.setInt(1, item.getQuantity());
                updateStmt.setInt(2, id);
                updateStmt.executeUpdate();
                System.out.println("📦 Updated existing item (ID: " + id + ")");
                return true;
            } else {
                PreparedStatement insertStmt = conn.prepareStatement(insertQuery);
                insertStmt.setString(1, item.getName());
                insertStmt.setInt(2, item.getQuantity());
                insertStmt.setString(3, item.getExpiry_date());
                insertStmt.setString(4, item.getCode());
                insertStmt.setString(5, item.getFrequency() == null ? "unknown" : item.getFrequency());
                insertStmt.executeUpdate();
                System.out.println("🆕 Inserted new item.");
                return true;
            }
        } catch (SQLException e) {
            System.err.println("❌ DB error in addItem: " + e.getMessage());
            return false;
        }
    }

    // ✅ Consume item (reduce quantity)
    public static boolean consumeItem(String barcode) {
        String findQuery = "SELECT id, quantity FROM items WHERE code = ?";
        String updateQuery = "UPDATE items SET quantity = quantity - 1 WHERE id = ?";
        String deleteQuery = "DELETE FROM items WHERE id = ?";

        try (Connection conn = DBUtil.getConnection()) {
            PreparedStatement findStmt = conn.prepareStatement(findQuery);
            findStmt.setString(1, barcode);
            ResultSet rs = findStmt.executeQuery();

            if (!rs.next()) {
                System.out.println("⚠️ Item not found for barcode: " + barcode);
                return false;
            }

            int id = rs.getInt("id");
            int qty = rs.getInt("quantity");

            if (qty <= 1) {
                PreparedStatement deleteStmt = conn.prepareStatement(deleteQuery);
                deleteStmt.setInt(1, id);
                deleteStmt.executeUpdate();
                System.out.println("🗑️ Removed item (ID " + id + ")");
            } else {
                PreparedStatement updateStmt = conn.prepareStatement(updateQuery);
                updateStmt.setInt(1, id);
                updateStmt.executeUpdate();
                System.out.println("📉 Decreased quantity (ID " + id + ")");
            }

            return true;

        } catch (SQLException e) {
            System.err.println("❌ Error in consumeItem: " + e.getMessage());
            return false;
        }
    }

    // ✅ Delete item
    public static boolean deleteItem(int id) {
        try (Connection conn = DBUtil.getConnection();
             PreparedStatement ps = conn.prepareStatement("DELETE FROM items WHERE id = ?")) {
            ps.setInt(1, id);
            ps.executeUpdate();
            return true;
        } catch (SQLException e) {
            System.err.println("❌ Error deleting item: " + e.getMessage());
            return false;
        }
    }

    // ✅ Low stock
    public static List<Item> getLowStock(int threshold) {
        List<Item> items = new ArrayList<>();
        String q = "SELECT * FROM items WHERE quantity <= ? ORDER BY quantity ASC";
        try (Connection conn = DBUtil.getConnection();
             PreparedStatement ps = conn.prepareStatement(q)) {
            ps.setInt(1, threshold);
            ResultSet rs = ps.executeQuery();
            while (rs.next()) items.add(mapItem(rs));
        } catch (SQLException e) {
            System.err.println("❌ Error fetching low-stock items: " + e.getMessage());
        }
        return items;
    }

    // ✅ Expiring soon
    public static List<Item> getExpiring(int days) {
        List<Item> items = new ArrayList<>();
        String q = """
            SELECT * FROM items
            WHERE expiry_date IS NOT NULL
              AND expiry_date <= DATE_ADD(CURDATE(), INTERVAL ? DAY)
            ORDER BY expiry_date ASC
        """;
        try (Connection conn = DBUtil.getConnection();
             PreparedStatement ps = conn.prepareStatement(q)) {
            ps.setInt(1, days);
            ResultSet rs = ps.executeQuery();
            while (rs.next()) items.add(mapItem(rs));
        } catch (SQLException e) {
            System.err.println("❌ Error fetching expiring items: " + e.getMessage());
        }
        return items;
    }

    private static Item mapItem(ResultSet rs) throws SQLException {
        return new Item(
                rs.getInt("id"),
                rs.getString("name"),
                rs.getInt("quantity"),
                rs.getString("expiry_date"),
                rs.getString("code"),
                rs.getString("frequency")
        );
    }
}
