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
| GET `/api/v1/products?page=0` | Public, paginated starter produce catalog. These categories do not represent live offers. |
| GET `/api/v1/farmer/harvest-lots?page=0` | Paginated private lots owned by the signed-in farmer. |
| POST `/api/v1/farmer/harvest-lots` | Create a private lot; farmer session and CSRF required. |
| POST `/api/v1/coordinator/harvest-lots/{id}/review` | Record a coordinator's review of a shared lot; requires coordinator session and CSRF. |
| GET `/api/v1/coordinator/harvest-lots?page=0` | List lots reviewed by the current coordinator. |
| POST `/api/v1/coordinator/offers` | Publish an informational offer for a lot reviewed by the current coordinator. |
| GET `/api/v1/offers?page=0` | Public list of offers whose order deadline has not passed. |
| GET `/api/v1/offers/{id}` | Public details for an offer whose order deadline has not passed. |

Pages return `{ "content": [...], "page": 0, "last": true, "totalElements": 0 }` with at most 25 items. To create a lot, send JSON such as `{"productId":"a3000000-0000-4000-8000-000000000001","quantity":"12.125","unit":"KG","harvestDate":"2099-01-01","grade":"A","pricePerUnit":"25.50"}`. Quantity is positive with at most three decimal places for KG; PIECE requires whole numbers. Prices are positive INR per unit with at most two decimals. Use strings for exact decimal input; responses return decimal values as strings. Harvest dates are local dates and may not be earlier than the current date in Asia/Kolkata. Grades are farmer-reported, not verified certifications.

An offer request contains `lotId`, exact decimal `quantity` as a string, `community`, `pickupLocation`, and ISO-8601 instants `orderDeadline`, `pickupStart`, `pickupEnd`. The deadline must be in the future; pickup must begin after the deadline and end after it begins. A coordinator can publish only lots they reviewed. Creation locks the lot and limits the sum of all offer quantities to its quantity. This is not reservation inventory: orders do not exist yet, and there is no cancellation or quantity release. Public responses include farmer display name, not email. Review records an operator action, not identity verification or certification.

Invalid input returns 400, missing authentication 401, insufficient permissions or CSRF failure 403 (an anonymous CSRF failure can be 401), missing lots/offers 404, and duplicate email or overallocated quantity 409. Passwords and password hashes are never returned. Orders are not implemented.
