CREATE TABLE products (
    id UUID PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE
);
CREATE TABLE harvest_lots (
    id UUID PRIMARY KEY,
    farmer_id UUID NOT NULL REFERENCES accounts(id),
    product_id UUID NOT NULL REFERENCES products(id),
    quantity NUMERIC(12,3) NOT NULL CHECK (quantity > 0),
    unit VARCHAR(10) NOT NULL CHECK (unit IN ('KG', 'PIECE')),
    harvest_date DATE NOT NULL,
    grade VARCHAR(16) NOT NULL CHECK (grade IN ('A', 'B', 'C', 'UNSPECIFIED')),
    price_per_unit NUMERIC(11,2) NOT NULL CHECK (price_per_unit > 0),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    CHECK (unit <> 'PIECE' OR quantity = trunc(quantity))
);
CREATE INDEX harvest_lots_farmer_idx ON harvest_lots (farmer_id, created_at DESC);
-- Starter catalog names only. These do not represent real inventory or offers.
INSERT INTO products (id, name) VALUES
 ('a3000000-0000-4000-8000-000000000001', 'Tomato'),
 ('a3000000-0000-4000-8000-000000000002', 'Onion'),
 ('a3000000-0000-4000-8000-000000000003', 'Potato'),
 ('a3000000-0000-4000-8000-000000000004', 'Spinach'),
 ('a3000000-0000-4000-8000-000000000005', 'Cauliflower');
