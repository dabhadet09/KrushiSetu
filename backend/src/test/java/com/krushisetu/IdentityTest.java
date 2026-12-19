package com.krushisetu;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.krushisetu.identity.AccountRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest @AutoConfigureMockMvc
@TestPropertySource(properties = {"spring.datasource.url=jdbc:h2:mem:identity;DB_CLOSE_DELAY=-1", "spring.datasource.username=sa", "spring.datasource.password=", "spring.flyway.enabled=false", "spring.jpa.hibernate.ddl-auto=create-drop"})
class IdentityTest {
    @Autowired MockMvc mvc;
    @Autowired ObjectMapper json;
    @Autowired AccountRepository accounts;
    @BeforeEach void clear() { accounts.deleteAll(); }

    @Test void registrationValidatesInputAndDoesNotAcceptPrivilegedRoles() throws Exception {
        mvc.perform(post("/api/v1/auth/register").contentType(MediaType.APPLICATION_JSON).content(registration("a@example.com", "FARMER")))
                .andExpect(status().isForbidden());
        mvc.perform(post("/api/v1/auth/register").with(csrf()).contentType(MediaType.APPLICATION_JSON).content(registration("a@example.com", "ADMIN")))
                .andExpect(status().isBadRequest());
        mvc.perform(post("/api/v1/auth/register").with(csrf()).contentType(MediaType.APPLICATION_JSON).content("{\"email\":\"bad\",\"password\":\"short\",\"role\":\"FARMER\",\"displayName\":\" \"}"))
                .andExpect(status().isBadRequest());
        mvc.perform(post("/api/v1/auth/register").with(csrf()).contentType(MediaType.APPLICATION_JSON).content(registration("a@example.com", "FARMER")))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.passwordHash").doesNotExist());
        assertThat(accounts.findByEmail("a@example.com").orElseThrow().getPasswordHash()).doesNotContain("sample-password");
        mvc.perform(post("/api/v1/auth/register").with(csrf()).contentType(MediaType.APPLICATION_JSON).content(registration("A@example.com", "CONSUMER")))
                .andExpect(status().isConflict());
    }

    @Test void sessionCsrfRolesAndProfileOwnershipAreEnforced() throws Exception {
        mvc.perform(post("/api/v1/auth/register").with(csrf()).contentType(MediaType.APPLICATION_JSON).content(registration("consumer@example.com", "CONSUMER"))).andExpect(status().isCreated());
        mvc.perform(post("/api/v1/auth/register").with(csrf()).contentType(MediaType.APPLICATION_JSON).content(registration("farmer@example.com", "FARMER"))).andExpect(status().isCreated());
        mvc.perform(get("/api/v1/me")).andExpect(status().isUnauthorized());
        mvc.perform(post("/api/v1/auth/login").with(csrf()).contentType(MediaType.APPLICATION_JSON).content("{\"email\":\"consumer@example.com\",\"password\":\"incorrect\"}"))
                .andExpect(status().isUnauthorized());
        MvcResult csrfResult = mvc.perform(get("/api/v1/auth/csrf")).andExpect(status().isOk()).andReturn();
        MockHttpSession session = (MockHttpSession) csrfResult.getRequest().getSession(false);
        String oldSessionId = session.getId();
        JsonNode token = json.readTree(csrfResult.getResponse().getContentAsString());
        mvc.perform(post("/api/v1/auth/login").session(session).header(token.get("headerName").asText(), token.get("token").asText())
                .contentType(MediaType.APPLICATION_JSON).content("{\"email\":\"CONSUMER@example.com\",\"password\":\"sample-password\"}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.role").value("CONSUMER"));
        assertThat(session.getId()).isNotEqualTo(oldSessionId);
        mvc.perform(get("/api/v1/me").session(session)).andExpect(status().isOk()).andExpect(jsonPath("$.email").value("consumer@example.com"));
        mvc.perform(get("/api/v1/farmer/profile").session(session)).andExpect(status().isForbidden());
        mvc.perform(put("/api/v1/me").session(session).contentType(MediaType.APPLICATION_JSON).content("{\"displayName\":\"Changed\"}"))
                .andExpect(status().isForbidden());
        mvc.perform(put("/api/v1/me").session(session).with(csrf()).contentType(MediaType.APPLICATION_JSON)
                .content("{\"id\":\"" + accounts.findByEmail("farmer@example.com").orElseThrow().getId() + "\",\"displayName\":\"Changed\",\"locality\":\"Pune\"}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.email").value("consumer@example.com"));
        assertThat(accounts.findByEmail("farmer@example.com").orElseThrow().getDisplayName()).isEqualTo("Test user");
        mvc.perform(post("/api/v1/auth/logout").session(session).with(csrf())).andExpect(status().isNoContent());
        mvc.perform(get("/api/v1/me").session(session)).andExpect(status().isUnauthorized());
    }
    private String registration(String email, String role) { return "{\"email\":\"" + email + "\",\"password\":\"sample-password\",\"role\":\"" + role + "\",\"displayName\":\"Test user\"}"; }
}
