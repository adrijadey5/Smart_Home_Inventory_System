package com.smarthome.inventory.model;

public class Item {
    private int id;
    private String name;
    private int quantity;
    private String expiry_date;
    private String code;       
    private String frequency;  

    public Item() {}

    public Item(int id, String name, int quantity, String expiry_date, String code, String frequency) {
        this.id = id;
        this.name = name;
        this.quantity = quantity;
        this.expiry_date = expiry_date;
        this.code = code;
        this.frequency = frequency;
    }

    public Item(String name, int quantity, String expiry_date, String code, String frequency) {
        this.name = name;
        this.quantity = quantity;
        this.expiry_date = expiry_date;
        this.code = code;
        this.frequency = frequency;
    }

    // Getters and setters
    public int getId() { return id; }
    public void setId(int id) { this.id = id; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public int getQuantity() { return quantity; }
    public void setQuantity(int quantity) { this.quantity = quantity; }

    public String getExpiry_date() { return expiry_date; }
    public void setExpiry_date(String expiry_date) { this.expiry_date = expiry_date; }

    public String getCode() { return code; }
    public void setCode(String code) { this.code = code; }

    public String getFrequency() { return frequency; }
    public void setFrequency(String frequency) { this.frequency = frequency; }
}
