# Architecture

The MVP is intended as a modular monolith: React/TypeScript in the browser, Spring Boot on Java 21, and one PostgreSQL database. Vite proxies same-origin development requests to the backend. Flyway owns schema changes; Hibernate validates rather than creates tables. The baseline migration is intentionally empty of domain entities until the first feature is agreed.

The public health and account registration/login/CSRF endpoints are explicitly allowed. Other API access is denied unless explicitly permitted. Passwords are BCrypt hashes; Spring Security keeps the authenticated context in an HttpOnly, SameSite=Lax session cookie. The session ID and CSRF token rotate on login, logout invalidates the session, and all mutations require CSRF protection. The Vite development proxy keeps browser requests same-origin. Set `SESSION_COOKIE_SECURE=true` with HTTPS outside local development. No real payments or production credentials exist.

Self-registration accepts only FARMER or CONSUMER; no user may self-assign a coordinator or administrator role. The server selects the account from the authenticated session, never from a submitted ID. Farmer-only routes enforce the farmer role. The profile is intentionally minimal; registration does not verify a farmer. Before pilot use, implement rate limits, email verification, recovery, HTTPS, and security and privacy review.

Future reservation work must enforce inventory and idempotency transactionally, preserve price snapshots and use decimal money and quantities. These are design requirements, not implemented capabilities. Timestamps should be UTC instants with Asia/Kolkata presentation; harvest dates are local dates.
