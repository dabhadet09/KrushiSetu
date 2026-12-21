# Local development demo

This demo is synthetic. It has no real farmers, orders, money transfers or production credentials. Use a fresh, isolated database on your own computer. The seed creates three local-only accounts with the password `local-demo-only`; never expose this environment publicly or reuse that password. It directly creates a coordinator role, which is only appropriate in a disposable local database.

## Prepare a fresh demo (Windows PowerShell)

Prerequisites: Docker Desktop, Java 21 JDK, Node.js 22 or newer and npm. Run these commands from the repository root:

```powershell
docker compose up -d --wait
docker compose exec db createdb -U krushisetu krushisetu_demo_first
cd backend
$env:DATABASE_URL = 'jdbc:postgresql://localhost:5432/krushisetu_demo_first'
.\mvnw.cmd spring-boot:run
```

Keep the backend terminal open. Once it reports it has started, open a second terminal at the repository root:

```powershell
$env:KRUSHI_DEMO_DATABASE = 'krushisetu_demo_first'
node scripts/seed-demo.mjs
cd frontend
npm ci
npm run dev
```

Open the local address printed by Vite. The seed checks that the named database matches `krushisetu_demo_*`, that Flyway V6 has succeeded, and that the accounts table is empty. It refuses to run again against a populated database and never deletes data. If the name already exists, choose a **new** demo database name in both terminals rather than deleting an existing database. The backend must use that same name; the script cannot verify which database a separately running backend uses.

## Walk through the demo

1. Switch the language selector between English and मराठी. Public pages, account forms and role-specific workspaces offer English and Marathi text. The translations remain provisional until reviewed by Marathi speakers. Names and other data entered by users remain as entered.
2. Sign in as `demo-consumer@krushisetu.invalid` with `local-demo-only`. Find the synthetic tomato offer, reserve 1 kg, then check **Your reservations**. Cancel it before the deadline to demonstrate that inventory becomes available again. Sign out.
3. Sign in as `demo-farmer@krushisetu.invalid` and review the demo harvest lot. Sign out, then sign in as `demo-coordinator@krushisetu.invalid` to see the reviewed lot, demand and pickup workspace. The seeded offer's order deadline is two days after seeding, so the pickup actions are intentionally unavailable until the deadline and pickup window arrive. To demonstrate demand, leave a consumer reservation active.
4. Mock payment and settlement records only simulate the workflow. They neither collect nor transfer money; the settlement amount is entered by the coordinator and is not verified farmer earnings.

The development interface is not ready for real users, financial data or production deployment. Stop the frontend and backend with Ctrl+C. Stop the database with `docker compose stop`; it preserves the data volume.

## Browser check

With the backend still running against the seeded demo database, stop any frontend using port 5173, then in the frontend directory run:

```powershell
npx playwright install chromium
$env:KRUSHI_DEMO_DATABASE = 'krushisetu_demo_first'
npm run test:e2e
```

The tests start their own Vite server and exercise the synthetic farmer, consumer and coordinator accounts through lot creation, offer publication, reservation, pickup, mock payment and mock settlement. They switch languages, check keyboard access and form labels, and check narrow and desktop widths. To simulate time passing, the test updates the timestamps of its own synthetic order directly in the named disposable database. It checks for the named demo community before making changes, but cannot independently inspect the backend's database connection. Ensure the backend is pointing at the matching disposable database. Browser tests create synthetic lots, offers, orders and mock records, including cancelled and fulfilled demo orders; they must not be run on real data. On machines with an existing Chromium binary, set `PLAYWRIGHT_CHROMIUM_EXECUTABLE` to its path to use it instead of downloading Chromium.
