-- Enable optional per-shop automated WhatsApp PDF dispatch on Quotation, Invoice, and Payment creation
ALTER TABLE shops
    ADD COLUMN IF NOT EXISTS auto_send_whatsapp BOOLEAN NOT NULL DEFAULT FALSE;
