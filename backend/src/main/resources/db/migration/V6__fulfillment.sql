ALTER TABLE reservation_orders ADD COLUMN fulfillment_status VARCHAR(24) NOT NULL DEFAULT 'NOT_STARTED';
ALTER TABLE reservation_orders ADD CONSTRAINT reservation_fulfillment_status_check CHECK (fulfillment_status IN ('NOT_STARTED', 'READY_FOR_PICKUP', 'PICKED_UP'));
CREATE TABLE mock_payment_records (
    id UUID PRIMARY KEY,
    order_id UUID NOT NULL UNIQUE REFERENCES reservation_orders(id),
    coordinator_id UUID NOT NULL REFERENCES accounts(id),
    idempotency_key UUID NOT NULL,
    amount NUMERIC(20,2) NOT NULL CHECK (amount > 0),
    recorded_at TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT mock_payment_coordinator_key UNIQUE (coordinator_id, idempotency_key)
);
CREATE TABLE mock_settlement_records (
    id UUID PRIMARY KEY,
    order_id UUID NOT NULL UNIQUE REFERENCES reservation_orders(id),
    coordinator_id UUID NOT NULL REFERENCES accounts(id),
    idempotency_key UUID NOT NULL,
    payout_amount NUMERIC(20,2) NOT NULL CHECK (payout_amount > 0),
    recorded_at TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT mock_settlement_coordinator_key UNIQUE (coordinator_id, idempotency_key)
);
