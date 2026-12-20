package com.krushisetu.supply;

import com.krushisetu.identity.Account;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

@Entity @Table(name = "harvest_lots")
public class HarvestLot {
    public enum Unit { KG, PIECE }
    public enum Grade { A, B, C, UNSPECIFIED }
    @Id private UUID id;
    @ManyToOne(fetch = FetchType.LAZY, optional = false) @JoinColumn(name = "farmer_id", nullable = false) private Account farmer;
    @ManyToOne(fetch = FetchType.LAZY, optional = false) @JoinColumn(name = "product_id", nullable = false) private Product product;
    @Column(nullable = false, precision = 12, scale = 3) private BigDecimal quantity;
    @Enumerated(EnumType.STRING) @Column(nullable = false, length = 10) private Unit unit;
    @Column(name = "harvest_date", nullable = false) private LocalDate harvestDate;
    @Enumerated(EnumType.STRING) @Column(nullable = false, length = 16) private Grade grade;
    @Column(name = "price_per_unit", nullable = false, precision = 11, scale = 2) private BigDecimal pricePerUnit;
    @Column(name = "created_at", nullable = false) private Instant createdAt;
    @ManyToOne(fetch = FetchType.LAZY) @JoinColumn(name = "reviewed_by") private Account reviewedBy;
    @Column(name = "reviewed_at") private Instant reviewedAt;
    protected HarvestLot() { }
    public HarvestLot(Account farmer, Product product, BigDecimal quantity, Unit unit, LocalDate harvestDate, Grade grade, BigDecimal pricePerUnit) {
        this.id = UUID.randomUUID(); this.farmer = farmer; this.product = product; this.quantity = quantity; this.unit = unit;
        this.harvestDate = harvestDate; this.grade = grade; this.pricePerUnit = pricePerUnit; this.createdAt = Instant.now();
    }
    public UUID getId() { return id; }
    public Product getProduct() { return product; }
    public BigDecimal getQuantity() { return quantity; }
    public Unit getUnit() { return unit; }
    public LocalDate getHarvestDate() { return harvestDate; }
    public Grade getGrade() { return grade; }
    public BigDecimal getPricePerUnit() { return pricePerUnit; }
    public Instant getCreatedAt() { return createdAt; }
    public Account getFarmer() { return farmer; }
    public Account getReviewedBy() { return reviewedBy; }
    public void markReviewed(Account reviewer) { this.reviewedBy = reviewer; this.reviewedAt = Instant.now(); }
}
