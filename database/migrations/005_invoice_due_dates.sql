-- Migration 005: Invoice due dates and overdue tracking
-- Run once against the NEXORA database after migration 003.

ALTER TABLE invoices
    ADD COLUMN due_date DATE NULL AFTER invoice_date;

-- Existing invoices receive a 30-day payment term from their invoice date.
UPDATE invoices
SET due_date = DATE_ADD(DATE(invoice_date), INTERVAL 30 DAY)
WHERE due_date IS NULL;

CREATE INDEX idx_invoices_business_due_date
    ON invoices (business_id, due_date);
