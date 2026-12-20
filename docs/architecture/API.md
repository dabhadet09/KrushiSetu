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
| GET `/api/v1/farmer/harvest-lots?page=0` | Paginated private lots owned by the signed-in farmer, with active reserved quantity across the lot's offers. |
| POST `/api/v1/farmer/harvest-lots` | Create a private lot; farmer session and CSRF required. |
| POST `/api/v1/coordinator/harvest-lots/{id}/review` | Record a coordinator's review of a shared lot; requires coordinator session and CSRF. |
| GET `/api/v1/coordinator/harvest-lots?page=0` | List lots reviewed by the current coordinator. |
| POST `/api/v1/coordinator/offers` | Publish an informational offer for a lot reviewed by the current coordinator. |
| GET `/api/v1/offers?page=0` | Public list of offers whose order deadline has not passed. |
| GET `/api/v1/offers/{id}` | Public details for an offer whose order deadline has not passed. |
| POST `/api/v1/orders` | Consumer-only reservation. Requires CSRF and an `Idempotency-Key` UUID header. |
| GET `/api/v1/orders?page=0` | Paginated current consumer's reservations. |
| GET `/api/v1/orders/{id}` | Details of a reservation owned by the current consumer. |
| POST `/api/v1/orders/{id}/cancel` | Cancel the current consumer's reservation before its deadline; requires CSRF. |
| GET `/api/v1/coordinator/demand?page=0` | Current coordinator's active reserved demand grouped by community, product, unit, pickup location and order/pickup window. |

Pages return `{ "content": [...], "page": 0, "last": true, "totalElements": 0 }` with at most 25 items; the grouped coordinator demand slice omits `totalElements`. To create a lot, send JSON such as `{"productId":"a3000000-0000-4000-8000-000000000001","quantity":"12.125","unit":"KG","harvestDate":"2099-01-01","grade":"A","pricePerUnit":"25.50"}`. Quantity is positive with at most three decimal places for KG; PIECE requires whole numbers. Prices are positive INR per unit with at most two decimals. Use strings for exact decimal input; responses return decimal values as strings. Harvest dates are local dates and may not be earlier than the current date in Asia/Kolkata. Grades are farmer-reported, not verified certifications.

An offer request contains `lotId`, exact decimal `quantity` as a string, `community`, `pickupLocation`, and ISO-8601 instants `orderDeadline`, `pickupStart`, `pickupEnd`. The deadline must be in the future; pickup must begin after the deadline and end after it begins. A coordinator can publish only lots they reviewed. Creation locks the lot and limits the sum of all offer quantities to its quantity. Public responses include an indicative `availableQuantity` and farmer display name, not email. Review records an operator action, not identity verification or certification.

To reserve, submit e.g. `{"offerId":"<offer UUID>","quantity":"1.005"}` with a unique UUID `Idempotency-Key`. One reservation refers to one offer. The same consumer and key with the same offer and numerically equal quantity return the original reservation (200), even after cancellation; a different payload returns 409. A new reservation returns 201. Failed requests do not reserve a key. The browser keeps an uncertain attempt's key in session storage for a retry in the same tab; if the tab is lost, inspect order history before attempting again. Distinct keys are distinct requests and can create multiple reservations.

The backend locks the consumer and offer, checks the deadline and available quantity, and stores immutable order-time product, price, quantity, community and pickup snapshots. Subtotal is quantity × price rounded half-up to two INR decimals; fees and discounts are zero, and a total below ₹0.01 is rejected. Reservation status is `RESERVED` or `CANCELLED`; no payment or fulfillment status is implied. Cancellation before the deadline is idempotent and releases the reservation once. After the deadline it returns 409; existing reservations remain reserved for a future fulfillment workflow. A different consumer's order returns 404. Availability shown in a listing is indicative until the server confirms the reservation.

Invalid input returns 400, missing authentication 401, insufficient permissions or CSRF failure 403 (an anonymous CSRF failure can be 401), missing lots/offers/orders 404, and duplicate email, reused key with different input, deadline or unavailable quantity 409. Passwords and password hashes are never returned. No real payment or settlement is performed.
