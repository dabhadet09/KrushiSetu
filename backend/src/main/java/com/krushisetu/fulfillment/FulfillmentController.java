package com.krushisetu.fulfillment;

import com.krushisetu.identity.Account;
import com.krushisetu.identity.AccountRepository;
import com.krushisetu.order.ReservationOrder;
import com.krushisetu.order.ReservationRepository;
import com.krushisetu.supply.CommunityOfferRepository;
import com.krushisetu.supply.SupplyAuditEvent;
import com.krushisetu.supply.SupplyAuditRepository;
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
public class FulfillmentController {
    private final AccountRepository accounts;
    private final ReservationRepository orders;
    private final CommunityOfferRepository offers;
    private final MockPaymentRepository payments;
    private final MockSettlementRepository settlements;
    private final SupplyAuditRepository audit;
    public FulfillmentController(AccountRepository accounts, ReservationRepository orders, CommunityOfferRepository offers, MockPaymentRepository payments, MockSettlementRepository settlements, SupplyAuditRepository audit) {
        this.accounts = accounts; this.orders = orders; this.offers = offers; this.payments = payments; this.settlements = settlements; this.audit = audit;
    }
    record PageView<T>(List<T> content, int page, boolean last, long totalElements) {
        static <T> PageView<T> from(Page<T> page) { return new PageView<>(page.getContent(), page.getNumber(), page.isLast(), page.getTotalElements()); }
    }
    record OrderView(UUID id, String consumerName, String productName, String community, String pickupLocation, String quantity, String unit, String total,
                     ReservationOrder.Status status, ReservationOrder.FulfillmentStatus fulfillmentStatus, Instant orderDeadline, Instant pickupStart, Instant pickupEnd,
                     String paymentStatus, String settlementStatus, String settlementAmount) { }
    record Transition(@NotNull ReservationOrder.FulfillmentStatus status) { }
    record SettlementInput(@NotNull @DecimalMin(value="0", inclusive=false) @Digits(integer=18, fraction=2) BigDecimal payoutAmount) { }
    record MockRecord(UUID id, UUID orderId, String amount, String status, Instant recordedAt) { }
    record FarmerSettlement(UUID id, UUID orderId, String productName, String community, String amount, String status, Instant recordedAt) { }

    @GetMapping("/coordinator/orders") @Transactional(readOnly=true)
    PageView<OrderView> list(Authentication auth, @RequestParam(defaultValue="0") int page) {
        checkPage(page); return PageView.from(orders.findByOfferCoordinatorIdOrderByCreatedAtDesc(account(auth).getId(), PageRequest.of(page, 25)).map(this::view));
    }
    @GetMapping("/farmer/settlements") @Transactional(readOnly=true)
    PageView<FarmerSettlement> farmerSettlements(Authentication auth, @RequestParam(defaultValue="0") int page) {
        checkPage(page); return PageView.from(settlements.findByOrder_Offer_Lot_Farmer_IdOrderByRecordedAtDesc(account(auth).getId(), PageRequest.of(page, 25)).map(s -> new FarmerSettlement(s.getId(), s.getOrderId(), s.getOrder().getProductName(), s.getOrder().getCommunity(), money(s.getPayoutAmount()), "MOCK_RECORDED", s.getRecordedAt())));
    }
    @PostMapping("/coordinator/orders/{id}/fulfillment") @Transactional
    OrderView transition(@PathVariable UUID id, @Valid @RequestBody Transition input, Authentication auth) {
        Account actor = lockedAccount(auth); ReservationOrder order = lockedOwned(id, actor);
        if (order.getStatus() != ReservationOrder.Status.RESERVED) throw conflict("Cancelled orders cannot be fulfilled");
        var current = order.getFulfillmentStatus(); var next = input.status();
        if (current == next && next != ReservationOrder.FulfillmentStatus.NOT_STARTED) return view(order);
        Instant now = Instant.now();
        if (current == ReservationOrder.FulfillmentStatus.NOT_STARTED && next == ReservationOrder.FulfillmentStatus.READY_FOR_PICKUP) {
            if (order.getOrderDeadline().isAfter(now)) throw conflict("Wait until the ordering deadline has passed");
        } else if (current == ReservationOrder.FulfillmentStatus.READY_FOR_PICKUP && next == ReservationOrder.FulfillmentStatus.PICKED_UP) {
            if (order.getPickupStart().isAfter(now)) throw conflict("Pickup has not started");
        } else throw conflict("Invalid fulfillment transition");
        order.advanceFulfillment(next);
        audit.save(new SupplyAuditEvent(actor, next == ReservationOrder.FulfillmentStatus.PICKED_UP ? "PICKUP_RECORDED" : "FULFILLMENT_READY", id));
        return view(order);
    }
    @PostMapping("/coordinator/orders/{id}/mock-payment") @Transactional
    ResponseEntity<MockRecord> payment(@PathVariable UUID id, @RequestHeader("Idempotency-Key") String keyText, Authentication auth) {
        UUID key = key(keyText); Account actor = lockedAccount(auth); UUID offerId = ownedOffer(id, actor);
        var previous = payments.findByCoordinator_IdAndIdempotencyKey(actor.getId(), key);
        if (previous.isPresent()) {
            if (!previous.get().getOrderId().equals(id)) throw conflict("Idempotency key was used for another payment");
            return ResponseEntity.ok(paymentView(previous.get()));
        }
        ReservationOrder order = lockOrder(id, actor, offerId);
        if (payments.existsByOrder_Id(id)) throw conflict("A mock payment is already recorded");
        if (order.getStatus() != ReservationOrder.Status.RESERVED || order.getFulfillmentStatus() == ReservationOrder.FulfillmentStatus.NOT_STARTED) throw conflict("Order must be ready for pickup");
        MockPaymentRecord payment = payments.saveAndFlush(new MockPaymentRecord(order, actor, key));
        audit.save(new SupplyAuditEvent(actor, "MOCK_PAYMENT_RECORDED", id));
        return ResponseEntity.status(HttpStatus.CREATED).body(paymentView(payment));
    }
    @PostMapping("/coordinator/orders/{id}/mock-settlement") @Transactional
    ResponseEntity<MockRecord> settlement(@PathVariable UUID id, @RequestHeader("Idempotency-Key") String keyText, @Valid @RequestBody SettlementInput input, Authentication auth) {
        UUID key = key(keyText); Account actor = lockedAccount(auth); UUID offerId = ownedOffer(id, actor);
        var previous = settlements.findByCoordinator_IdAndIdempotencyKey(actor.getId(), key);
        if (previous.isPresent()) {
            if (!previous.get().getOrderId().equals(id) || previous.get().getPayoutAmount().compareTo(input.payoutAmount()) != 0) throw conflict("Idempotency key was used for another settlement");
            return ResponseEntity.ok(settlementView(previous.get()));
        }
        ReservationOrder order = lockOrder(id, actor, offerId);
        if (settlements.existsByOrder_Id(id)) throw conflict("A mock settlement is already recorded");
        if (order.getStatus() != ReservationOrder.Status.RESERVED || order.getFulfillmentStatus() != ReservationOrder.FulfillmentStatus.PICKED_UP || !payments.existsByOrder_Id(id)) throw conflict("Pickup and mock payment must be recorded first");
        if (input.payoutAmount().compareTo(order.getSubtotal()) > 0) throw conflict("Mock settlement cannot exceed the order subtotal");
        MockSettlementRecord settlement = settlements.saveAndFlush(new MockSettlementRecord(order, actor, key, input.payoutAmount()));
        audit.save(new SupplyAuditEvent(actor, "MOCK_SETTLEMENT_RECORDED", id));
        return ResponseEntity.status(HttpStatus.CREATED).body(settlementView(settlement));
    }
    private OrderView view(ReservationOrder r) {
        var settlement = settlements.findByOrder_Id(r.getId());
        return new OrderView(r.getId(), r.getConsumer().getDisplayName(), r.getProductName(), r.getCommunity(), r.getPickupLocation(), r.getQuantity().toPlainString(), r.getUnit().name(), money(r.getTotal()), r.getStatus(), r.getFulfillmentStatus(), r.getOrderDeadline(), r.getPickupStart(), r.getPickupEnd(), payments.existsByOrder_Id(r.getId()) ? "MOCK_RECORDED" : "NOT_RECORDED", settlement.isPresent() ? "MOCK_RECORDED" : "NOT_RECORDED", settlement.map(s -> money(s.getPayoutAmount())).orElse(null));
    }
    private MockRecord paymentView(MockPaymentRecord r) { return new MockRecord(r.getId(), r.getOrderId(), money(r.getAmount()), "MOCK_RECORDED", r.getRecordedAt()); }
    private MockRecord settlementView(MockSettlementRecord r) { return new MockRecord(r.getId(), r.getOrderId(), money(r.getPayoutAmount()), "MOCK_RECORDED", r.getRecordedAt()); }
    private static String money(BigDecimal value) { return value.setScale(2).toPlainString(); }
    private Account account(Authentication auth) { return accounts.findByEmail(auth.getName()).orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED)); }
    private Account lockedAccount(Authentication auth) { return accounts.lockByEmail(auth.getName()).orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED)); }
    private UUID ownedOffer(UUID id, Account actor) { return orders.findOfferIdForCoordinator(id, actor.getId()).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Order not found")); }
    private ReservationOrder lockedOwned(UUID id, Account actor) { return lockOrder(id, actor, ownedOffer(id, actor)); }
    private ReservationOrder lockOrder(UUID id, Account actor, UUID offerId) {
        offers.lockById(offerId).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Offer not found"));
        return orders.findByIdAndOfferCoordinatorId(id, actor.getId()).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Order not found"));
    }
    private static UUID key(String text) {
        try { UUID key = UUID.fromString(text); if (!key.toString().equalsIgnoreCase(text)) throw new IllegalArgumentException(); return key; }
        catch (IllegalArgumentException ex) { throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Idempotency-Key must be a UUID"); }
    }
    private static ResponseStatusException conflict(String reason) { return new ResponseStatusException(HttpStatus.CONFLICT, reason); }
    private static void checkPage(int page) { if (page < 0 || page > 100000) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid page"); }
}
