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
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.UUID;

@RestController @RequestMapping("/api/v1")
public class SupplyController {
    private final ProductRepository products;
    private final HarvestLotRepository lots;
    private final AccountRepository accounts;
    private final ReservationRepository orders;
    public SupplyController(ProductRepository products, HarvestLotRepository lots, AccountRepository accounts, ReservationRepository orders) {
        this.products = products; this.lots = lots; this.accounts = accounts; this.orders = orders;
    }
    record ProductView(UUID id, String name) { static ProductView from(Product p) { return new ProductView(p.getId(), p.getName()); } }
    record PageView<T>(List<T> content, int page, boolean last, long totalElements) {
        static <T> PageView<T> from(Page<T> page) { return new PageView<>(page.getContent(), page.getNumber(), page.isLast(), page.getTotalElements()); }
    }
    record LotInput(@NotNull UUID productId, @NotNull @DecimalMin(value="0", inclusive=false) @Digits(integer=9, fraction=3) BigDecimal quantity,
                    @NotNull HarvestLot.Unit unit, @NotNull LocalDate harvestDate, @NotNull HarvestLot.Grade grade,
                    @NotNull @DecimalMin(value="0", inclusive=false) @Digits(integer=9, fraction=2) BigDecimal pricePerUnit) { }
    record LotView(UUID id, UUID productId, String productName, String quantity, String reservedQuantity, HarvestLot.Unit unit,
                   LocalDate harvestDate, HarvestLot.Grade grade, String pricePerUnit, Instant createdAt) {
    }
    private LotView view(HarvestLot l) {
        BigDecimal reserved = orders.reservedQuantityForLot(l.getId());
        return new LotView(l.getId(), l.getProduct().getId(), l.getProduct().getName(), l.getQuantity().toPlainString(), (reserved == null ? BigDecimal.ZERO : reserved).toPlainString(), l.getUnit(), l.getHarvestDate(), l.getGrade(), l.getPricePerUnit().setScale(2).toPlainString(), l.getCreatedAt());
    }
    @GetMapping("/products") PageView<ProductView> products(@RequestParam(defaultValue="0") int page) {
        if (page < 0 || page > 100000) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid page");
        return PageView.from(products.findAll(PageRequest.of(page, 25, org.springframework.data.domain.Sort.by("name"))).map(ProductView::from));
    }
    @GetMapping("/farmer/harvest-lots") @Transactional(readOnly=true)
    PageView<LotView> myLots(Authentication authentication, @RequestParam(defaultValue="0") int page) {
        if (page < 0 || page > 100000) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid page");
        return PageView.from(lots.findByFarmerIdOrderByCreatedAtDesc(current(authentication).getId(), PageRequest.of(page, 25)).map(this::view));
    }
    @PostMapping("/farmer/harvest-lots") @Transactional
    ResponseEntity<LotView> create(@Valid @RequestBody LotInput input, Authentication authentication) {
        if (input.harvestDate().isBefore(LocalDate.now(ZoneId.of("Asia/Kolkata")))) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Harvest date cannot be in the past");
        if (input.unit() == HarvestLot.Unit.PIECE && input.quantity().stripTrailingZeros().scale() > 0) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Pieces must be whole numbers");
        Product product = products.findById(input.productId()).orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Product not found"));
        HarvestLot lot = new HarvestLot(current(authentication), product, input.quantity(), input.unit(), input.harvestDate(), input.grade(), input.pricePerUnit());
        return ResponseEntity.status(HttpStatus.CREATED).body(view(lots.saveAndFlush(lot)));
    }
    private Account current(Authentication authentication) { return accounts.findByEmail(authentication.getName()).orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED)); }
}
