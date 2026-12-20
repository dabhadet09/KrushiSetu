package com.krushisetu.supply;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import jakarta.persistence.LockModeType;
import java.util.Optional;
import java.util.UUID;

public interface HarvestLotRepository extends JpaRepository<HarvestLot, UUID> {
    @EntityGraph(attributePaths = "product")
    Page<HarvestLot> findByFarmerIdOrderByCreatedAtDesc(UUID farmerId, Pageable pageable);
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select l from HarvestLot l join fetch l.product join fetch l.farmer where l.id = :id")
    Optional<HarvestLot> lockById(UUID id);
    @EntityGraph(attributePaths = {"product", "farmer"})
    Page<HarvestLot> findByReviewedByIdOrderByCreatedAtDesc(UUID reviewerId, Pageable pageable);
}
