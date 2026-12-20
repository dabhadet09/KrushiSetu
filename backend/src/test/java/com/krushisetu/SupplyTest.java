package com.krushisetu;

import com.krushisetu.identity.Account;
import com.krushisetu.identity.AccountRepository;
import com.krushisetu.identity.Role;
import com.krushisetu.supply.HarvestLotRepository;
import com.krushisetu.supply.Product;
import com.krushisetu.supply.ProductRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.UUID;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest @AutoConfigureMockMvc
@TestPropertySource(properties = {"spring.datasource.url=jdbc:h2:mem:supply;DB_CLOSE_DELAY=-1", "spring.datasource.username=sa", "spring.datasource.password=", "spring.flyway.enabled=false", "spring.jpa.hibernate.ddl-auto=create-drop"})
class SupplyTest {
    @Autowired MockMvc mvc;
    @Autowired AccountRepository accounts;
    @Autowired ProductRepository products;
    @Autowired HarvestLotRepository lots;
    UUID productId = UUID.fromString("a3000000-0000-4000-8000-000000000001");
    String future = LocalDate.now(ZoneId.of("Asia/Kolkata")).plusDays(1).toString();

    @BeforeEach void prepare() {
        lots.deleteAll(); accounts.deleteAll(); products.deleteAll();
        accounts.save(new Account("farmer@example.com", "unused", Role.FARMER, "Farmer"));
        accounts.save(new Account("other@example.com", "unused", Role.FARMER, "Other"));
        accounts.save(new Account("consumer@example.com", "unused", Role.CONSUMER, "Consumer"));
        products.save(new Product(productId, "Tomato"));
    }
    private String body(String quantity, String unit, String date, String price) {
        return "{\"productId\":\"" + productId + "\",\"quantity\":\"" + quantity + "\",\"unit\":\"" + unit + "\",\"harvestDate\":\"" + date + "\",\"grade\":\"A\",\"pricePerUnit\":\"" + price + "\"}";
    }
    @Test void catalogAndOwnershipAreEnforced() throws Exception {
        mvc.perform(get("/api/v1/products")).andExpect(status().isOk()).andExpect(jsonPath("$.content[0].name").value("Tomato"));
        mvc.perform(get("/api/v1/products?page=-1")).andExpect(status().isBadRequest());
        mvc.perform(get("/api/v1/farmer/harvest-lots")).andExpect(status().isUnauthorized());
        mvc.perform(post("/api/v1/farmer/harvest-lots").with(user("consumer@example.com").roles("CONSUMER")).with(csrf()).contentType(MediaType.APPLICATION_JSON).content(body("1", "KG", future, "10.00"))).andExpect(status().isForbidden());
        mvc.perform(post("/api/v1/farmer/harvest-lots").with(user("farmer@example.com").roles("FARMER")).contentType(MediaType.APPLICATION_JSON).content(body("1", "KG", future, "10.00"))).andExpect(status().isForbidden());
        mvc.perform(post("/api/v1/farmer/harvest-lots").with(user("farmer@example.com").roles("FARMER")).with(csrf()).contentType(MediaType.APPLICATION_JSON).content(body("10.125", "KG", future, "12.50")))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.productName").value("Tomato")).andExpect(jsonPath("$.pricePerUnit").value("12.50"));
        mvc.perform(get("/api/v1/farmer/harvest-lots").with(user("farmer@example.com").roles("FARMER"))).andExpect(status().isOk()).andExpect(jsonPath("$.content.length()").value(1));
        mvc.perform(get("/api/v1/farmer/harvest-lots").with(user("other@example.com").roles("FARMER"))).andExpect(status().isOk()).andExpect(jsonPath("$.content.length()").value(0));
    }
    @Test void rejectsInvalidQuantitiesPricesAndDates() throws Exception {
        for (String input : new String[]{body("0", "KG", future, "10"), body("0.0001", "KG", future, "10"), body("1.5", "PIECE", future, "10"), body("2", "KG", future, "1.001"), body("2", "KG", "2000-01-01", "10")}) {
            mvc.perform(post("/api/v1/farmer/harvest-lots").with(user("farmer@example.com").roles("FARMER")).with(csrf()).contentType(MediaType.APPLICATION_JSON).content(input)).andExpect(status().isBadRequest());
        }
    }
}
