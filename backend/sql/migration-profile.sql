-- Profile Settings Migration
-- Adds new fields for enhanced profile management

-- Add updated_at column to users table
ALTER TABLE users ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT NOW();

-- Add profile_image column
ALTER TABLE users ADD COLUMN IF NOT EXISTS profile_image TEXT;

-- Create trigger to auto-update updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

DROP TRIGGER IF EXISTS update_users_updated_at ON users;
CREATE TRIGGER update_users_updated_at
    BEFORE UPDATE ON users
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Update profile JSONB to support new fields
-- For labour teams: team_members array
-- For machine owners: machine_list array, availability toggles
COMMENT ON COLUMN users.profile IS 'JSONB field containing:
  - age (farmer)
  - workerList (labour)
  - team_members (labour - detailed worker info)
  - machine_list (machine owner - list of machines)
  - preferred_work_type (farmer)
  - availability_status (machine owner)
';
