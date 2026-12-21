# Render deployment preparation

This configuration prepares a **public development demo**, not a production marketplace. The application collects account details and does not yet have email verification, password recovery, rate limiting, an audited administrator workflow or a production security review. Use fictional details and a unique password; do not use real farmer/customer data or real payments. Mock settlements do not transfer money.

## What the package contains

- `Dockerfile` builds the React frontend and includes it in the Spring Boot jar. The backend serves the frontend and `/api/v1` from the same origin, preserving session cookies and CSRF handling.
- `render.yaml` proposes a free web service and free PostgreSQL 16 database with no external database IP allowlist. Render supplies the database host, port, name, username and password to the web service. The app uses Render's `PORT` and sets secure session cookies.
- Flyway creates the schema and starter product categories on first startup. **No demo accounts, coordinator, harvest lots or offers are automatically created.** Role management is still manual and must be designed before a real pilot. The local demo seed script is for isolated local Docker databases only; do not run it against a public database.

The blueprint is syntactically checked but has not yet been validated by Render or deployed. Render plan availability, limits, database lifetime and pricing can change; review the actual dashboard before creating resources. Do not select a paid plan unless the owner explicitly approves the cost.

## Deploy when Render access is available

1. Push the reviewed deployment files to the GitHub repository's branch used for deployment.
2. In your Render account, choose **New → Blueprint**, connect `dabhadet09/KrushiSetu`, and select that branch. The account owner should complete the GitHub authorization and any Render terms themselves.
3. Review the generated `krushisetu-demo` web service and `krushisetu-demo-db` database. Confirm the region, both plans, any free-tier limits and the total cost. Stop if Render asks for a paid plan or unexpected permissions; do not expose PostgreSQL publicly.
4. Apply the blueprint. Render will build the container, create its database and start the app. Wait for the web service health check at `/actuator/health` to pass. The generated HTTPS URL in Render is the public demo URL.
5. Check the HTTPS landing page, frontend assets, product catalog, session registration and sign-in with fictional details. The public demo starts without offers, so publishing offers requires a separately approved coordinator-management process; the current manual local database promotion is not an appropriate production role-management solution.
6. Stop or delete resources only after confirming the owner's intent and any data-retention requirements. Data stored on a free database may expire according to Render's current policy.

Do not commit credentials or copy real database contents into the demo. Secure cookies require HTTPS; keep `SESSION_COOKIE_SECURE=true` on Render. Backups, retention, logging, monitoring, account recovery, abuse controls and a security/privacy review must be addressed before a pilot.
