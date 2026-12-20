package com.krushisetu.fulfillment;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;
import java.util.UUID;
public interface MockSettlementRepository extends JpaRepository<MockSettlementRecord, UUID> {
    Optional<MockSettlementRecord> findByCoordinator_IdAndIdempotencyKey(UUID coordinatorId, UUID key);
    Optional<MockSettlementRecord> findByOrder_Id(UUID orderId);
    boolean existsByOrder_Id(UUID orderId);
    @EntityGraph(attributePaths = {"order", "order.offer", "order.offer.lot"})
    Page<MockSettlementRecord> findByOrder_Offer_Lot_Farmer_IdOrderByRecordedAtDesc(UUID farmerId, Pageable page);
}
