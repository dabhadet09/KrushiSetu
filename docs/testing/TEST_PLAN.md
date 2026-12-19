# Test plan

Backend tests exercise health, validation, password hashing, privileged-role rejection, CSRF, login failure, session rotation, role denial, profile ownership and logout using H2. Frontend tests exercise health and an account registration/profile flow with mocked API responses. A separate manual PostgreSQL-backed identity smoke checks migrations and actual HTTP sessions. H2 tests do not verify PostgreSQL migrations. Future domain slices must cover inventory concurrency, deadlines, cancellation and retry idempotency as applicable. CI runs without external credentials.
