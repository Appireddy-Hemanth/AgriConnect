-- Payment System Migration
-- Adds payment status tracking to works

-- Add payment_status column to works table
ALTER TABLE works ADD COLUMN IF NOT EXISTS payment_status VARCHAR(20) DEFAULT 'unpaid';

-- Update existing completed works to mark as needing payment
UPDATE works SET payment_status = 'unpaid' WHERE status IN ('Accepted', 'In Progress', 'Completed') AND payment_status IS NULL;

-- Add payment columns to transactions if not exists
ALTER TABLE transactions ADD COLUMN IF NOT EXISTS payment_date TIMESTAMP;
ALTER TABLE transactions ADD COLUMN IF NOT EXISTS notes TEXT;
