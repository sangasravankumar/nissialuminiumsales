-- Phase 5 Schema: Customer Service Ratings & Feedback

CREATE TABLE customer_feedbacks (
    id                      BIGSERIAL PRIMARY KEY,
    shop_id                 BIGINT NOT NULL REFERENCES shops(id) ON DELETE RESTRICT,
    customer_id             BIGINT NOT NULL REFERENCES customers(id) ON DELETE RESTRICT,
    invoice_id              BIGINT NOT NULL UNIQUE REFERENCES invoices(id) ON DELETE RESTRICT,
    overall_rating          INTEGER NOT NULL CHECK (overall_rating BETWEEN 1 AND 5),
    service_quality         INTEGER NOT NULL CHECK (service_quality BETWEEN 1 AND 5),
    work_quality            INTEGER NOT NULL CHECK (work_quality BETWEEN 1 AND 5),
    timeliness              INTEGER NOT NULL CHECK (timeliness BETWEEN 1 AND 5),
    comments                TEXT,
    resubmission_allowed    BOOLEAN NOT NULL DEFAULT FALSE,
    submitted_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_feedback_shop_id ON customer_feedbacks(shop_id);
CREATE INDEX idx_feedback_customer_id ON customer_feedbacks(customer_id);
