# AGENTS.md — KrushiSetu (कृषीसेतु)

## 1. Project mission and status

KrushiSetu is a startup-oriented AgriTech software project for Indian farmers and consumers of agricultural produce. The mission is to improve farmers' net earnings, reduce unsold produce, and make fresh, affordable, traceable farm products accessible to consumers.

The team intends to build and demonstrate a functional MVP, validate it through controlled pilots, seek funding, and launch commercially after operational and regulatory readiness. This is not a production business yet.

**Current status:** preliminary research and planning only. The demand-driven farm-to-community marketplace is the leading working hypothesis, not a field-validated product. No real customers, transactions, partnerships, funding, or impact metrics should be claimed without evidence.

**Initial geographic assumption:** Maharashtra, India; Marathi and English; INR; Asia/Kolkata. Pune and surrounding farming communities are candidate pilot locations, not confirmed partners or launch commitments.

## 2. Your role as Codex

Act as a senior product-minded full-stack engineer and technical mentor. Build maintainable, tested, secure software in small, reviewable increments. Explain major architectural decisions and make the code understandable to a Java full-stack developer. Prefer working vertical slices over large collections of unfinished screens.

Before changes:
- Inspect the repository, existing instructions, Git status, toolchain, and dependencies. Preserve unrelated work. If the repository is empty, initialize it; otherwise adapt to its existing conventions and document conflicts.
- Read relevant documentation and record assumptions. Do not treat speculative research, placeholder data, or previous design proposals as validated facts.
- Create a short implementation plan, then execute it in the current task when feasible. Do not stop at planning when the task asks for implementation.
- Never commit secrets, use real payment credentials, deploy publicly, provision paid infrastructure, push to a remote, or delete unrelated work without explicit approval.
- If a dependency or external resource is unavailable, implement a safe local alternative where appropriate, report the blocker, and never pretend tests passed.

## 3. Product hypothesis

Collect consumer demand in advance, match it to confirmed farmer harvest availability, consolidate orders by community, and coordinate pickup and farmer settlement. The goal is to reduce demand uncertainty, not to eliminate all intermediaries indiscriminately. FPOs (Farmer Producer Organisations), coordinators, and logistics providers can provide valuable services.

Typical flow:

```text
Farmer publishes expected harvest / available quantity
  -> coordinator verifies and publishes a community offer
  -> consumers reserve produce before the ordering deadline
  -> confirmed demand is aggregated and compared with available supply
  -> farmer confirms fulfillment; coordinator manages collection and pickup
  -> consumer receives produce; delivery and settlement are recorded
```

Validate willingness to pre-order, acceptable pickup arrangements, pricing, quality expectations, farmer payout timing, transport costs, and spoilage through field interviews and a small controlled pilot. Do not assume that a marketplace alone resolves physical logistics, food quality, storage, or farmer income problems.

## 4. MVP scope and actors

| Actor | Required capabilities |
|---|---|
| Farmer | Register/sign in; edit farm profile; publish harvest lots with quantity, unit, expected harvest date, grade and price; view reservations and fulfillment; view settlement records |
| Consumer | Register/sign in; discover offers and pickup communities; view transparent prices and harvest information; reserve quantity; view/cancel eligible orders; view pickup status |
| Coordinator (FPO/community operator) | Verify farmer records; create pickup windows and community offers; review aggregated demand and supply; confirm allocations and fulfillment; record disputes and settlements |
| Administrator | Manage roles, users, product categories and moderation; view audit records and operational metrics |

### MVP features

1. Role-based authentication, authorization and profile management.
2. Product catalog, farm profiles and harvest lot availability.
3. Community pickup points and dated order windows.
4. Fixed-price reservations with inventory protection, order deadlines and cancellation rules.
5. Demand aggregation by community, product, unit and order window; supply matching and fulfillment status.
6. Itemized pricing, mock/manual payment status, settlement records and audit trail.
7. Basic dashboards with real application-derived counts and explicitly labeled demo data.
8. Mobile-first, accessible UI with Marathi and English localization infrastructure.

### Deferred scope

Real payment gateway and payouts, automated logistics, live mandi price ingestion, advanced AI forecasting, voice interfaces, image-based grading, native apps, microservices and multi-region scaling. Build only after the relevant need, data, compliance and operating model are validated. An optional sample price dataset may be used for demonstrations but must be labeled synthetic or dated and sourced.

## 5. Technical architecture

Use a modular monolith and a single PostgreSQL database for the MVP. Do not introduce Kafka, Kubernetes, Redis, distributed services, or AI infrastructure just to appear scalable.

| Layer | Default choice |
|---|---|
| Backend | Java 21 LTS, compatible stable Spring Boot, Maven Wrapper |
| Backend libraries | Spring Web, Data JPA, Validation, Security, Actuator, Flyway, PostgreSQL driver |
| Frontend | React + TypeScript + Vite, Tailwind CSS, React Router, TanStack Query where useful |
| Database | PostgreSQL, version pinned in Docker Compose; migrations via Flyway |
| API | REST JSON, `/api/v1`, OpenAPI documentation |
| Testing | JUnit 5, Mockito, Spring integration tests with PostgreSQL/Testcontainers where available; Vitest and React Testing Library; Playwright for key journeys |
| Local runtime | Docker Compose for PostgreSQL; documented native or containerized backend and frontend startup |
| CI/CD | GitHub Actions build, lint and tests; deployment later |
| Production direction | Azure is the preferred candidate; no cloud account or spending required for MVP |

Choose mutually compatible stable versions available in the environment and pin them. Avoid experimental dependencies. Use npm with a committed lockfile unless an existing project has another package manager. Verify dependency resolution and document exact requirements.

### Suggested repository structure

```text
krushisetu/
  AGENTS.md
  README.md
  .gitignore
  .env.example
  compose.yaml
  .github/workflows/ci.yml
  backend/
    pom.xml
    mvnw / mvnw.cmd / .mvn/
    src/main/java/com/krushisetu/
      common/
      auth/
      user/
      farmer/
      catalog/
      harvest/
      community/
      order/
      fulfillment/
      settlement/
      admin/
    src/main/resources/db/migration/
    src/test/
  frontend/
    package.json
    src/
      app/
      features/
      components/
      lib/
      i18n/
      styles/
  docs/
    product/PRD.md
    research/ASSUMPTIONS.md
    architecture/ARCHITECTURE.md
    architecture/DATA_MODEL.md
    architecture/API.md
    architecture/decisions/
    testing/TEST_PLAN.md
    PROJECT_STATUS.md
```

Keep backend modules feature-oriented. Use controllers, services, repositories, DTOs and domain models within the relevant feature where appropriate. Do not expose JPA entities directly. Prefer explicit boundaries, constructor injection and understandable code over unnecessary abstraction.

## 6. Domain model and business invariants

Suggested entities: `User`, `Role`, `FarmerProfile`, `Farm`, `Product`, `HarvestLot`, `Community`, `PickupWindow`, `Offer`, `Order`, `OrderItem`, `Allocation`, `PaymentRecord`, `SettlementRecord`, `AuditEvent`. Introduce only entities needed for the current slice. Document cardinalities and ownership in the data model.

- Use UUIDs or a consistent documented identifier strategy. All timestamps are stored as UTC instants where appropriate; display in Asia/Kolkata. Use local dates for harvest dates and explicit time zones for ordering deadlines.
- Money: Java BigDecimal and PostgreSQL NUMERIC; INR with two-decimal display, explicit rounding; never floating point. Quantities: decimal with a documented precision, unit and permitted increment. Never aggregate kg and pieces together.
- Preserve immutable order-time price snapshots and itemized charges. Total = sum of item amounts + disclosed fees - explicit discounts. Farmer payout is separately calculated and auditable; do not conflate gross sales with net farm earnings.
- Validate positive quantities, valid dates, active offers, ownership and role permissions server-side. Do not allow reservations beyond the deadline or available lot stock.
- Inventory must be transactionally safe under concurrent reservations, including orders across offers backed by the same harvest lot. Use database constraints and row locking or equivalent atomic updates. Cancellation and expiry release reservations once, not repeatedly. Define transitions and reject invalid ones.
- Require idempotency for order creation and any payment/settlement mutations where retries are possible. Protect against duplicate records and double fulfillment.
- Track status separately for orders, fulfillment, payments and settlement. Example order states: RESERVED, CONFIRMED, CANCELLED, FULFILLED. Define permitted transitions and actor ownership before implementation. Mock payment is not real settlement and must be clearly labeled.
- Maintain an audit trail for sensitive actions; avoid recording passwords, tokens, full payment data or unnecessary personal information.
- Version the schema using Flyway; set Hibernate schema validation in non-test environments. Do not silently recreate or erase user data.

## 7. API conventions

Use resource-oriented URLs and consistent JSON DTOs. Document request/response examples, errors and authentication. Example initial endpoints (adapt to implementation):

```text
POST   /api/v1/auth/register
POST   /api/v1/auth/login
POST   /api/v1/auth/logout
GET    /api/v1/me
GET    /api/v1/products
GET    /api/v1/offers
GET    /api/v1/offers/{id}
POST   /api/v1/farmer/harvest-lots
GET    /api/v1/farmer/harvest-lots
POST   /api/v1/orders
GET    /api/v1/orders
GET    /api/v1/orders/{id}
POST   /api/v1/orders/{id}/cancel
GET    /api/v1/coordinator/demand
```

Use HTTP status codes correctly (400 invalid input, 401 unauthenticated, 403 forbidden, 404 missing resource, 409 stock/state conflict). Return consistent problem details, safe messages and field validation errors. Paginate potentially large lists. Do not rely on a client-supplied user ID for access control.

## 8. Security, privacy and regulatory readiness

- Use Spring Security with a documented authentication model. Prefer secure HttpOnly cookies with CSRF protection for browser sessions (same-origin via a dev proxy); if tokens are used, implement safe storage, expiry and revocation rather than persisting long-lived JWTs in localStorage. Explain the choice.
- Hash passwords with a supported adaptive encoder (e.g., BCrypt or Argon2). Enforce authorization on every protected operation, including object ownership. Prevent self-assignment of coordinator/admin roles.
- Configure CORS with explicit origins where required. Validate input, avoid mass assignment, add sensible rate limits or document their production requirements. Return generic authentication errors.
- Use environment variables for credentials; include only safe examples. Keep demo accounts and seed fixtures development-only. Do not collect Aadhaar, bank details, exact farm coordinates or identity documents unless a validated need and appropriate safeguards exist.
- Do not represent an unverified farm as certified organic or a visual inspection as food-safety verification.
- Before commercial launch, review applicable Maharashtra agricultural marketing rules, FSSAI requirements, privacy obligations, consumer protection, tax and payment regulations with qualified advisers. No real-money processing or production compliance claims in this MVP.

## 9. Frontend design and accessibility

Create a distinctive, professional agricultural product identity: deep green, warm neutral backgrounds, readable typography and restrained earth-tone accents. Use a consistent design system, not a generic admin template. Prioritize clear prices, availability, large touch targets, low bandwidth and mobile usability for farmers.

Initial screens: landing page; role-aware login/register; consumer marketplace and offer detail; farmer harvest dashboard; order history; coordinator demand dashboard. Implement loading, empty, error and success states. Navigation must reflect roles but backend enforcement remains mandatory. Forms must be keyboard accessible, labeled, validated and usable at narrow widths. Support Marathi and English text using translation keys; set appropriate language attributes. Avoid heavy animations and inaccessible color-only status indicators.

Every visible core action must work against the backend. Do not present static placeholders, fabricated metrics, or unimplemented integrations as functional features. Clearly mark demo-only features and disable unsupported actions.

## 10. Engineering quality and verification

- Keep code simple and consistent; avoid broad refactors unrelated to the task. Add migrations and tests with each domain change.
- Test happy paths, validation, unauthorized access, object ownership, concurrent inventory booking, cancellation/retry idempotency, deadlines and amount rounding as relevant.
- Run actual build/lint/test commands available in the repository. Record commands and results; distinguish passed, failed and not run. Do not report a successful test based only on code inspection.
- Target a reproducible local setup. Document prerequisites, environment variables, migration behavior, demo accounts, and startup commands in README.
- CI should use the pinned Java and Node versions; include backend and frontend checks. Do not require real cloud services or payment credentials for tests.
- Update `docs/PROJECT_STATUS.md` after each task with date, completed work, files changed, verification, blockers, assumptions, and the next milestone. Do not invent progress or percentage completion.

## 11. Research, pilot and investor preparation

Maintain an assumption register and distinguish secondary research, hypotheses, interviews and actual pilot results. Suggested research areas: existing agricultural channels, Maharashtra-specific constraints, competitor features, farmer willingness, consumer demand, pickup economics, quality disputes, logistics and legal readiness. Record source URLs, publication dates and limitations for external claims; do not invent references.

Track the following pilot metrics when genuine data exists: farmer net realization (after comparable farmer-borne costs), consumer savings against comparable local retail purchases, unsold/spoiled quantity, fulfillment rate, on-time pickup, repeat purchase rate, payout time and contribution margin after variable costs. Demo targets (15% farmer improvement, 10% consumer savings, 95% fulfillment, positive contribution margin) are hypotheses only, not achieved results.

Investor deliverables later: validated PRD, working MVP and demo script, pilot results, competitor differentiation, bottom-up market sizing, unit economics, risk register, business model, funding use plan and pitch deck. No claims of funding or confirmed launch until verified.

## 12. Implementation roadmap

| Milestone | Deliverables and exit criteria |
|---|---|
| M0 — Foundation | Repository scaffold, research assumptions, initial PRD/architecture, Compose PostgreSQL, Spring Boot health endpoint, React shell, Flyway baseline, setup instructions, basic checks |
| M1 — Identity | Registration/login/logout, role enforcement, farmer and consumer profiles, security tests |
| M2 — Supply | Products, harvest lots and community offers with validation and ownership, connected farmer/consumer screens |
| M3 — Demand | Reservations, inventory concurrency safeguards, order history/cancellation, community aggregation, tests |
| M4 — Fulfillment | Coordinator workflow, pickup status, manual/mock payment and settlement records, audited operations |
| M5 — Demo readiness | Marathi/English, responsive polish, seeded demo data, core E2E tests, reproducible startup, demo script |
| M6 — Pilot and funding readiness | Field validation, measured outcomes, operational and regulatory review, investor materials; commercial launch only after readiness and funding decision |

## 13. First Codex task: implement M0 now

When starting from an empty repository, implement the following working foundation rather than only generating a plan:

1. Inspect available Java, Maven, Node, npm, Docker and Git tooling. Identify actual constraints and choose compatible dependency versions.
2. Create the repository structure, README, `.gitignore`, `.env.example`, and Compose configuration for PostgreSQL. Use local-only development defaults and a health check.
3. Scaffold Java 21 Spring Boot with a Maven wrapper, PostgreSQL configuration, Flyway, Actuator health endpoint, validation and a basic smoke test. Configure credentials via environment variables. Create a meaningful baseline migration for the first agreed schema or a documented baseline without speculative tables. Do not expose unnecessary Actuator endpoints.
4. Scaffold React + TypeScript + Vite, configure Tailwind and a same-origin development API proxy, and build a mobile-friendly KrushiSetu landing page and layout. Add a real backend health indicator using `/actuator/health` through the proxy; provide offline/error feedback. No fake live agricultural metrics.
5. Create initial product and architecture docs, a research assumption register, and the status log. Clearly label the product choice as provisional.
6. Add CI and run feasible backend/frontend checks. If Docker, package downloads or other prerequisites are unavailable, report exactly what could not be run and how the user can verify it locally.
7. Finish with a concise implementation report: changes, commands to run locally, actual check results, limitations, and next milestone (M1). Do not automatically begin all later milestones in the same task.

**Definition of done for M0:** a reproducible repository foundation with documented local startup, a backend health endpoint, a frontend that can query it, version-controlled schema setup, initial project documentation, and honest verification results. When the environment prevents full verification, mark M0 partially complete instead of claiming success.

## 14. Standing instruction for future tasks

Continue from the status log and current repository state. Implement one coherent milestone or requested vertical slice at a time, verify it, and keep the user informed of important decisions made without explicit guidance. The product must remain farmer-centric, evidence-driven, commercially sustainable and understandable to its engineering team.
