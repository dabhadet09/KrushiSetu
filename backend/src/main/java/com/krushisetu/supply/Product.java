package com.krushisetu.supply;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.util.UUID;

@Entity @Table(name = "products")
public class Product {
    @Id private UUID id;
    @Column(nullable = false, unique = true, length = 100) private String name;
    protected Product() { }
    public Product(UUID id, String name) { this.id = id; this.name = name; }
    public UUID getId() { return id; }
    public String getName() { return name; }
}
