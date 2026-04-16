-- Negotiation System Migration
-- Adds negotiation support to the platform

-- Update works table with negotiation fields
ALTER TABLE works ADD COLUMN IF NOT EXISTS price_original DECIMAL(10, 2);
ALTER TABLE works ADD COLUMN IF NOT EXISTS price_final DECIMAL(10, 2);
ALTER TABLE works ADD COLUMN IF NOT EXISTS negotiation_status VARCHAR(20) DEFAULT 'none';
ALTER TABLE works ADD COLUMN IF NOT EXISTS max_negotiation_rounds INTEGER DEFAULT 3;

-- Create negotiations table
CREATE TABLE IF NOT EXISTS negotiations (
  id SERIAL PRIMARY KEY,
  work_id INTEGER REFERENCES works(id) ON DELETE CASCADE,
  farmer_id INTEGER REFERENCES users(id),
  provider_id INTEGER REFERENCES users(id),
  provider_role VARCHAR(20) NOT NULL,
  original_price DECIMAL(10, 2) NOT NULL,
  current_offer_price DECIMAL(10, 2) NOT NULL,
  last_offer_by VARCHAR(20) NOT NULL, -- 'farmer' or 'provider'
  round_count INTEGER DEFAULT 1,
  status VARCHAR(20) DEFAULT 'active', -- active, agreed, rejected, expired
  message TEXT,
  expires_at TIMESTAMP DEFAULT (NOW() + INTERVAL '24 hours'),
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(work_id, provider_id) -- Only 1 negotiation per provider per work
);

-- Create indexes for negotiations
CREATE INDEX IF NOT EXISTS idx_negotiations_work ON negotiations(work_id);
CREATE INDEX IF NOT EXISTS idx_negotiations_farmer ON negotiations(farmer_id);
CREATE INDEX IF NOT EXISTS idx_negotiations_provider ON negotiations(provider_id);
CREATE INDEX IF NOT EXISTS idx_negotiations_status ON negotiations(status);
CREATE INDEX IF NOT EXISTS idx_negotiations_expires ON negotiations(expires_at);

-- Create trigger to auto-update updated_at for negotiations
DROP TRIGGER IF EXISTS update_negotiations_updated_at ON negotiations;
CREATE TRIGGER update_negotiations_updated_at
  BEFORE UPDATE ON negotiations
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Migrate existing works to set price_original from payment JSONB
UPDATE works 
SET price_original = COALESCE(
  (payment->>'totalAmount')::DECIMAL,
  (payment->>'amountPerLabour')::DECIMAL * COALESCE((details->>'numberOfLabourers')::INTEGER, 1),
  (payment->>'amountPerAcre')::DECIMAL * COALESCE((details->>'acres')::DECIMAL, 1),
  0
)
WHERE price_original IS NULL;
