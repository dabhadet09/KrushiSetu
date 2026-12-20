package com.krushisetu.supply;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.jpa.repository.Lock;
import jakarta.persistence.LockModeType;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

public interface CommunityOfferRepository extends JpaRepository<CommunityOffer, UUID> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select o from CommunityOffer o where o.id = :id")
    Optional<CommunityOffer> lockById(UUID id);
    @Query("select sum(o.quantity) from CommunityOffer o where o.lot.id = :lotId")
    BigDecimal totalAllocated(UUID lotId);
    @EntityGraph(attributePaths = {"lot", "lot.product", "lot.farmer"})
    Page<CommunityOffer> findByOrderDeadlineAfterOrderByOrderDeadlineAsc(Instant now, Pageable pageable);
    @EntityGraph(attributePaths = {"lot", "lot.product", "lot.farmer"})
    Optional<CommunityOffer> findByIdAndOrderDeadlineAfter(UUID id, Instant now);
}
