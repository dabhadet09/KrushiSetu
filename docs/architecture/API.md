# API

`GET /actuator/health` returns `{"status":"UP"}` when the service and its health contributors are healthy. Details are suppressed.

All browser calls use the same origin. Fetch `GET /api/v1/auth/csrf` to receive `token` and `headerName`, then include that token in the named header for each POST or PUT. The session cookie must be retained. Fetch a new token after login and after logout.

| Method and path | Purpose |
| --- | --- |
| POST `/api/v1/auth/register` | JSON `email`, `password` (10–72 characters and at most 72 UTF-8 bytes), `displayName`, `role` (`FARMER` or `CONSUMER`); returns 201 profile. |
| POST `/api/v1/auth/login` | JSON `email` and `password`; starts a session and returns the profile. |
| POST `/api/v1/auth/logout` | Invalidates the session; returns 204. |
| GET `/api/v1/me` | Returns the authenticated account profile. |
| PUT `/api/v1/me` | Updates `displayName`, optional `locality`, and farmer-only `farmName` for the current session. |
| GET `/api/v1/farmer/profile` | Returns the current profile for a farmer; consumers receive 403. |

Invalid input returns 400, missing authentication 401, insufficient permissions or CSRF failure 403 (an anonymous CSRF failure can be 401), and duplicate email 409. Passwords and password hashes are never returned. No other business endpoints are implemented yet.
