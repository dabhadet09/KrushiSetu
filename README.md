# KrushiSetu (कृषीसेतु)

KrushiSetu is an early-stage concept for connecting farmers and communities through advance produce reservations. The product and pilot location are hypotheses, not evidence of customers or impact. The current milestone is a foundation, not a working marketplace.

## Prerequisites

Java 21 JDK (including `javac`), Node.js 22 or newer, npm, and Docker with Compose. Maven 3.9.9 is downloaded and checksum-verified by the wrapper. PostgreSQL 16.8 runs locally via Compose. The example passwords are for local development only. In networks that require an HTTP proxy, configure Maven's standard user-level `settings.xml` proxy; Java/Maven may not automatically use shell proxy variables.

## Run locally

1. From the repository root, run `docker compose up -d --wait`. This creates a persistent database volume and binds PostgreSQL to localhost only. Optional: copy `.env.example` to `.env` and set local credentials. If changed, export `POSTGRES_USER` and `POSTGRES_PASSWORD` for the backend too; set `DATABASE_URL` if the database name or host differs.
2. In `backend`, run `./mvnw spring-boot:run` (Windows: `mvnw.cmd spring-boot:run`). Flyway runs migrations on startup; Hibernate validates the schema. Backend listens on port 8084.
3. In `frontend`, run `npm ci` then `npm run dev`. Open the address printed by Vite. Its development proxy forwards `/actuator` and `/api` to the backend. The landing page reports actual backend health; the UI contains no ordering or account functionality yet.

Stop application processes with Ctrl+C and stop the database with `docker compose stop`. Do not remove the database volume unless you intend to erase local data.

## Checks

Run `./mvnw test` in `backend`, and `npm test` plus `npm run build` in `frontend`. The backend smoke tests use H2 and do not replace PostgreSQL migration or integration testing. Use `curl http://localhost:8084/actuator/health` to check a running backend. The health endpoint reports database availability without exposing details. Only that endpoint is public; authentication and authorization are future work.

See [project status](docs/PROJECT_STATUS.md), [product brief](docs/product/PRD.md), [architecture](docs/architecture/ARCHITECTURE.md), and [assumptions](docs/research/ASSUMPTIONS.md).
