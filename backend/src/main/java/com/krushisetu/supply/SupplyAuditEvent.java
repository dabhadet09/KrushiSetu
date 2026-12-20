package com.krushisetu.supply;
import com.krushisetu.identity.Account;
import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity @Table(name = "supply_audit_events")
public class SupplyAuditEvent {
    @Id private UUID id;
    @ManyToOne(fetch = FetchType.LAZY, optional = false) @JoinColumn(name = "actor_id", nullable = false) private Account actor;
    @Column(nullable = false, length = 30) private String action;
    @Column(name = "subject_id", nullable = false) private UUID subjectId;
    @Column(name = "occurred_at", nullable = false) private Instant occurredAt;
    protected SupplyAuditEvent() { }
    public SupplyAuditEvent(Account actor, String action, UUID subjectId) {
        this.id = UUID.randomUUID(); this.actor = actor; this.action = action; this.subjectId = subjectId; this.occurredAt = Instant.now();
    }
}
