package com.krushisetu;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.krushisetu.identity.*;
import com.krushisetu.order.*;
import com.krushisetu.supply.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;
import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest @AutoConfigureMockMvc
@TestPropertySource(properties = {"spring.datasource.url=jdbc:h2:mem:orders;DB_CLOSE_DELAY=-1", "spring.datasource.username=sa", "spring.datasource.password=", "spring.flyway.enabled=false", "spring.jpa.hibernate.ddl-auto=create-drop"})
class OrderTest {
    @Autowired MockMvc mvc;
    @Autowired ObjectMapper json;
    @Autowired AccountRepository accounts;
    @Autowired ProductRepository products;
    @Autowired HarvestLotRepository lots;
    @Autowired CommunityOfferRepository offers;
    @Autowired ReservationRepository orders;
    @Autowired SupplyAuditRepository audit;
    UUID offerId;
    Account coordinator;
    HarvestLot lot;
    Instant deadline;
    @BeforeEach void setup() {
        orders.deleteAllInBatch(); audit.deleteAllInBatch(); offers.deleteAllInBatch(); lots.deleteAllInBatch(); accounts.deleteAllInBatch(); products.deleteAllInBatch();
        Account farmer = accounts.save(new Account("grower@example.com", "unused", Role.FARMER, "Farmer"));
        coordinator = accounts.save(new Account("coordinator@example.com", "unused", Role.COORDINATOR, "Coordinator"));
        accounts.save(new Account("othercoordinator@example.com", "unused", Role.COORDINATOR, "Other coordinator"));
        accounts.save(new Account("consumer@example.com", "unused", Role.CONSUMER, "Consumer"));
        accounts.save(new Account("other@example.com", "unused", Role.CONSUMER, "Other"));
        Product product = products.save(new Product(UUID.randomUUID(), "Tomato"));
        lot = lots.saveAndFlush(new HarvestLot(farmer, product, new BigDecimal("10.000"), HarvestLot.Unit.KG, LocalDate.now().plusDays(2), HarvestLot.Grade.A, new BigDecimal("25.50")));
        deadline = Instant.now().plusSeconds(3600);
        offerId = offers.saveAndFlush(new CommunityOffer(lot, coordinator, new BigDecimal("10.000"), "Pune", "Hall", deadline, deadline.plusSeconds(3600), deadline.plusSeconds(7200))).getId();
    }
    private String payload(UUID offer, String quantity) { return "{\"offerId\":\"" + offer + "\",\"quantity\":\"" + quantity + "\"}"; }
    @Test void reservationRetriesOwnershipCancellationAndDemand() throws Exception {
        UUID key = UUID.randomUUID(); String body = payload(offerId, "1.005");
        mvc.perform(get("/api/v1/orders")).andExpect(status().isUnauthorized());
        mvc.perform(post("/api/v1/orders").with(user("grower@example.com").roles("FARMER")).with(csrf()).header("Idempotency-Key", key).contentType(MediaType.APPLICATION_JSON).content(body)).andExpect(status().isForbidden());
        mvc.perform(post("/api/v1/orders").with(user("consumer@example.com").roles("CONSUMER")).header("Idempotency-Key", key).contentType(MediaType.APPLICATION_JSON).content(body)).andExpect(status().isForbidden());
        mvc.perform(post("/api/v1/orders").with(user("consumer@example.com").roles("CONSUMER")).with(csrf()).contentType(MediaType.APPLICATION_JSON).content(body)).andExpect(status().isBadRequest());
        String created = mvc.perform(post("/api/v1/orders").with(user("consumer@example.com").roles("CONSUMER")).with(csrf()).header("Idempotency-Key", key).contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.subtotal").value("25.63")).andExpect(jsonPath("$.total").value("25.63")).andReturn().getResponse().getContentAsString();
        String orderId = json.readTree(created).get("id").asText();
        mvc.perform(post("/api/v1/orders").with(user("consumer@example.com").roles("CONSUMER")).with(csrf()).header("Idempotency-Key", key).contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isOk()).andExpect(jsonPath("$.id").value(orderId));
        mvc.perform(post("/api/v1/orders").with(user("consumer@example.com").roles("CONSUMER")).with(csrf()).header("Idempotency-Key", key).contentType(MediaType.APPLICATION_JSON).content(payload(offerId, "2"))).andExpect(status().isConflict());
        mvc.perform(get("/api/v1/offers/" + offerId)).andExpect(status().isOk()).andExpect(jsonPath("$.availableQuantity").value("8.995"));
        mvc.perform(get("/api/v1/farmer/harvest-lots").with(user("grower@example.com").roles("FARMER"))).andExpect(status().isOk()).andExpect(jsonPath("$.content[0].reservedQuantity").value("1.005"));
        mvc.perform(get("/api/v1/orders/" + orderId).with(user("other@example.com").roles("CONSUMER"))).andExpect(status().isNotFound());
        mvc.perform(post("/api/v1/orders/" + orderId + "/cancel").with(user("other@example.com").roles("CONSUMER")).with(csrf())).andExpect(status().isNotFound());
        mvc.perform(get("/api/v1/coordinator/demand").with(user("coordinator@example.com").roles("COORDINATOR"))).andExpect(status().isOk()).andExpect(jsonPath("$.content[0].quantity").value("1.005"));
        mvc.perform(get("/api/v1/coordinator/demand").with(user("othercoordinator@example.com").roles("COORDINATOR"))).andExpect(status().isOk()).andExpect(jsonPath("$.content.length()").value(0));
        mvc.perform(post("/api/v1/orders/" + orderId + "/cancel").with(user("consumer@example.com").roles("CONSUMER")).with(csrf())).andExpect(status().isOk()).andExpect(jsonPath("$.status").value("CANCELLED"));
        mvc.perform(post("/api/v1/orders/" + orderId + "/cancel").with(user("consumer@example.com").roles("CONSUMER")).with(csrf())).andExpect(status().isOk());
        mvc.perform(post("/api/v1/orders").with(user("consumer@example.com").roles("CONSUMER")).with(csrf()).header("Idempotency-Key", key).contentType(MediaType.APPLICATION_JSON).content(body)).andExpect(status().isOk()).andExpect(jsonPath("$.status").value("CANCELLED"));
        mvc.perform(get("/api/v1/offers/" + offerId)).andExpect(jsonPath("$.availableQuantity").value("10.000"));
        mvc.perform(get("/api/v1/coordinator/demand").with(user("coordinator@example.com").roles("COORDINATOR"))).andExpect(jsonPath("$.content.length()").value(0));
        assertThat(orders.count()).isEqualTo(1); assertThat(audit.count()).isEqualTo(2);
    }
    @Test void stockAndDeadlineRulesAreEnforced() throws Exception {
        mvc.perform(post("/api/v1/orders").with(user("consumer@example.com").roles("CONSUMER")).with(csrf()).header("Idempotency-Key", UUID.randomUUID()).contentType(MediaType.APPLICATION_JSON).content(payload(offerId, "11"))).andExpect(status().isConflict());
        mvc.perform(post("/api/v1/orders").with(user("consumer@example.com").roles("CONSUMER")).with(csrf()).header("Idempotency-Key", UUID.randomUUID()).contentType(MediaType.APPLICATION_JSON).content(payload(offerId, "0.0001"))).andExpect(status().isBadRequest());
        Instant past = Instant.now().minusSeconds(60);
        UUID expired = offers.saveAndFlush(new CommunityOffer(lot, coordinator, new BigDecimal("1"), "Pune", "Hall", past, past.plusSeconds(3600), past.plusSeconds(7200))).getId();
        mvc.perform(post("/api/v1/orders").with(user("consumer@example.com").roles("CONSUMER")).with(csrf()).header("Idempotency-Key", UUID.randomUUID()).contentType(MediaType.APPLICATION_JSON).content(payload(expired, "1"))).andExpect(status().isConflict());
        assertThat(orders.count()).isZero();
    }
    @Test @Transactional void cancellationAfterDeadlineIsRejected() throws Exception {
        Instant past = Instant.now().minusSeconds(60);
        CommunityOffer expired = offers.saveAndFlush(new CommunityOffer(lot, coordinator, new BigDecimal("1"), "Pune", "Hall", past, past.plusSeconds(3600), past.plusSeconds(7200)));
        Account consumer = accounts.findByEmail("consumer@example.com").orElseThrow();
        ReservationOrder order = orders.saveAndFlush(new ReservationOrder(consumer, expired, UUID.randomUUID(), new BigDecimal("1")));
        mvc.perform(post("/api/v1/orders/" + order.getId() + "/cancel").with(user("consumer@example.com").roles("CONSUMER")).with(csrf())).andExpect(status().isConflict());
        assertThat(orders.findById(order.getId()).orElseThrow().getStatus()).isEqualTo(ReservationOrder.Status.RESERVED);
    }
    @Test void demandSeparatesDifferentPickupLocations() throws Exception {
        Account farmer = accounts.findByEmail("grower@example.com").orElseThrow();
        Product product = products.findAll().get(0);
        HarvestLot anotherLot = lots.saveAndFlush(new HarvestLot(farmer, product, new BigDecimal("2"), HarvestLot.Unit.KG, LocalDate.now().plusDays(2), HarvestLot.Grade.A, new BigDecimal("25.50")));
        UUID anotherOffer = offers.saveAndFlush(new CommunityOffer(anotherLot, coordinator, new BigDecimal("2"), "Pune", "Other hall", deadline, deadline.plusSeconds(3600), deadline.plusSeconds(7200))).getId();
        for (UUID offer : new UUID[]{offerId, anotherOffer}) {
            mvc.perform(post("/api/v1/orders").with(user("consumer@example.com").roles("CONSUMER")).with(csrf()).header("Idempotency-Key", UUID.randomUUID()).contentType(MediaType.APPLICATION_JSON).content(payload(offer, "1"))).andExpect(status().isCreated());
        }
        mvc.perform(get("/api/v1/coordinator/demand").with(user("coordinator@example.com").roles("COORDINATOR"))).andExpect(status().isOk()).andExpect(jsonPath("$.content.length()").value(2));
    }
}
