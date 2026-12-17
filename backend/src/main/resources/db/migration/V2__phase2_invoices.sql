-- Phase 2 Schema: Invoice Management for Nissi Aluminium Works

ALTER TABLE shops
    ADD COLUMN invoice_prefix VARCHAR(20) NOT NULL DEFAULT 'NAW-INV',
    ADD COLUMN next_invoice_seq BIGINT NOT NULL DEFAULT 1;

CREATE TABLE invoices (
    id                      BIGSERIAL PRIMARY KEY,
    shop_id                 BIGINT NOT NULL REFERENCES shops(id) ON DELETE RESTRICT,
    customer_id             BIGINT NOT NULL REFERENCES customers(id) ON DELETE RESTRICT,
    quotation_id            BIGINT NOT NULL UNIQUE REFERENCES quotations(id) ON DELETE RESTRICT,
    invoice_number          VARCHAR(40) NOT NULL,
    invoice_date            DATE NOT NULL,
    due_date                DATE,
    payment_status          VARCHAR(30) NOT NULL DEFAULT 'UNPAID',
    subtotal                NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    discount_amount         NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    additional_charges      NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    grand_total             NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    advance_payment         NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    amount_received         NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    remaining_balance       NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    work_completed          BOOLEAN NOT NULL DEFAULT FALSE,
    terms_and_conditions    TEXT,
    notes                   TEXT,
    pdf_path                VARCHAR(500),
    whatsapp_sent_at        TIMESTAMPTZ,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_invoice_shop_number UNIQUE (shop_id, invoice_number),
    CONSTRAINT chk_invoice_payment_status CHECK (payment_status IN ('UNPAID', 'PARTIALLY_PAID', 'FULLY_PAID'))
);

CREATE INDEX idx_invoices_shop_id ON invoices(shop_id);
CREATE INDEX idx_invoices_customer_id ON invoices(customer_id);
CREATE INDEX idx_invoices_shop_status ON invoices(shop_id, payment_status);
CREATE INDEX idx_invoices_shop_date ON invoices(shop_id, invoice_date);

CREATE TABLE invoice_items (
    id                  BIGSERIAL PRIMARY KEY,
    invoice_id          BIGINT NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
    serial_no           INTEGER NOT NULL,
    description         VARCHAR(255) NOT NULL,
    dimensions_label    VARCHAR(120),
    unit                VARCHAR(30) NOT NULL DEFAULT 'SFT',
    total_quantity      NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    rate                NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    calculated_amount   NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    final_amount        NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    is_manual_override  BOOLEAN NOT NULL DEFAULT FALSE,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_invoice_items_invoice_id ON invoice_items(invoice_id);

CREATE TABLE invoice_item_measurements (
    id                  BIGSERIAL PRIMARY KEY,
    invoice_item_id     BIGINT NOT NULL REFERENCES invoice_items(id) ON DELETE CASCADE,
    sort_order          INTEGER NOT NULL DEFAULT 1,
    label               VARCHAR(100),
    width               NUMERIC(10, 2) NOT NULL,
    height              NUMERIC(10, 2) NOT NULL,
    pieces              INTEGER NOT NULL DEFAULT 1,
    area_or_qty         NUMERIC(10, 2) NOT NULL,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_iim_item_id ON invoice_item_measurements(invoice_item_id);
