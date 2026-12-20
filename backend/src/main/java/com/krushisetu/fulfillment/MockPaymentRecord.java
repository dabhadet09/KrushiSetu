package com.krushisetu.fulfillment;

import com.krushisetu.identity.Account;
import com.krushisetu.order.ReservationOrder;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

@Entity @Table(name = "mock_payment_records", uniqueConstraints = @UniqueConstraint(name = "mock_payment_coordinator_key", columnNames = {"coordinator_id", "idempotency_key"}))
public class MockPaymentRecord {
    @Id private UUID id;
    @OneToOne(fetch = FetchType.LAZY, optional = false) @JoinColumn(name = "order_id", nullable = false, unique = true) private ReservationOrder order;
    @ManyToOne(fetch = FetchType.LAZY, optional = false) @JoinColumn(name = "coordinator_id", nullable = false) private Account coordinator;
    @Column(name = "idempotency_key", nullable = false) private UUID idempotencyKey;
    @Column(nullable = false, precision = 20, scale = 2) private BigDecimal amount;
    @Column(name = "recorded_at", nullable = false) private Instant recordedAt;
    protected MockPaymentRecord() { }
    public MockPaymentRecord(ReservationOrder order, Account coordinator, UUID key) {
        id = UUID.randomUUID(); this.order = order; this.coordinator = coordinator; idempotencyKey = key; amount = order.getTotal(); recordedAt = Instant.now();
    }
    public UUID getId() { return id; }
    public UUID getOrderId() { return order.getId(); }
    public BigDecimal getAmount() { return amount; }
    public Instant getRecordedAt() { return recordedAt; }
}
