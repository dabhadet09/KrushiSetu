# Data model

Flyway migration V2 creates `accounts`: UUID primary key, unique normalized email, BCrypt password hash, role, display name, optional farmer farm name, and optional town or village. A user owns exactly one account/profile; profile updates identify it from the session, not a client-supplied ID. Registration allows only FARMER and CONSUMER. Flyway maintains schema history; Hibernate validates schema on normal startup.

Future migrations will introduce only entities needed for each slice; ownership, constraints, money precision, inventory locking and state transitions must be documented with their implementation.
