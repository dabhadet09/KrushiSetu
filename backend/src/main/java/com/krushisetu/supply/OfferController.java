package com.krushisetu.supply;

import com.krushisetu.identity.Account;
import com.krushisetu.identity.AccountRepository;
import com.krushisetu.order.ReservationRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

@RestController @RequestMapping("/api/v1")
public class OfferController {
    private final AccountRepository accounts;
    private final HarvestLotRepository lots;
    private final CommunityOfferRepository offers;
    private final SupplyAuditRepository audit;
    private final ReservationRepository orders;
    public OfferController(AccountRepository accounts, HarvestLotRepository lots, CommunityOfferRepository offers, SupplyAuditRepository audit, ReservationRepository orders) {
        this.accounts = accounts; this.lots = lots; this.offers = offers; this.audit = audit; this.orders = orders;
    }
    record PageView<T>(List<T> content, int page, boolean last, long totalElements) {
        static <T> PageView<T> from(Page<T> page) { return new PageView<>(page.getContent(), page.getNumber(), page.isLast(), page.getTotalElements()); }
    }
    record ReviewedLot(UUID id, String productName, String farmerName, String quantity, HarvestLot.Unit unit, String pricePerUnit) {
        static ReviewedLot from(HarvestLot l) { return new ReviewedLot(l.getId(), l.getProduct().getName(), l.getFarmer().getDisplayName(), l.getQuantity().toPlainString(), l.getUnit(), l.getPricePerUnit().setScale(2).toPlainString()); }
    }
    record OfferInput(@NotNull UUID lotId, @NotNull @DecimalMin(value="0", inclusive=false) @Digits(integer=9, fraction=3) BigDecimal quantity,
                      @NotBlank @Size(max=100) String community, @NotBlank @Size(max=200) String pickupLocation,
                      @NotNull Instant orderDeadline, @NotNull Instant pickupStart, @NotNull Instant pickupEnd) { }
    record OfferView(UUID id, String productName, String farmerName, String quantity, String availableQuantity, HarvestLot.Unit unit, String pricePerUnit,
                     java.time.LocalDate harvestDate, HarvestLot.Grade grade, String community, String pickupLocation,
                     Instant orderDeadline, Instant pickupStart, Instant pickupEnd) {
    }
    private OfferView view(CommunityOffer o) {
        HarvestLot l = o.getLot(); BigDecimal reserved = orders.reservedQuantity(o.getId());
        BigDecimal available = o.getQuantity().subtract(reserved == null ? BigDecimal.ZERO : reserved);
        return new OfferView(o.getId(), l.getProduct().getName(), l.getFarmer().getDisplayName(), o.getQuantity().toPlainString(), available.toPlainString(), l.getUnit(), l.getPricePerUnit().setScale(2).toPlainString(), l.getHarvestDate(), l.getGrade(), o.getCommunity(), o.getPickupLocation(), o.getOrderDeadline(), o.getPickupStart(), o.getPickupEnd());
    }
    @PostMapping("/coordinator/harvest-lots/{id}/review") @Transactional
    ReviewedLot review(@PathVariable UUID id, Authentication auth) {
        Account reviewer = current(auth);
        HarvestLot lot = lots.lockById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Lot not found"));
        if (lot.getReviewedBy() != null && !lot.getReviewedBy().getId().equals(reviewer.getId())) throw new ResponseStatusException(HttpStatus.CONFLICT, "Lot already reviewed by another coordinator");
        if (lot.getReviewedBy() == null) { lot.markReviewed(reviewer); audit.save(new SupplyAuditEvent(reviewer, "LOT_REVIEWED", lot.getId())); }
        return ReviewedLot.from(lot);
    }
    @GetMapping("/coordinator/harvest-lots") @Transactional(readOnly=true)
    PageView<ReviewedLot> reviewed(Authentication auth, @RequestParam(defaultValue="0") int page) {
        validatePage(page); return PageView.from(lots.findByReviewedByIdOrderByCreatedAtDesc(current(auth).getId(), PageRequest.of(page, 25)).map(ReviewedLot::from));
    }
    @PostMapping("/coordinator/offers") @Transactional
    ResponseEntity<OfferView> create(@Valid @RequestBody OfferInput input, Authentication auth) {
        Account coordinator = current(auth);
        HarvestLot lot = lots.lockById(input.lotId()).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Lot not found"));
        if (lot.getReviewedBy() == null || !lot.getReviewedBy().getId().equals(coordinator.getId())) throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Review this lot before publishing");
        if (lot.getUnit() == HarvestLot.Unit.PIECE && input.quantity().stripTrailingZeros().scale() > 0) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Pieces must be whole numbers");
        if (!input.orderDeadline().isAfter(Instant.now()) || !input.pickupStart().isAfter(input.orderDeadline()) || !input.pickupEnd().isAfter(input.pickupStart())) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid deadline or pickup window");
        BigDecimal allocated = offers.totalAllocated(lot.getId());
        if (input.quantity().add(allocated == null ? BigDecimal.ZERO : allocated).compareTo(lot.getQuantity()) > 0) throw new ResponseStatusException(HttpStatus.CONFLICT, "Offer quantity exceeds unallocated lot quantity");
        CommunityOffer offer = offers.saveAndFlush(new CommunityOffer(lot, coordinator, input.quantity(), input.community().trim(), input.pickupLocation().trim(), input.orderDeadline(), input.pickupStart(), input.pickupEnd()));
        audit.save(new SupplyAuditEvent(coordinator, "OFFER_CREATED", offer.getId()));
        return ResponseEntity.status(HttpStatus.CREATED).body(view(offer));
    }
    @GetMapping("/offers") @Transactional(readOnly=true)
    PageView<OfferView> offers(@RequestParam(defaultValue="0") int page) {
        validatePage(page); return PageView.from(offers.findByOrderDeadlineAfterOrderByOrderDeadlineAsc(Instant.now(), PageRequest.of(page, 25)).map(this::view));
    }
    @GetMapping("/offers/{id}") @Transactional(readOnly=true)
    OfferView offer(@PathVariable UUID id) { return offers.findByIdAndOrderDeadlineAfter(id, Instant.now()).map(this::view).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Offer not found")); }
    private Account current(Authentication auth) { return accounts.findByEmail(auth.getName()).orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED)); }
    private static void validatePage(int page) { if (page < 0 || page > 100000) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid page"); }
}
