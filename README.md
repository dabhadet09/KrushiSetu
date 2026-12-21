# KrushiSetu (कृषीसेतु)

KrushiSetu is an early-stage concept for connecting farmers and communities through advance produce reservations. The product and pilot location are hypotheses, not evidence of customers or impact. The current application is a development marketplace for demonstrations, not a production service.

## Prerequisites

Java 21 JDK (including `javac`), Node.js 22 or newer, npm, and Docker with Compose. Maven 3.9.9 is downloaded and checksum-verified by the wrapper. PostgreSQL 16.8 runs locally via Compose. The example passwords are for local development only. In networks that require an HTTP proxy, configure Maven's standard user-level `settings.xml` proxy; Java/Maven may not automatically use shell proxy variables.

## Run locally

1. From the repository root, run `docker compose up -d --wait`. This creates a persistent database volume and binds PostgreSQL to localhost only. Optional: copy `.env.example` to `.env` and set local credentials. If changed, export `POSTGRES_USER` and `POSTGRES_PASSWORD` for the backend too; set `DATABASE_URL` if the database name or host differs.
2. In `backend`, run `./mvnw spring-boot:run` (Windows: `mvnw.cmd spring-boot:run`). Flyway runs migrations on startup; Hibernate validates the schema. Backend listens on port 8084.
3. In `frontend`, run `npm ci` then `npm run dev`. Open the address printed by Vite. Its development proxy forwards `/actuator` and `/api` to the backend. Use **Your account** to register as a farmer or consumer. Farmers can record private harvest lots and share their IDs with a coordinator. Consumers can reserve open community offers and cancel before the deadline. Coordinators can mark orders ready and picked up, then record mock payments and mock farmer settlements. These are development records only; no money moves. Categories are starter reference data, not live inventory.

Stop application processes with Ctrl+C and stop the database with `docker compose stop`. Do not remove the database volume unless you intend to erase local data.

## Checks

Run `./mvnw test` in `backend`, and `npm test` plus `npm run build` in `frontend`. Automated backend tests use H2 and do not replace PostgreSQL migration or integration testing. Use `curl http://localhost:8084/actuator/health` to check a running backend. The health endpoint reports database availability without exposing details. New accounts are stored in the local database. A separate, explicitly seeded development demo is available; no real payment integration is supplied.

Browser authentication uses a server-side session with an HttpOnly, SameSite=Lax cookie and CSRF tokens; logout invalidates the session. `SESSION_COOKIE_SECURE=false` is a local HTTP default. Set it to `true` behind HTTPS; do not expose this development setup publicly. Before any pilot or production use, add login and registration rate limiting, email ownership verification, password recovery, HTTPS, operational monitoring, a proper audited coordinator role-management process, and a security and privacy review. No identity verification or real-world farmer verification is implied by registration or by a lot review.

### Coordinator testing (local development only)

Coordinator privileges cannot be chosen during registration. There is no administrator role-management UI yet. For a local-only demonstration, register a separate consumer test account, sign out, and use the following command from the repository root after replacing the example email with that test account's email:

```powershell
docker compose exec db psql -U krushisetu -d krushisetu -c "UPDATE accounts SET role = 'COORDINATOR' WHERE email = 'your-test-email@example.com' AND role = 'CONSUMER';"
```

Sign back in as the test coordinator. Have a farmer share a lot ID; after reviewing the information outside the app, mark the lot reviewed and publish a development offer. A consumer test account can reserve it; the coordinator can see aggregated demand. This direct database change is only for an isolated development database; it is not an audited or appropriate production role-management process. No pre-created accounts or verified partners are provided.

See the [Render deployment preparation](deploy/RENDER.md) for a public development demo, and the [local demo guide](docs/demo/LOCAL_DEMO.md) for an isolated synthetic demo and browser test.

See [remaining roadmap](docs/ROADMAP.md), [project status](docs/PROJECT_STATUS.md), [product brief](docs/product/PRD.md), [architecture](docs/architecture/ARCHITECTURE.md), and [assumptions](docs/research/ASSUMPTIONS.md).
