package com.krushisetu.fulfillment;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;
import java.util.UUID;
public interface MockPaymentRepository extends JpaRepository<MockPaymentRecord, UUID> {
    Optional<MockPaymentRecord> findByCoordinator_IdAndIdempotencyKey(UUID coordinatorId, UUID key);
    Optional<MockPaymentRecord> findByOrder_Id(UUID orderId);
    boolean existsByOrder_Id(UUID orderId);
}
