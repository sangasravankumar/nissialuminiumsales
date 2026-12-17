-- Phase 1 Core Schema: Nissi Aluminium Works Sales & Business Management System

CREATE TABLE super_admins (
    id              BIGSERIAL PRIMARY KEY,
    name            VARCHAR(120) NOT NULL,
    email           VARCHAR(150) NOT NULL UNIQUE,
    mobile          VARCHAR(20) NOT NULL UNIQUE,
    password_hash   VARCHAR(255) NOT NULL,
    active          BOOLEAN NOT NULL DEFAULT TRUE,
    last_login_at   TIMESTAMPTZ,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE shops (
    id                  BIGSERIAL PRIMARY KEY,
    shop_code           VARCHAR(30) NOT NULL UNIQUE,
    shop_name           VARCHAR(160) NOT NULL,
    tagline             VARCHAR(160) NOT NULL DEFAULT 'Sales & Services',
    owner_name          VARCHAR(120) NOT NULL,
    mobile              VARCHAR(20) NOT NULL,
    email               VARCHAR(150),
    address             TEXT NOT NULL,
    logo_url            VARCHAR(500),
    quotation_prefix    VARCHAR(20) NOT NULL DEFAULT 'NAW-QUO',
    next_quotation_seq  BIGINT NOT NULL DEFAULT 1,
    active              BOOLEAN NOT NULL DEFAULT TRUE,
    created_by          BIGINT NOT NULL REFERENCES super_admins(id),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_shops_active ON shops(active);

CREATE TABLE shop_owners (
    id                      BIGSERIAL PRIMARY KEY,
    shop_id                 BIGINT NOT NULL REFERENCES shops(id) ON DELETE RESTRICT,
    full_name               VARCHAR(120) NOT NULL,
    mobile                  VARCHAR(20) NOT NULL UNIQUE,
    email                   VARCHAR(150),
    password_hash           VARCHAR(255) NOT NULL,
    must_change_password    BOOLEAN NOT NULL DEFAULT TRUE,
    active                  BOOLEAN NOT NULL DEFAULT TRUE,
    last_login_at           TIMESTAMPTZ,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_shop_owners_shop_id ON shop_owners(shop_id);

CREATE TABLE customers (
    id                  BIGSERIAL PRIMARY KEY,
    shop_id             BIGINT NOT NULL REFERENCES shops(id) ON DELETE RESTRICT,
    name                VARCHAR(140) NOT NULL,
    mobile              VARCHAR(20) NOT NULL,
    whatsapp_number     VARCHAR(20) NOT NULL,
    email               VARCHAR(150),
    address             TEXT,
    site_name           VARCHAR(180),
    notes               TEXT,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_customer_shop_mobile UNIQUE (shop_id, mobile)
);

CREATE INDEX idx_customers_shop_id ON customers(shop_id);
CREATE INDEX idx_customers_shop_name ON customers(shop_id, LOWER(name));
CREATE INDEX idx_customers_shop_whatsapp ON customers(shop_id, whatsapp_number);

CREATE TABLE quotations (
    id                          BIGSERIAL PRIMARY KEY,
    shop_id                     BIGINT NOT NULL REFERENCES shops(id) ON DELETE RESTRICT,
    customer_id                 BIGINT NOT NULL REFERENCES customers(id) ON DELETE RESTRICT,
    quotation_number            VARCHAR(40) NOT NULL,
    quotation_date              DATE NOT NULL,
    valid_until                 DATE,
    status                      VARCHAR(20) NOT NULL DEFAULT 'DRAFT',
    subtotal                    NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    discount_amount             NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    additional_charges          NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    grand_total                 NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    advance_expected            NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    terms_and_conditions        TEXT,
    notes                       TEXT,
    pdf_path                    VARCHAR(500),
    public_token                VARCHAR(100) NOT NULL UNIQUE,
    public_token_expires_at     TIMESTAMPTZ NOT NULL,
    whatsapp_sent_at            TIMESTAMPTZ,
    responded_at                TIMESTAMPTZ,
    rejection_reason            TEXT,
    created_at                  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at                  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_quotation_shop_number UNIQUE (shop_id, quotation_number),
    CONSTRAINT chk_quotation_status CHECK (status IN ('DRAFT', 'SENT', 'ACCEPTED', 'REJECTED', 'EXPIRED'))
);

CREATE INDEX idx_quotations_shop_id ON quotations(shop_id);
CREATE INDEX idx_quotations_shop_status ON quotations(shop_id, status);
CREATE INDEX idx_quotations_customer_id ON quotations(customer_id);
CREATE INDEX idx_quotations_shop_date ON quotations(shop_id, quotation_date);

CREATE TABLE quotation_items (
    id                  BIGSERIAL PRIMARY KEY,
    quotation_id        BIGINT NOT NULL REFERENCES quotations(id) ON DELETE CASCADE,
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

CREATE INDEX idx_quotation_items_quotation_id ON quotation_items(quotation_id);

CREATE TABLE quotation_item_measurements (
    id                  BIGSERIAL PRIMARY KEY,
    quotation_item_id   BIGINT NOT NULL REFERENCES quotation_items(id) ON DELETE CASCADE,
    sort_order          INTEGER NOT NULL DEFAULT 1,
    label               VARCHAR(100),
    width               NUMERIC(10, 2) NOT NULL,
    height              NUMERIC(10, 2) NOT NULL,
    pieces              INTEGER NOT NULL DEFAULT 1,
    area_or_qty         NUMERIC(10, 2) NOT NULL,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_qim_item_id ON quotation_item_measurements(quotation_item_id);

CREATE TABLE whatsapp_messages (
    id                  BIGSERIAL PRIMARY KEY,
    shop_id             BIGINT NOT NULL REFERENCES shops(id) ON DELETE RESTRICT,
    customer_id         BIGINT REFERENCES customers(id) ON DELETE SET NULL,
    reference_type      VARCHAR(40) NOT NULL,
    reference_id        BIGINT NOT NULL,
    recipient_number    VARCHAR(20) NOT NULL,
    message_body        TEXT NOT NULL,
    channel             VARCHAR(30) NOT NULL DEFAULT 'WA_LINK',
    status              VARCHAR(30) NOT NULL DEFAULT 'INITIATED',
    sent_at             TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_whatsapp_shop_ref ON whatsapp_messages(shop_id, reference_type, reference_id);

CREATE TABLE audit_logs (
    id              BIGSERIAL PRIMARY KEY,
    shop_id         BIGINT REFERENCES shops(id) ON DELETE SET NULL,
    actor_role      VARCHAR(30) NOT NULL,
    actor_id        BIGINT NOT NULL,
    action          VARCHAR(80) NOT NULL,
    entity_type     VARCHAR(60) NOT NULL,
    entity_id       BIGINT,
    details_json    TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_audit_logs_shop_id ON audit_logs(shop_id, created_at DESC);
