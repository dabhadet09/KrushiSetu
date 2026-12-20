# Data model

Flyway migration V2 creates `accounts`: UUID primary key, unique normalized email, BCrypt password hash, role, display name, optional farmer farm name, and optional town or village. A user owns exactly one account/profile; profile updates identify it from the session, not a client-supplied ID. Registration allows only FARMER and CONSUMER. Flyway maintains schema history; Hibernate validates schema on normal startup.

V3 adds `products` and `harvest_lots`. A product may have many lots; a farmer account owns many lots, and each lot has exactly one product and one owner. Prices use `NUMERIC(11,2)` INR per unit, quantities use `NUMERIC(12,3)` (KG increments of 0.001; PIECE whole units), dates are local dates and creation times are UTC instants. The database enforces positive amounts and whole pieces; API validation enforces precision and the Asia/Kolkata date rule. Products are starter categories, not stock data.

V4 adds the coordinator role, a reviewer reference on lots, `community_offers` and `supply_audit_events`. A coordinator reviews a shared lot before creating offers; each offer has one lot and one coordinator, a community and pickup window. A pessimistic lot lock serializes creation, so total offer quantities cannot exceed the recorded lot quantity. Allocated quantity is not released, including after expiry, because cancellation and fulfillment are not implemented. Review and publication are audited with actor, action, subject ID and time. This record does not verify farmer identity or food safety. Manual role assignment is a development-only gap.

Future migrations must document ownership, inventory locking and state transitions. M3 must protect inventory across multiple offers before any reservations are accepted.
