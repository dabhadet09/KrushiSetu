# Architecture

The MVP is intended as a modular monolith: React/TypeScript in the browser, Spring Boot on Java 21, and one PostgreSQL database. Vite proxies same-origin development requests to the backend. Flyway owns schema changes; Hibernate validates rather than creates tables. The baseline migration is intentionally empty of domain entities until the first feature is agreed.

Only `/actuator/health` is public in M0; all other requests are denied. M1 must define session-based authentication, CSRF protection, role assignment and object-level authorization before exposing protected functionality. Health gives only an aggregate status. No payments or production credentials exist.

Future reservation work must enforce inventory and idempotency transactionally, preserve price snapshots and use decimal money and quantities. These are design requirements, not implemented capabilities. Timestamps should be UTC instants with Asia/Kolkata presentation; harvest dates are local dates.
