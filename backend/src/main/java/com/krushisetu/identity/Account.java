package com.krushisetu.identity;
import jakarta.persistence.*;
import java.util.UUID;

@Entity @Table(name = "accounts")
public class Account {
    @Id private UUID id;
    @Column(nullable = false, unique = true, length = 254) private String email;
    @Column(name = "password_hash", nullable = false, length = 60) private String passwordHash;
    @Enumerated(EnumType.STRING) @Column(nullable = false, length = 20) private Role role;
    @Column(name = "display_name", nullable = false, length = 100) private String displayName;
    @Column(name = "farm_name", length = 100) private String farmName;
    @Column(length = 100) private String locality;
    protected Account() { }
    public Account(String email, String passwordHash, Role role, String displayName) {
        this.id = UUID.randomUUID(); this.email = email; this.passwordHash = passwordHash; this.role = role; this.displayName = displayName;
    }
    public UUID getId() { return id; }
    public String getEmail() { return email; }
    public String getPasswordHash() { return passwordHash; }
    public Role getRole() { return role; }
    public String getDisplayName() { return displayName; }
    public String getFarmName() { return farmName; }
    public String getLocality() { return locality; }
    public void updateProfile(String displayName, String farmName, String locality) { this.displayName = displayName; this.farmName = farmName; this.locality = locality; }
}
