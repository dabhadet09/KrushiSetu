CREATE TABLE accounts (
    id UUID PRIMARY KEY,
    email VARCHAR(254) NOT NULL UNIQUE,
    password_hash VARCHAR(60) NOT NULL,
    role VARCHAR(20) NOT NULL CHECK (role IN ('FARMER', 'CONSUMER')),
    display_name VARCHAR(100) NOT NULL,
    farm_name VARCHAR(100),
    locality VARCHAR(100)
);
