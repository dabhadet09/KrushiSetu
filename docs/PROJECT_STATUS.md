# Project status

## 2026-12-19 — M0 foundation

Implemented repository guidance, Compose PostgreSQL, Spring Boot with a Maven wrapper, Flyway baseline, default-deny security and a public health endpoint; React/TypeScript/Vite landing page with a proxied health indicator; initial product, research, architecture and test documentation; and GitHub Actions checks. Key files are `backend/`, `frontend/`, `compose.yaml`, `README.md`, `.github/workflows/ci.yml`, and `docs/`.

Verification in this cloud instance:

- `docker compose up -d --wait`: PostgreSQL 16.8 healthy; Flyway applied migration V1 during backend startup.
- `./mvnw test`: 2 backend smoke tests passed with H2; no PostgreSQL integration test suite yet.
- `npm test`: 2 frontend tests passed; `npm run build` passed.
- The running backend and Vite proxy each returned `{"status":"UP"}`; a request to a protected path returned 403.
- CI configuration was added but has not run on GitHub. No browser end-to-end or visual accessibility audit was performed.

The cloud image had a Java 21 runtime but no compiler and Maven needed an explicit proxy. For this session a JDK was copied from a pinned Temurin container into `/workspace/krushisetu-jdk21`, and Maven used `/workspace/maven-settings.xml` plus `/workspace/.m2`; these paths are machine-specific and not project dependencies. A normal Java 21 JDK and Maven proxy settings, if applicable, are required elsewhere.

The marketplace and pilot are hypotheses; the page has no accounts, orders, payments, real metrics or production deployment. The landing page is English with a Marathi brand name; full localization remains future work. Next milestone: M1 identity, including a documented secure session and CSRF model, role controls, profiles, and security tests.
