-- Status Flow Migration
-- Payment status: unpaid -> escrow -> otp_sent -> completed
-- Review status: not_reviewed -> reviewed

-- Expand payment_status to support escrow flow
ALTER TABLE works ALTER COLUMN payment_status TYPE VARCHAR(30);
ALTER TABLE works ADD COLUMN IF NOT EXISTS payment_otp VARCHAR(10);
ALTER TABLE works ADD COLUMN IF NOT EXISTS payment_otp_expires TIMESTAMP;

-- Add review_status column
ALTER TABLE works ADD COLUMN IF NOT EXISTS review_status VARCHAR(20) DEFAULT 'not_reviewed';

-- Migrate existing data: 'paid' -> 'completed'
UPDATE works SET payment_status = 'completed' WHERE payment_status = 'paid';

-- Set review_status for works that already have reviews
UPDATE works SET review_status = 'reviewed'
  WHERE id IN (SELECT DISTINCT work_id FROM reviews);

-- Add ON DELETE CASCADE to transactions if not already present
ALTER TABLE transactions DROP CONSTRAINT IF EXISTS transactions_work_id_fkey;
ALTER TABLE transactions ADD CONSTRAINT transactions_work_id_fkey
  FOREIGN KEY (work_id) REFERENCES works(id) ON DELETE CASCADE;

-- Add ON DELETE CASCADE to reviews if not already present
ALTER TABLE reviews DROP CONSTRAINT IF EXISTS reviews_work_id_fkey;
ALTER TABLE reviews ADD CONSTRAINT reviews_work_id_fkey
  FOREIGN KEY (work_id) REFERENCES works(id) ON DELETE CASCADE;

-- Add ON DELETE CASCADE to complaints
ALTER TABLE complaints DROP CONSTRAINT IF EXISTS complaints_work_id_fkey;
ALTER TABLE complaints ADD CONSTRAINT complaints_work_id_fkey
  FOREIGN KEY (work_id) REFERENCES works(id) ON DELETE CASCADE;
