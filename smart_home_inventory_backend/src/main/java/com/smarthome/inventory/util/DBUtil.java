package com.smarthome.inventory.util;

import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;

public class DBUtil {

    public static Connection getConnection() {
        // --- Step 1: Read DB credentials from environment or system properties ---
        String user = getEnvOrProp("DB_USER", "root");
        String password = getEnvOrProp("DB_PASSWORD", "");
        String url = "jdbc:mysql://localhost:3306/inventorydb?useSSL=false&allowPublicKeyRetrieval=true";

        // --- Step 2: Debug info ---
        System.out.println("DEBUG → DB_USER = " + user);
        System.out.println("DEBUG → DB_PASSWORD = " + (password.isEmpty() ? "[EMPTY]" : "[HIDDEN]"));
        System.out.println("DEBUG → DB_URL = " + url);

        // --- Step 3: Connect to MySQL ---
        try {
            Class.forName("com.mysql.cj.jdbc.Driver");
            Connection conn = DriverManager.getConnection(url, user, password);
            conn.setAutoCommit(true);
            System.out.println("✅ Connected to MySQL successfully!");
            return conn;
        } catch (ClassNotFoundException e) {
            System.err.println("❌ JDBC Driver not found! Please add mysql-connector-j to pom.xml.");
            e.printStackTrace();
        } catch (SQLException e) {
            System.err.println("❌ Database connection failed!");
            System.err.println("   Error: " + e.getMessage());
            if (e.getMessage().contains("Access denied")) {
                System.err.println("👉 Check your DB_USER or DB_PASSWORD. Ensure 'root'@'localhost' has access.");
            }
        }
        return null;
    }

    // --- Helper to safely fetch environment or system property ---
    private static String getEnvOrProp(String key, String defaultValue) {
        String val = System.getenv(key);
        if (val == null || val.isEmpty()) {
            val = System.getProperty(key);
        }
        return (val == null || val.isEmpty()) ? defaultValue : val;
    }

    public static void main(String[] args) {
        getConnection();
    }
}
