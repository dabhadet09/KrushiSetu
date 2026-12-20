package com.krushisetu.order;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Slice;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import java.math.BigDecimal;
import java.util.Optional;
import java.util.UUID;

public interface ReservationRepository extends JpaRepository<ReservationOrder, UUID> {
    Optional<ReservationOrder> findByConsumerIdAndIdempotencyKey(UUID consumerId, UUID key);
    Optional<ReservationOrder> findByIdAndConsumerId(UUID id, UUID consumerId);
    Page<ReservationOrder> findByConsumerIdOrderByCreatedAtDesc(UUID consumerId, Pageable page);
    Page<ReservationOrder> findByOfferCoordinatorIdOrderByCreatedAtDesc(UUID coordinatorId, Pageable page);
    @Query("select r.offer.id from ReservationOrder r where r.id = :orderId and r.offer.coordinator.id = :coordinatorId")
    Optional<UUID> findOfferIdForCoordinator(UUID orderId, UUID coordinatorId);
    Optional<ReservationOrder> findByIdAndOfferCoordinatorId(UUID orderId, UUID coordinatorId);
    @Query("select sum(r.quantity) from ReservationOrder r where r.offer.id = :offerId and r.status = com.krushisetu.order.ReservationOrder.Status.RESERVED")
    BigDecimal reservedQuantity(UUID offerId);
    @Query("select sum(r.quantity) from ReservationOrder r where r.offer.lot.id = :lotId and r.status = com.krushisetu.order.ReservationOrder.Status.RESERVED")
    BigDecimal reservedQuantityForLot(UUID lotId);
    @Query("select r.community, r.productName, r.unit, r.orderDeadline, r.pickupStart, r.pickupEnd, sum(r.quantity), count(r), r.pickupLocation " +
           "from ReservationOrder r where r.offer.coordinator.id = :coordinatorId and r.status = com.krushisetu.order.ReservationOrder.Status.RESERVED and r.fulfillmentStatus <> com.krushisetu.order.ReservationOrder.FulfillmentStatus.PICKED_UP " +
           "group by r.community, r.productName, r.unit, r.orderDeadline, r.pickupStart, r.pickupEnd, r.pickupLocation " +
           "order by r.orderDeadline desc, r.community, r.productName, r.unit, r.pickupStart, r.pickupEnd, r.pickupLocation")
    Slice<Object[]> demand(UUID coordinatorId, Pageable page);
}
