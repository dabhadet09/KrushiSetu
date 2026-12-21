# Project status

## 2026-12-21 — Render public-demo preparation (not deployed)

Prepared a multi-stage Docker image that bundles the frontend with the Spring Boot API, allows only the required public static routes, respects Render's `PORT`, and requires database configuration at container startup. Added a proposed free-plan Render blueprint with an internal PostgreSQL database, secure cookies, no automatic demo credentials and a development-only notice. See `Dockerfile`, `render.yaml` and `deploy/RENDER.md`.

Verification: 14 backend tests, 15 frontend tests and the frontend build passed. A local container image was built using the pinned, checksum-verified Maven wrapper and temporary proxy CA/cache adjustments; it successfully ran Flyway V1–V6 and served the frontend and API on one origin. Protected paths stayed restricted, and all three Chromium demo journeys passed against an isolated synthetic PostgreSQL database. CI now includes a container build; its GitHub result remains pending until these changes are pushed. Render's site/API returned HTTP 403 from this cloud environment, so the blueprint, resource availability, cost and hosted HTTPS behavior have not been verified on Render. No public service or paid resources were created.

This is development-demo preparation only. The fresh hosted database contains no coordinator, demo accounts or offers; proper role management, abuse controls, account recovery and security/privacy review remain required for a real pilot. Never use real user data or real payments in the demo.

## 2026-12-21 — M5 role workspaces and demo journeys (in progress)

Added English/Marathi translations for the farmer harvest and settlement, consumer order-history, and coordinator offer, demand, pickup and mock-record workspaces. Form input and retry information survive language changes; timestamps use the selected locale with the same India time zone. User-entered names and locations remain as entered. Extended the synthetic browser checks through farmer lot creation, coordinator review/publication, consumer reservation, pickup and mock payment/settlement, with farmer settlement visibility. Added keyboard, label and desktop/mobile overflow checks and documented the remaining roadmap. See `frontend/src/workspaceTranslations.ts`, `frontend/e2e/demo.spec.cjs`, `docs/demo/LOCAL_DEMO.md` and `docs/ROADMAP.md`.

Verification: `npm test` passed 15 frontend tests, and `npm run build` passed. Three Chromium browser tests passed against PostgreSQL 16.8 in a separately seeded `krushisetu_demo_m5next` database. The full-journey test directly updates its own synthetic order's timestamps to simulate time passing; it creates synthetic lots, offers, reservations, mock records and audit entries. The updated workflow has not yet run on GitHub. No production data or real money was used.

M5 remains open for Marathi-speaker review, a full accessibility review, broader device/browser testing and a GitHub CI run of these new changes. M6 includes field research and pilot operations, production security and administration, regulatory review, and measured outcomes. Mock financial records do not process payments. See the remaining roadmap for details.

## 2026-12-20 — Frontend dependency security updates

Updated Playwright, PostCSS, Vite and Vitest to address the dependency advisories reported during CI setup. `npm audit` reported zero findings after the update. `npm test` passed 12 tests, `npm run build` passed, and the Chromium demo journey passed against the isolated local PostgreSQL demo database. Vitest was upgraded to version 4, a major version change; these checks exercise the existing test suite. The browser CI job remains pinned to Ubuntu 24.04.

## 2026-12-20 — CI browser runner compatibility

Pinned the Playwright browser job to Ubuntu 24.04. The GitHub-hosted `ubuntu-latest` image moved to Ubuntu 26.04, which Playwright 1.52 does not support, causing browser dependency installation to fail before the demo test. The existing Playwright version lists Ubuntu 24.04 as supported. GitHub Actions run 50634847475 passed all three jobs on the updated hosted runner. See `.github/workflows/ci.yml` and `docs/testing/TEST_PLAN.md`.

## 2026-12-20 — M5 demo readiness (in progress)

Added a persistent English/Marathi language selector for the landing page, catalog, offers, account forms and reservation controls; the role-specific workspaces remain in English and are identified as such. Corrected outdated reservation/pickup notices, improved narrow-screen navigation, and kept the reservation confirmation visible while offers refresh. Added a guarded synthetic seed for a separate empty PostgreSQL demo database, a local demo guide, and a Playwright browser journey with a CI job. See `frontend/src/i18n.tsx`, `frontend/e2e/`, `scripts/seed-demo.mjs`, and `docs/demo/LOCAL_DEMO.md`.

Verification: `npm test` passed 12 frontend tests and `npm run build` passed. Flyway V1–V6 and the seed ran against the isolated `krushisetu_demo_m5run` PostgreSQL database. The seed refused a repeat run against that populated database. A real Chromium browser test passed language persistence, consumer sign-in, reservation/cancellation, and 320px and 375px overflow checks against that backend. The isolated database contains synthetic accounts and test orders, including an active order from an earlier failed browser test. CI configuration is added but has not yet run on GitHub.

M5 remains in progress: translate and review all role-specific workspaces and operational states, add farmer/coordinator browser journeys, expand responsive and accessibility testing, and review Marathi translations with native speakers. A full demo/pilot readiness or production security review has not been completed; no real payment is performed.

## 2026-12-20 — M4 fulfillment (development slice)

Added coordinator-owned pickup workflow with deadline-gated `NOT_STARTED → READY_FOR_PICKUP → PICKED_UP` transitions, mock payment and explicitly entered mock farmer settlement records, idempotency and audit events. Added V6, coordinator pickup controls, consumer pickup status and farmer mock settlement history. Picked-up quantities remain committed to inventory but are removed from pending demand. See `backend/src/main/java/com/krushisetu/fulfillment/`, V6 and the frontend fulfillment components.

Verification: the existing full backend suite passed 12 H2 tests; the updated `OrderTest` passed 5 tests including the new fulfillment workflow. `npm test` passed 11 frontend tests and `npm run build` passed. PostgreSQL 16.8 applied V1–V6 in a separate validation database; `scripts/fulfillment-smoke.mjs` passed real HTTP checks for deadlines, coordinator ownership, concurrent retries, mock records, farmer isolation and audit. The disposable `krushisetu_m4_validation` database contains synthetic records. Full browser end-to-end and accessibility testing have not been run.

No money is collected or transferred; mock settlements are operator-entered simulations, not calculated farmer net earnings. Coordinator role assignment is still manual local-only; offer allocation release, reconciliation, exceptions, genuine payments and production authorization remain open. M5 is next: Marathi/English, responsive polish, reproducible demo data, core browser E2E tests and demo documentation. This development slice is not pilot-ready.

## 2026-12-20 — M3 reservations and demand (development slice)

Added consumer-only reservations with UUID retry keys, per-offer stock locking, immutable order-time price and pickup snapshots, two-decimal INR totals, owner-only history and deadline-limited idempotent cancellation. Farmers can see active reserved quantity for their own lots, and coordinators can see active demand grouped by community, product, unit, pickup location and window. Reservation and cancellation actions write audit records. Added V5, connected consumer reservation/order views, retry handling and coordinator demand display. See `backend/src/main/java/com/krushisetu/order/`, V5, and the frontend reservation components.

Verification: `./mvnw test` passed 12 backend tests with H2; `npm test` passed 10 frontend tests and `npm run build` passed. PostgreSQL 16.8 applied migrations V1–V5 in a separate validation database. `scripts/reservations-smoke.mjs` passed real HTTP checks for concurrent retries, competing customers, two offers backed by one lot, owner isolation, demand aggregation, concurrent repeated cancellation and a cancellation racing a reservation. The isolated `krushisetu_m3_validation` database contains synthetic accounts, lots, offers and orders. No browser end-to-end or accessibility audit was run.

This is not pilot-ready. There is no real payment, fulfillment, reconciliation or settlement; cancelled orders release their reservation before the deadline, but offer allocations remain assigned to their lot and are not released. Orders still reserved after the deadline await future fulfillment work. Coordinator role assignment remains a manual local-only action; farmer verification and consent, email verification, password recovery, rate limiting, secure production deployment and an operational/security review remain open. Next milestone: M4 fulfillment, pickup status, mock/manual payment and settlement records, with appropriate audit and transition tests.

## 2026-12-20 — M2 supply and community offers (development slice)

Added a starter catalog of five produce categories, private farmer harvest-lot creation and paginated listing, exact decimal amounts, India-local harvest-date validation, farmer role enforcement, and ownership-isolated queries. Added coordinator-only lot review and audited publication of informational community offers with pickup windows. A database row lock protects against concurrent offer over-allocation. Added V3 and V4 migrations, connected farmer/coordinator forms and a public offer list. API exception handling now preserves intended HTTP error statuses. See `backend/src/main/java/com/krushisetu/supply/`, `backend/src/main/resources/db/migration/`, and frontend supply components.

Verification: backend `./mvnw test` passed 8 tests (H2); frontend `npm test` passed 6 tests and `npm run build` passed. A separate PostgreSQL 16.8 validation database applied migrations V1–V4 and passed real HTTP catalog, farmer registration/login, lot creation/listing, exact decimal, invalid-piece, coordinator review and publication checks. Two concurrent allocation attempts against the same lot produced one success and one conflict. The isolated validation database contains synthetic test accounts, lots and offers. No browser end-to-end or accessibility audit was run.

M2 remains limited: coordinator role assignment is a manual local-only database action, not a production authorization workflow; farmer identity verification and consent are not implemented. Reviews are operational attestations, not certification. Offers are informational; reservations, cancellation and release of allocations are not implemented. Categories are starter reference data, not real inventory. M3 must add transactionally safe reservation inventory and idempotency. No real payments or production readiness are claimed.

## 2026-12-19 — M1 identity

Added farmer and consumer registration, BCrypt password hashing, session-based login/logout with CSRF protection and session rotation, role-restricted farmer profile access, and editing of the authenticated user's profile. The landing page includes connected account forms. Flyway V2 adds the `accounts` table. Updated the README, API, architecture, data model and test plan.

Verification: `./mvnw test` passed 4 tests using H2; `npm test` passed 3 tests and `npm run build` passed. A separate PostgreSQL 16.8 validation database successfully applied both migrations and passed HTTP registration, CSRF, login, farmer profile, update and logout checks. No browser end-to-end suite was run. The validation database contains one synthetic test account; it is separate from the normal development database.

Limitations: no email verification, password recovery, rate limiting, verified farmer status, real payments or production security review. Use HTTPS and set `SESSION_COOKIE_SECURE=true` outside local HTTP development. M2 is the next milestone: product catalog, farmer harvest lots and community offers.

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
