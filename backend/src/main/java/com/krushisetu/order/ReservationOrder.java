package com.krushisetu.order;

import com.krushisetu.identity.Account;
import com.krushisetu.supply.CommunityOffer;
import com.krushisetu.supply.HarvestLot;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.util.UUID;

@Entity @Table(name = "reservation_orders", uniqueConstraints = @UniqueConstraint(name = "reservation_consumer_key", columnNames = {"consumer_id", "idempotency_key"}))
public class ReservationOrder {
    public enum Status { RESERVED, CANCELLED }
    public enum FulfillmentStatus { NOT_STARTED, READY_FOR_PICKUP, PICKED_UP }
    @Id private UUID id;
    @ManyToOne(fetch = FetchType.LAZY, optional = false) @JoinColumn(name = "consumer_id", nullable = false) private Account consumer;
    @ManyToOne(fetch = FetchType.LAZY, optional = false) @JoinColumn(name = "offer_id", nullable = false) private CommunityOffer offer;
    @Column(name = "idempotency_key", nullable = false) private UUID idempotencyKey;
    @Enumerated(EnumType.STRING) @Column(nullable = false, length = 16) private Status status;
    @Enumerated(EnumType.STRING) @Column(name = "fulfillment_status", nullable = false, length = 24) private FulfillmentStatus fulfillmentStatus;
    @Column(name = "product_name", nullable = false, length = 100) private String productName;
    @Column(name = "farmer_name", nullable = false, length = 100) private String farmerName;
    @Column(nullable = false, length = 100) private String community;
    @Column(name = "pickup_location", nullable = false, length = 200) private String pickupLocation;
    @Enumerated(EnumType.STRING) @Column(nullable = false, length = 10) private HarvestLot.Unit unit;
    @Column(nullable = false, precision = 12, scale = 3) private BigDecimal quantity;
    @Column(name = "price_per_unit", nullable = false, precision = 11, scale = 2) private BigDecimal pricePerUnit;
    @Column(nullable = false, precision = 20, scale = 2) private BigDecimal subtotal;
    @Column(nullable = false, precision = 20, scale = 2) private BigDecimal fees;
    @Column(nullable = false, precision = 20, scale = 2) private BigDecimal discount;
    @Column(nullable = false, precision = 20, scale = 2) private BigDecimal total;
    @Column(name = "order_deadline", nullable = false) private Instant orderDeadline;
    @Column(name = "pickup_start", nullable = false) private Instant pickupStart;
    @Column(name = "pickup_end", nullable = false) private Instant pickupEnd;
    @Column(name = "created_at", nullable = false) private Instant createdAt;
    @Column(name = "cancelled_at") private Instant cancelledAt;
    protected ReservationOrder() { }
    public ReservationOrder(Account consumer, CommunityOffer offer, UUID key, BigDecimal quantity) {
        this.id = UUID.randomUUID(); this.consumer = consumer; this.offer = offer; this.idempotencyKey = key; this.status = Status.RESERVED; this.fulfillmentStatus = FulfillmentStatus.NOT_STARTED;
        HarvestLot lot = offer.getLot(); this.productName = lot.getProduct().getName(); this.farmerName = lot.getFarmer().getDisplayName();
        this.community = offer.getCommunity(); this.pickupLocation = offer.getPickupLocation(); this.unit = lot.getUnit();
        this.quantity = quantity; this.pricePerUnit = lot.getPricePerUnit().setScale(2);
        this.subtotal = pricePerUnit.multiply(quantity).setScale(2, RoundingMode.HALF_UP);
        this.fees = BigDecimal.ZERO.setScale(2); this.discount = BigDecimal.ZERO.setScale(2); this.total = subtotal;
        this.orderDeadline = offer.getOrderDeadline(); this.pickupStart = offer.getPickupStart(); this.pickupEnd = offer.getPickupEnd(); this.createdAt = Instant.now();
    }
    public UUID getId() { return id; }
    public UUID getOfferId() { return offer.getId(); }
    public Status getStatus() { return status; }
    public FulfillmentStatus getFulfillmentStatus() { return fulfillmentStatus; }
    public Account getConsumer() { return consumer; }
    public CommunityOffer getOffer() { return offer; }
    public String getProductName() { return productName; }
    public String getFarmerName() { return farmerName; }
    public String getCommunity() { return community; }
    public String getPickupLocation() { return pickupLocation; }
    public HarvestLot.Unit getUnit() { return unit; }
    public BigDecimal getQuantity() { return quantity; }
    public BigDecimal getPricePerUnit() { return pricePerUnit; }
    public BigDecimal getSubtotal() { return subtotal; }
    public BigDecimal getFees() { return fees; }
    public BigDecimal getDiscount() { return discount; }
    public BigDecimal getTotal() { return total; }
    public Instant getOrderDeadline() { return orderDeadline; }
    public Instant getPickupStart() { return pickupStart; }
    public Instant getPickupEnd() { return pickupEnd; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getCancelledAt() { return cancelledAt; }
    public void cancel(Instant now) { status = Status.CANCELLED; cancelledAt = now; }
    public void advanceFulfillment(FulfillmentStatus next) { fulfillmentStatus = next; }
}
