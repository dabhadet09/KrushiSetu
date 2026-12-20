package com.krushisetu.order;

import com.krushisetu.fulfillment.MockPaymentRepository;
import com.krushisetu.identity.Account;
import com.krushisetu.identity.AccountRepository;
import com.krushisetu.supply.CommunityOffer;
import com.krushisetu.supply.CommunityOfferRepository;
import com.krushisetu.supply.HarvestLot;
import com.krushisetu.supply.SupplyAuditEvent;
import com.krushisetu.supply.SupplyAuditRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Slice;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

@RestController @RequestMapping("/api/v1")
public class OrderController {
    private final ReservationRepository orders;
    private final AccountRepository accounts;
    private final CommunityOfferRepository offers;
    private final SupplyAuditRepository audit;
    private final MockPaymentRepository payments;
    public OrderController(ReservationRepository orders, AccountRepository accounts, CommunityOfferRepository offers, SupplyAuditRepository audit, MockPaymentRepository payments) {
        this.orders = orders; this.accounts = accounts; this.offers = offers; this.audit = audit; this.payments = payments;
    }
    record Input(@NotNull UUID offerId, @NotNull @DecimalMin(value="0", inclusive=false) @Digits(integer=9, fraction=3) BigDecimal quantity) { }
    record PageView<T>(List<T> content, int page, boolean last, long totalElements) {
        static <T> PageView<T> from(Page<T> page) { return new PageView<>(page.getContent(), page.getNumber(), page.isLast(), page.getTotalElements()); }
    }
    record SliceView<T>(List<T> content, int page, boolean last) { }
    record OrderView(UUID id, UUID offerId, ReservationOrder.Status status, String productName, String farmerName, String community,
                     String pickupLocation, HarvestLot.Unit unit, String quantity, String pricePerUnit, String subtotal, String fees,
                     String discount, String total, Instant orderDeadline, Instant pickupStart, Instant pickupEnd, Instant createdAt, Instant cancelledAt, ReservationOrder.FulfillmentStatus fulfillmentStatus, String paymentStatus) {
        static OrderView from(ReservationOrder r, boolean paid) {
            return new OrderView(r.getId(), r.getOfferId(), r.getStatus(), r.getProductName(), r.getFarmerName(), r.getCommunity(), r.getPickupLocation(), r.getUnit(), r.getQuantity().toPlainString(), r.getPricePerUnit().setScale(2).toPlainString(), r.getSubtotal().setScale(2).toPlainString(), r.getFees().setScale(2).toPlainString(), r.getDiscount().setScale(2).toPlainString(), r.getTotal().setScale(2).toPlainString(), r.getOrderDeadline(), r.getPickupStart(), r.getPickupEnd(), r.getCreatedAt(), r.getCancelledAt(), r.getFulfillmentStatus(), paid ? "MOCK_RECORDED" : "NOT_RECORDED");
        }
    }
    record DemandView(String community, String productName, HarvestLot.Unit unit, Instant orderDeadline, Instant pickupStart, Instant pickupEnd, String quantity, long reservationCount, String pickupLocation) {
        static DemandView from(Object[] row) { return new DemandView((String) row[0], (String) row[1], (HarvestLot.Unit) row[2], (Instant) row[3], (Instant) row[4], (Instant) row[5], ((BigDecimal) row[6]).toPlainString(), (Long) row[7], (String) row[8]); }
    }
    @PostMapping("/orders") @Transactional
    ResponseEntity<OrderView> create(@RequestHeader("Idempotency-Key") String keyText, @Valid @RequestBody Input input, Authentication auth) {
        UUID key;
        try { key = UUID.fromString(keyText); if (!key.toString().equalsIgnoreCase(keyText)) throw new IllegalArgumentException(); }
        catch (IllegalArgumentException ex) { throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Idempotency-Key must be a UUID"); }
        // Lock the consumer first: concurrent retries using the same key cannot both create an order.
        Account consumer = lockedAccount(auth);
        var existing = orders.findByConsumerIdAndIdempotencyKey(consumer.getId(), key);
        if (existing.isPresent()) {
            ReservationOrder previous = existing.get();
            if (!previous.getOfferId().equals(input.offerId()) || previous.getQuantity().compareTo(input.quantity()) != 0)
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Idempotency key was used for a different reservation");
            return ResponseEntity.ok(view(previous));
        }
        // Offers are preallocated against their parent lot; serializing each offer protects its share.
        CommunityOffer offer = offers.lockById(input.offerId()).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Offer not found"));
        if (!offer.getOrderDeadline().isAfter(Instant.now())) throw new ResponseStatusException(HttpStatus.CONFLICT, "Ordering deadline has passed");
        if (offer.getLot().getUnit() == HarvestLot.Unit.PIECE && input.quantity().stripTrailingZeros().scale() > 0)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Pieces must be whole numbers");
        BigDecimal reserved = orders.reservedQuantity(offer.getId());
        if (input.quantity().add(reserved == null ? BigDecimal.ZERO : reserved).compareTo(offer.getQuantity()) > 0)
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Insufficient available quantity");
        BigDecimal amount = offer.getLot().getPricePerUnit().multiply(input.quantity()).setScale(2, RoundingMode.HALF_UP);
        if (amount.signum() == 0) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Reservation total must be at least one paisa");
        ReservationOrder order = orders.saveAndFlush(new ReservationOrder(consumer, offer, key, input.quantity()));
        audit.save(new SupplyAuditEvent(consumer, "ORDER_RESERVED", order.getId()));
        return ResponseEntity.status(HttpStatus.CREATED).body(view(order));
    }
    @GetMapping("/orders") @Transactional(readOnly=true)
    PageView<OrderView> list(Authentication auth, @RequestParam(defaultValue="0") int page) {
        validatePage(page); Account consumer = account(auth);
        return PageView.from(orders.findByConsumerIdOrderByCreatedAtDesc(consumer.getId(), PageRequest.of(page, 25)).map(this::view));
    }
    @GetMapping("/orders/{id}") @Transactional(readOnly=true)
    OrderView get(@PathVariable UUID id, Authentication auth) { return view(owned(id, account(auth))); }
    @PostMapping("/orders/{id}/cancel") @Transactional
    OrderView cancel(@PathVariable UUID id, Authentication auth) {
        Account consumer = lockedAccount(auth);
        ReservationOrder order = owned(id, consumer);
        offers.lockById(order.getOfferId()).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Offer not found"));
        if (order.getStatus() == ReservationOrder.Status.CANCELLED) return view(order);
        Instant now = Instant.now();
        if (!order.getOrderDeadline().isAfter(now)) throw new ResponseStatusException(HttpStatus.CONFLICT, "Cancellation deadline has passed");
        order.cancel(now); audit.save(new SupplyAuditEvent(consumer, "ORDER_CANCELLED", order.getId()));
        return view(order);
    }
    @GetMapping("/coordinator/demand") @Transactional(readOnly=true)
    SliceView<DemandView> demand(Authentication auth, @RequestParam(defaultValue="0") int page) {
        validatePage(page); Slice<Object[]> result = orders.demand(account(auth).getId(), PageRequest.of(page, 25));
        return new SliceView<>(result.getContent().stream().map(DemandView::from).toList(), result.getNumber(), result.isLast());
    }
    private OrderView view(ReservationOrder r) { return OrderView.from(r, payments.existsByOrder_Id(r.getId())); }
    private Account account(Authentication auth) { return accounts.findByEmail(auth.getName()).orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED)); }
    private Account lockedAccount(Authentication auth) { return accounts.lockByEmail(auth.getName()).orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED)); }
    private ReservationOrder owned(UUID id, Account consumer) { return orders.findByIdAndConsumerId(id, consumer.getId()).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Order not found")); }
    private static void validatePage(int page) { if (page < 0 || page > 100000) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid page"); }
}
