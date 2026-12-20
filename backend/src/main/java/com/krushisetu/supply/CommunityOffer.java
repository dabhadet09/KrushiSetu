package com.krushisetu.supply;

import com.krushisetu.identity.Account;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Entity @Table(name = "community_offers")
public class CommunityOffer {
    @Id private UUID id;
    @ManyToOne(fetch = FetchType.LAZY, optional = false) @JoinColumn(name = "lot_id", nullable = false) private HarvestLot lot;
    @ManyToOne(fetch = FetchType.LAZY, optional = false) @JoinColumn(name = "coordinator_id", nullable = false) private Account coordinator;
    @Column(nullable = false, precision = 12, scale = 3) private BigDecimal quantity;
    @Column(nullable = false, length = 100) private String community;
    @Column(name = "pickup_location", nullable = false, length = 200) private String pickupLocation;
    @Column(name = "order_deadline", nullable = false) private Instant orderDeadline;
    @Column(name = "pickup_start", nullable = false) private Instant pickupStart;
    @Column(name = "pickup_end", nullable = false) private Instant pickupEnd;
    @Column(name = "created_at", nullable = false) private Instant createdAt;
    protected CommunityOffer() { }
    public CommunityOffer(HarvestLot lot, Account coordinator, BigDecimal quantity, String community, String pickupLocation, Instant orderDeadline, Instant pickupStart, Instant pickupEnd) {
        this.id = UUID.randomUUID(); this.lot = lot; this.coordinator = coordinator; this.quantity = quantity;
        this.community = community; this.pickupLocation = pickupLocation; this.orderDeadline = orderDeadline;
        this.pickupStart = pickupStart; this.pickupEnd = pickupEnd; this.createdAt = Instant.now();
    }
    public UUID getId() { return id; }
    public HarvestLot getLot() { return lot; }
    public BigDecimal getQuantity() { return quantity; }
    public String getCommunity() { return community; }
    public String getPickupLocation() { return pickupLocation; }
    public Instant getOrderDeadline() { return orderDeadline; }
    public Instant getPickupStart() { return pickupStart; }
    public Instant getPickupEnd() { return pickupEnd; }
}
