-- Phase 4 Schema: WhatsApp Business Cloud API tracking & Work Completion / Feedback Link prep

ALTER TABLE whatsapp_messages
    ADD COLUMN external_message_id VARCHAR(120),
    ADD COLUMN media_id VARCHAR(120),
    ADD COLUMN pdf_attached BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN error_message TEXT;

ALTER TABLE invoices
    ADD COLUMN work_completed_at TIMESTAMPTZ,
    ADD COLUMN feedback_token VARCHAR(100) UNIQUE,
    ADD COLUMN feedback_token_expires_at TIMESTAMPTZ,
    ADD COLUMN feedback_requested_at TIMESTAMPTZ;
