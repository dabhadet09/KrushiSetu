# Test plan

Backend tests exercise health, identity security, lot validation and ownership, offer review, reservations, retry idempotency, price rounding, order ownership, deadlines and repeated cancellation using H2. Frontend tests exercise health, account, lot and offer flows, reservation retry and cancellation with mocked API responses. Separate PostgreSQL-backed smoke checks cover migrations, real HTTP sessions, concurrent duplicate retries, competing customers, multiple offers against one lot, demand grouping and repeated cancellation. H2 tests do not verify PostgreSQL locking or migrations. Fulfillment tests cover role and ownership checks, state transitions, retry keys, mock record sequencing, farmer isolation and committed stock. Full browser end-to-end and accessibility tests remain future work. CI runs without external credentials.

## PostgreSQL reservation smoke (isolated local database only)

`scripts/reservations-smoke.mjs` creates synthetic users, lots, offers and orders and promotes one synthetic account to coordinator directly in the database. It does not delete these records. Never use it with real user data. With the default Compose database credentials, create a dedicated database, start a separate backend connected to it on port 8086, and run the script from the repository root. For example, in Windows PowerShell:

```powershell
docker compose up -d --wait
docker compose exec db createdb -U krushisetu krushisetu_smoke_orders
cd backend
$env:DATABASE_URL = 'jdbc:postgresql://localhost:5432/krushisetu_smoke_orders'
$env:SERVER_PORT = '8086'
.\mvnw.cmd spring-boot:run
```

Leave that backend running and open a second PowerShell window in the repository root:

```powershell
$env:KRUSHI_SMOKE_DISPOSABLE_DATABASE = 'krushisetu_smoke_orders'
node scripts/reservations-smoke.mjs
```

If the dedicated database already exists, don't recreate or erase it; use it only if its contents are disposable, or choose a fresh `krushisetu_smoke_*` name and update both variables. This script assumes the default Compose database user `krushisetu`. The operator must ensure that the backend on port 8086 points to the same disposable database named in the script environment variable; the script cannot independently verify the backend's connection string.

## PostgreSQL fulfillment smoke (isolated local database only)

`scripts/fulfillment-smoke.mjs` creates synthetic users, lots, offers and orders, promotes two synthetic coordinators and adjusts the synthetic order's times to simulate pickup. It leaves these records in place. Use the same isolated-database startup procedure above, with a fresh `krushisetu_smoke_*` database and a separate backend on port 8086, then run:

```powershell
$env:KRUSHI_SMOKE_DISPOSABLE_DATABASE = 'krushisetu_smoke_fulfillment'
node scripts/fulfillment-smoke.mjs
```

The backend must point to the same disposable database named in the environment variable; the script cannot independently verify its connection. Never use this test with real user data.

## Demo browser journey

The Playwright test in `frontend/e2e/demo.spec.cjs` uses Chromium, the real backend and a synthetic PostgreSQL database. It checks English/Marathi switching, consumer reservation and cancellation, farmer lot creation, coordinator review and offer publication, pickup and mock payment/settlement, farmer settlement history, keyboard navigation, form labels, and overflow at 320px, 375px and desktop width. CI pins the browser job to Ubuntu 24.04 for Playwright compatibility, creates a fresh `krushisetu_demo_ci` database, seeds it and runs this test; see `docs/demo/LOCAL_DEMO.md` for local setup. The test checks for the unique demo community but cannot independently verify the backend database URL. It creates synthetic records and directly updates its own test order timestamps to simulate time passing, so run it only against a matching isolated demo database. Automated checks are not a complete accessibility audit; native-speaker review and broader device testing remain outstanding.

## Deployment package

CI builds the same-origin container from the repository Dockerfile. Backend tests verify that the frontend paths are public while unrelated protected endpoints and static mutations remain restricted. Locally, a proxy-aware test build was started against an isolated PostgreSQL database and all three browser journeys passed against the container's single HTTP origin. The real Render blueprint, HTTPS/cookie behavior behind Render's proxy, resource limits, and hosted accessibility still require verification on Render before the public URL can be reported.
