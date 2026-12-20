package com.krushisetu.identity;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.security.web.csrf.HttpSessionCsrfTokenRepository;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import java.nio.charset.StandardCharsets;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;

@RestController @RequestMapping("/api/v1")
public class IdentityController {
    private final AccountRepository accounts;
    private final PasswordEncoder passwords;
    private final AuthenticationManager authenticationManager;
    private final SecurityContextRepository contexts;
    public IdentityController(AccountRepository accounts, PasswordEncoder passwords, AuthenticationManager authenticationManager, SecurityContextRepository contexts) {
        this.accounts = accounts; this.passwords = passwords; this.authenticationManager = authenticationManager; this.contexts = contexts;
    }
    enum PublicRole { FARMER, CONSUMER }
    record Registration(@NotBlank @Email @Size(max = 254) String email, @NotBlank @Size(min = 10, max = 72) String password,
                        @NotNull PublicRole role, @NotBlank @Size(max = 100) String displayName) { }
    record Login(@NotBlank @Email @Size(max = 254) String email, @NotBlank @Size(max = 72) String password) { }
    record ProfileUpdate(@NotBlank @Size(max = 100) String displayName, @Size(max = 100) String farmName, @Size(max = 100) String locality) { }
    record Profile(UUID id, String email, Role role, String displayName, String farmName, String locality) {
        static Profile from(Account a) { return new Profile(a.getId(), a.getEmail(), a.getRole(), a.getDisplayName(), a.getFarmName(), a.getLocality()); }
    }
    @GetMapping("/auth/csrf") Map<String, String> csrf(CsrfToken token, HttpServletResponse response) {
        response.setHeader("Cache-Control", "no-store"); return Map.of("token", token.getToken(), "headerName", token.getHeaderName());
    }
    @PostMapping("/auth/register") ResponseEntity<Profile> register(@Valid @RequestBody Registration input) {
        if (input.password().getBytes(StandardCharsets.UTF_8).length > 72) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Password exceeds 72 bytes");
        Account account = new Account(normalize(input.email()), passwords.encode(input.password()), Role.valueOf(input.role().name()), input.displayName().trim());
        if (account.getDisplayName().isBlank()) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Display name is required");
        try { return ResponseEntity.status(HttpStatus.CREATED).body(Profile.from(accounts.saveAndFlush(account))); }
        catch (DataIntegrityViolationException ex) { throw new ResponseStatusException(HttpStatus.CONFLICT, "Account could not be created"); }
    }
    @PostMapping("/auth/login") Profile login(@Valid @RequestBody Login input, HttpServletRequest request, HttpServletResponse response) {
        try {
            Authentication auth = authenticationManager.authenticate(UsernamePasswordAuthenticationToken.unauthenticated(normalize(input.email()), input.password()));
            if (request.getSession(false) != null) request.changeSessionId();
            SecurityContext context = SecurityContextHolder.createEmptyContext(); context.setAuthentication(auth); SecurityContextHolder.setContext(context);
            contexts.saveContext(context, request, response);
            new HttpSessionCsrfTokenRepository().saveToken(null, request, response);
            return Profile.from(accounts.findByEmail(auth.getName()).orElseThrow());
        } catch (AuthenticationException ex) { throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid email or password"); }
    }
    @GetMapping("/me") Profile me(Authentication auth) { return Profile.from(current(auth)); }
    @GetMapping("/farmer/profile") Profile farmerProfile(Authentication auth) { return Profile.from(current(auth)); }
    @PutMapping("/me") Profile update(@Valid @RequestBody ProfileUpdate input, Authentication auth) {
        Account account = current(auth); String name = input.displayName().trim();
        if (name.isBlank() || (account.getRole() != Role.FARMER && input.farmName() != null && !input.farmName().isBlank()))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Invalid profile");
        account.updateProfile(name, clean(input.farmName()), clean(input.locality())); return Profile.from(accounts.saveAndFlush(account));
    }
    private Account current(Authentication auth) { return accounts.findByEmail(auth.getName()).orElseThrow(() -> new BadCredentialsException("Account unavailable")); }
    private static String normalize(String email) { return email.trim().toLowerCase(Locale.ROOT); }
    private static String clean(String value) { return value == null || value.isBlank() ? null : value.trim(); }
}
