-- Phase 3 Schema: Payment Management & Payment Receipts

ALTER TABLE shops
    ADD COLUMN receipt_prefix VARCHAR(20) NOT NULL DEFAULT 'NAW-RCP',
    ADD COLUMN next_receipt_seq BIGINT NOT NULL DEFAULT 1;

CREATE TABLE payments (
    id                  BIGSERIAL PRIMARY KEY,
    shop_id             BIGINT NOT NULL REFERENCES shops(id) ON DELETE RESTRICT,
    invoice_id          BIGINT NOT NULL REFERENCES invoices(id) ON DELETE RESTRICT,
    customer_id         BIGINT NOT NULL REFERENCES customers(id) ON DELETE RESTRICT,
    payment_number      VARCHAR(40) NOT NULL,
    payment_date        DATE NOT NULL,
    payment_type        VARCHAR(20) NOT NULL,
    payment_mode        VARCHAR(30) NOT NULL,
    amount              NUMERIC(12, 2) NOT NULL,
    reference_number    VARCHAR(100),
    notes               TEXT,
    whatsapp_sent_at    TIMESTAMPTZ,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_payment_shop_number UNIQUE (shop_id, payment_number),
    CONSTRAINT chk_payment_type CHECK (payment_type IN ('ADVANCE', 'PARTIAL', 'FINAL')),
    CONSTRAINT chk_payment_mode CHECK (payment_mode IN ('CASH', 'UPI', 'BANK_TRANSFER', 'OTHER')),
    CONSTRAINT chk_payment_amount_positive CHECK (amount > 0)
);

CREATE INDEX idx_payments_shop_id ON payments(shop_id);
CREATE INDEX idx_payments_invoice_id ON payments(invoice_id);
CREATE INDEX idx_payments_customer_id ON payments(customer_id);
CREATE INDEX idx_payments_shop_date ON payments(shop_id, payment_date);
CREATE UNIQUE INDEX uq_payment_shop_ref_nonempty
    ON payments(shop_id, reference_number)
    WHERE reference_number IS NOT NULL AND reference_number <> '';

CREATE TABLE payment_receipts (
    id                  BIGSERIAL PRIMARY KEY,
    shop_id             BIGINT NOT NULL REFERENCES shops(id) ON DELETE RESTRICT,
    payment_id          BIGINT NOT NULL UNIQUE REFERENCES payments(id) ON DELETE RESTRICT,
    receipt_number      VARCHAR(40) NOT NULL,
    issued_at           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    pdf_path            VARCHAR(500),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_receipt_shop_number UNIQUE (shop_id, receipt_number)
);

CREATE INDEX idx_receipts_shop_id ON payment_receipts(shop_id);
