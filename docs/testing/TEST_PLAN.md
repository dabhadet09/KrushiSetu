# Test plan

M0 checks include backend health and default-deny security smoke tests, frontend health success and failure tests, frontend build, and a manual PostgreSQL-backed startup and health request. H2 smoke tests do not verify PostgreSQL migrations. Future domain slices must cover validation, role and ownership checks, inventory concurrency, deadlines, cancellation and retry idempotency as applicable. CI runs without external credentials.
