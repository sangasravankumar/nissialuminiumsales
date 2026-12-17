-- Phase 6+ Performance Optimization: Composite sort indexes + trigram search indexes

-- Composite indexes aligned with ORDER BY created_at DESC, id DESC / payment_date DESC, id DESC
CREATE INDEX IF NOT EXISTS idx_customers_shop_created_desc
    ON customers (shop_id, created_at DESC, id DESC);

CREATE INDEX IF NOT EXISTS idx_quotations_shop_created_desc
    ON quotations (shop_id, created_at DESC, id DESC);

CREATE INDEX IF NOT EXISTS idx_invoices_shop_created_desc
    ON invoices (shop_id, created_at DESC, id DESC);

CREATE INDEX IF NOT EXISTS idx_payments_shop_paydate_desc
    ON payments (shop_id, payment_date DESC, id DESC);

-- Partial index for fast outstanding-balance lookups
CREATE INDEX IF NOT EXISTS idx_invoices_shop_outstanding
    ON invoices (shop_id, invoice_date ASC, id ASC)
    WHERE remaining_balance > 0;

-- Enable pg_trgm (when permitted) to accelerate LIKE '%substring%' searches
DO $$
BEGIN
    CREATE EXTENSION IF NOT EXISTS pg_trgm;

    CREATE INDEX IF NOT EXISTS idx_customers_name_trgm
        ON customers USING gin (LOWER(name) gin_trgm_ops);
    CREATE INDEX IF NOT EXISTS idx_customers_mobile_trgm
        ON customers USING gin (mobile gin_trgm_ops);
    CREATE INDEX IF NOT EXISTS idx_customers_whatsapp_trgm
        ON customers USING gin (whatsapp_number gin_trgm_ops);
    CREATE INDEX IF NOT EXISTS idx_customers_site_trgm
        ON customers USING gin (LOWER(COALESCE(site_name, '')) gin_trgm_ops);

    CREATE INDEX IF NOT EXISTS idx_quotations_number_trgm
        ON quotations USING gin (LOWER(quotation_number) gin_trgm_ops);
    CREATE INDEX IF NOT EXISTS idx_invoices_number_trgm
        ON invoices USING gin (LOWER(invoice_number) gin_trgm_ops);
    CREATE INDEX IF NOT EXISTS idx_payments_number_trgm
        ON payments USING gin (LOWER(payment_number) gin_trgm_ops);
    CREATE INDEX IF NOT EXISTS idx_payments_ref_trgm
        ON payments USING gin (LOWER(COALESCE(reference_number, '')) gin_trgm_ops);
EXCEPTION
    WHEN insufficient_privilege OR undefined_file OR feature_not_supported THEN
        RAISE NOTICE 'Skipping pg_trgm extension/GIN indexes: %', SQLERRM;
END $$;
