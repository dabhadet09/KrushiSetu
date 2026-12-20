CREATE TABLE reservation_orders (
    id UUID PRIMARY KEY,
    consumer_id UUID NOT NULL REFERENCES accounts(id),
    offer_id UUID NOT NULL REFERENCES community_offers(id),
    idempotency_key UUID NOT NULL,
    status VARCHAR(16) NOT NULL CHECK (status IN ('RESERVED', 'CANCELLED')),
    product_name VARCHAR(100) NOT NULL,
    farmer_name VARCHAR(100) NOT NULL,
    community VARCHAR(100) NOT NULL,
    pickup_location VARCHAR(200) NOT NULL,
    unit VARCHAR(10) NOT NULL CHECK (unit IN ('KG', 'PIECE')),
    quantity NUMERIC(12,3) NOT NULL CHECK (quantity > 0),
    price_per_unit NUMERIC(11,2) NOT NULL CHECK (price_per_unit > 0),
    subtotal NUMERIC(20,2) NOT NULL CHECK (subtotal > 0),
    fees NUMERIC(20,2) NOT NULL CHECK (fees >= 0),
    discount NUMERIC(20,2) NOT NULL CHECK (discount >= 0),
    total NUMERIC(20,2) NOT NULL CHECK (total >= 0 AND total = subtotal + fees - discount),
    order_deadline TIMESTAMP WITH TIME ZONE NOT NULL,
    pickup_start TIMESTAMP WITH TIME ZONE NOT NULL,
    pickup_end TIMESTAMP WITH TIME ZONE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    cancelled_at TIMESTAMP WITH TIME ZONE,
    CONSTRAINT reservation_consumer_key UNIQUE (consumer_id, idempotency_key),
    CHECK (unit <> 'PIECE' OR quantity = trunc(quantity)),
    CHECK ((status = 'CANCELLED') = (cancelled_at IS NOT NULL))
);
CREATE INDEX reservations_offer_status_idx ON reservation_orders (offer_id, status);
CREATE INDEX reservations_consumer_created_idx ON reservation_orders (consumer_id, created_at DESC);
