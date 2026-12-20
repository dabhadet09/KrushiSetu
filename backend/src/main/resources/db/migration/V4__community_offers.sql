ALTER TABLE accounts DROP CONSTRAINT accounts_role_check;
ALTER TABLE accounts ADD CONSTRAINT accounts_role_check CHECK (role IN ('FARMER', 'CONSUMER', 'COORDINATOR'));
ALTER TABLE harvest_lots ADD COLUMN reviewed_by UUID REFERENCES accounts(id);
ALTER TABLE harvest_lots ADD COLUMN reviewed_at TIMESTAMP WITH TIME ZONE;
CREATE TABLE community_offers (
    id UUID PRIMARY KEY,
    lot_id UUID NOT NULL REFERENCES harvest_lots(id),
    coordinator_id UUID NOT NULL REFERENCES accounts(id),
    quantity NUMERIC(12,3) NOT NULL CHECK (quantity > 0),
    community VARCHAR(100) NOT NULL,
    pickup_location VARCHAR(200) NOT NULL,
    order_deadline TIMESTAMP WITH TIME ZONE NOT NULL,
    pickup_start TIMESTAMP WITH TIME ZONE NOT NULL,
    pickup_end TIMESTAMP WITH TIME ZONE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    CHECK (pickup_start > order_deadline AND pickup_end > pickup_start)
);
CREATE INDEX offers_lot_idx ON community_offers (lot_id, order_deadline);
CREATE INDEX offers_deadline_idx ON community_offers (order_deadline);
CREATE TABLE supply_audit_events (
    id UUID PRIMARY KEY,
    actor_id UUID NOT NULL REFERENCES accounts(id),
    action VARCHAR(30) NOT NULL,
    subject_id UUID NOT NULL,
    occurred_at TIMESTAMP WITH TIME ZONE NOT NULL
);
