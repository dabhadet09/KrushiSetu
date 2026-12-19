# Data model

M0 has no application tables. Flyway maintains its schema history and records the baseline migration. Future migrations will introduce only entities needed for each slice; ownership, constraints, money precision, inventory locking and state transitions must be documented with their implementation.
