package com.smarthome.inventory;

import com.smarthome.inventory.controller.InventoryController;
import static spark.Spark.*;

public class App {
    public static void main(String[] args) {
        port(9090);

        // Handle CORS pre-flight requests
        options("/*", (request, response) -> {
            String accessControlRequestHeaders = request.headers("Access-Control-Request-Headers");
            if (accessControlRequestHeaders != null) {
                response.header("Access-Control-Allow-Headers", accessControlRequestHeaders);
            }

            String accessControlRequestMethod = request.headers("Access-Control-Request-Method");
            if (accessControlRequestMethod != null) {
                response.header("Access-Control-Allow-Methods", accessControlRequestMethod);
            }

            return "OK";
        });

        // Add CORS headers to all responses
        before((request, response) -> {
            response.header("Access-Control-Allow-Origin", "*"); // Allow all origins
        });

        // Setup routes
        InventoryController.setupRoutes();

        System.out.println("Smart Home Inventory Backend running on http://localhost:9090");
    }
}
