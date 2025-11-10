package com.smarthome.inventory.controller;

import com.google.gson.Gson;
import com.google.gson.GsonBuilder;
import com.smarthome.inventory.dao.ItemDao;
import com.smarthome.inventory.model.Item;

import static spark.Spark.*;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

public class InventoryController {

    private static final Gson gson = new GsonBuilder().serializeNulls().setPrettyPrinting().create();

    public static void setupRoutes() {
        System.out.println("✅ Setting up routes...");

        path("/api", () -> {

            // ✅ GET all items
            get("/items", (req, res) -> {
                res.type("application/json");
                try {
                    List<Item> items = ItemDao.getAllItems();
                    return gson.toJson(items);
                } catch (Exception e) {
                    e.printStackTrace();
                    res.status(500);
                    return gson.toJson(Map.of("error", "Internal Server Error"));
                }
            });

            // ✅ POST new item
            post("/items", (req, res) -> {
                res.type("application/json");
                try {
                    Item item = gson.fromJson(req.body(), Item.class);
                    boolean success = ItemDao.addItem(item);

                    if (!success) {
                        res.status(500);
                        return gson.toJson(Map.of("error", "Failed to add item"));
                    }

                    res.status(201);
                    return gson.toJson(Map.of(
                            "success", true,
                            "message", "Item added or updated successfully"
                    ));
                } catch (Exception e) {
                    e.printStackTrace();
                    res.status(400);
                    return gson.toJson(Map.of("error", "Invalid item data"));
                }
            });

            // ✅ DELETE item by ID
            delete("/items/:id", (req, res) -> {
                res.type("application/json");
                try {
                    int id = Integer.parseInt(req.params("id"));
                    boolean success = ItemDao.deleteItem(id);

                    if (!success) {
                        res.status(404);
                        return gson.toJson(Map.of("success", false, "message", "Item not found"));
                    }

                    return gson.toJson(Map.of("success", true, "message", "Item deleted"));
                } catch (Exception e) {
                    e.printStackTrace();
                    res.status(500);
                    return gson.toJson(Map.of("error", "Failed to delete item"));
                }
            });

            // ✅ Summary route
            get("/summary", (req, res) -> {
                res.type("application/json");
                try {
                    Map<String, Object> summary = new HashMap<>();
                    summary.put("lowStock", ItemDao.getLowStock(3));
                    summary.put("expiring", ItemDao.getExpiring(7));
                    summary.put("expiringTomorrow", ItemDao.getExpiring(1));
                    return gson.toJson(summary);
                } catch (Exception e) {
                    e.printStackTrace();
                    res.status(500);
                    return gson.toJson(Map.of("error", "Failed to get summary"));
                }
            });

            // ✅ BARCODE SCANNER
            post("/barcode/scan", (req, res) -> {
                res.type("application/json");

                try {
                    Map<String, Object> reqBody = gson.fromJson(req.body(), Map.class);
                    if (reqBody == null || !reqBody.containsKey("barcode")) {
                        res.status(400);
                        return gson.toJson(Map.of("error", "Missing barcode"));
                    }

                    String barcode = (String) reqBody.get("barcode");
                    String action = (String) reqBody.getOrDefault("action", "restock");

                    if (barcode == null || barcode.trim().isEmpty()) {
                        res.status(400);
                        return gson.toJson(Map.of("error", "Invalid barcode"));
                    }

                    // ✅ Try fetching product details using DAO
                    Item fetchedItem = ItemDao.fetchProductByBarcode(barcode);
                    if (fetchedItem == null) {
                        fetchedItem = new Item();
                        fetchedItem.setCode(barcode);
                        fetchedItem.setName("Unknown Product");
                        fetchedItem.setExpiry_date("2026-01-01");
                    }

                    boolean success;
                    if (action.equalsIgnoreCase("consume")) {
                        success = ItemDao.consumeItem(barcode);
                    } else {
                        fetchedItem.setQuantity(1);
                        success = ItemDao.addItem(fetchedItem);
                    }

                    if (!success) {
                        res.status(500);
                        return gson.toJson(Map.of("error", "Database update failed"));
                    }

                    String msg = action.equalsIgnoreCase("consume")
                            ? fetchedItem.getName() + " consumed successfully!"
                            : fetchedItem.getName() + " restocked successfully!";

                    res.status(200);
                    return gson.toJson(Map.of(
                            "success", true,
                            "message", msg,
                            "product", fetchedItem.getName(),
                            "expiry", fetchedItem.getExpiry_date(),
                            "barcode", barcode,
                            "action", action
                    ));

                } catch (Exception e) {
                    e.printStackTrace();
                    res.status(500);
                    return gson.toJson(Map.of("error", e.getMessage()));
                }
            });
        });
    }
}
