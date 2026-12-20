package com.krushisetu;

import com.krushisetu.identity.*;
import com.krushisetu.supply.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;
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
@TestPropertySource(properties = {"spring.datasource.url=jdbc:h2:mem:offers;DB_CLOSE_DELAY=-1", "spring.datasource.username=sa", "spring.datasource.password=", "spring.flyway.enabled=false", "spring.jpa.hibernate.ddl-auto=create-drop"})
class OfferTest {
    @Autowired MockMvc mvc;
    @Autowired AccountRepository accounts;
    @Autowired ProductRepository products;
    @Autowired HarvestLotRepository lots;
    @Autowired CommunityOfferRepository offers;
    @Autowired SupplyAuditRepository audit;
    UUID lotId;
    Instant deadline;
    @BeforeEach void setup() {
        audit.deleteAll(); offers.deleteAll(); lots.deleteAll(); accounts.deleteAll(); products.deleteAll();
        Account farmer = accounts.save(new Account("grower@example.com", "unused", Role.FARMER, "Farmer"));
        accounts.save(new Account("coordinator@example.com", "unused", Role.COORDINATOR, "Coordinator"));
        accounts.save(new Account("other@example.com", "unused", Role.COORDINATOR, "Other coordinator"));
        Product product = products.save(new Product(UUID.randomUUID(), "Tomato"));
        lotId = lots.saveAndFlush(new HarvestLot(farmer, product, new BigDecimal("10.000"), HarvestLot.Unit.KG, LocalDate.now().plusDays(2), HarvestLot.Grade.A, new BigDecimal("25.50"))).getId();
        deadline = Instant.now().plusSeconds(3600);
    }
    private String offerBody(String quantity, Instant deadline, Instant start, Instant end) {
        return "{\"lotId\":\"" + lotId + "\",\"quantity\":\"" + quantity + "\",\"community\":\"Pune\",\"pickupLocation\":\"Community hall\",\"orderDeadline\":\"" + deadline + "\",\"pickupStart\":\"" + start + "\",\"pickupEnd\":\"" + end + "\"}";
    }
    @Test void coordinatorReviewPublicationAndIsolation() throws Exception {
        String offer = offerBody("6.000", deadline, deadline.plusSeconds(3600), deadline.plusSeconds(7200));
        mvc.perform(post("/api/v1/auth/register").with(csrf()).contentType(MediaType.APPLICATION_JSON).content("{\"email\":\"x@example.com\",\"password\":\"sample-password\",\"role\":\"COORDINATOR\",\"displayName\":\"X\"}")).andExpect(status().isBadRequest());
        mvc.perform(post("/api/v1/coordinator/harvest-lots/" + lotId + "/review").with(user("grower@example.com").roles("FARMER")).with(csrf())).andExpect(status().isForbidden());
        mvc.perform(post("/api/v1/coordinator/offers").with(user("coordinator@example.com").roles("COORDINATOR")).with(csrf()).contentType(MediaType.APPLICATION_JSON).content(offer)).andExpect(status().isForbidden());
        mvc.perform(post("/api/v1/coordinator/harvest-lots/" + lotId + "/review").with(user("coordinator@example.com").roles("COORDINATOR")).with(csrf())).andExpect(status().isOk());
        mvc.perform(post("/api/v1/coordinator/harvest-lots/" + lotId + "/review").with(user("other@example.com").roles("COORDINATOR")).with(csrf())).andExpect(status().isConflict());
        mvc.perform(post("/api/v1/coordinator/offers").with(user("other@example.com").roles("COORDINATOR")).with(csrf()).contentType(MediaType.APPLICATION_JSON).content(offer)).andExpect(status().isForbidden());
        mvc.perform(post("/api/v1/coordinator/offers").with(user("coordinator@example.com").roles("COORDINATOR")).with(csrf()).contentType(MediaType.APPLICATION_JSON).content(offer)).andExpect(status().isCreated()).andExpect(jsonPath("$.pricePerUnit").value("25.50"));
        mvc.perform(post("/api/v1/coordinator/offers").with(user("coordinator@example.com").roles("COORDINATOR")).with(csrf()).contentType(MediaType.APPLICATION_JSON).content(offer)).andExpect(status().isConflict());
        mvc.perform(get("/api/v1/offers")).andExpect(status().isOk()).andExpect(jsonPath("$.content.length()").value(1)).andExpect(jsonPath("$.content[0].community").value("Pune"));
        assertThat(audit.count()).isEqualTo(2);
    }
    @Test void invalidDatesCannotPublish() throws Exception {
        mvc.perform(post("/api/v1/coordinator/harvest-lots/" + lotId + "/review").with(user("coordinator@example.com").roles("COORDINATOR")).with(csrf())).andExpect(status().isOk());
        String invalid = offerBody("1", deadline, deadline.minusSeconds(1), deadline.plusSeconds(1));
        mvc.perform(post("/api/v1/coordinator/offers").with(user("coordinator@example.com").roles("COORDINATOR")).with(csrf()).contentType(MediaType.APPLICATION_JSON).content(invalid)).andExpect(status().isBadRequest());
        assertThat(offers.count()).isZero();
    }
}
