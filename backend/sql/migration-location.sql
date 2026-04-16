-- Location Feature Migration
-- Adds latitude and longitude columns to users and works tables

-- Add location columns to users table
ALTER TABLE users ADD COLUMN IF NOT EXISTS latitude DOUBLE PRECISION;
ALTER TABLE users ADD COLUMN IF NOT EXISTS longitude DOUBLE PRECISION;

-- Add location columns to works table
ALTER TABLE works ADD COLUMN IF NOT EXISTS latitude DOUBLE PRECISION;
ALTER TABLE works ADD COLUMN IF NOT EXISTS longitude DOUBLE PRECISION;

-- Migrate existing works location data from JSONB to columns if available
UPDATE works 
SET 
  latitude = (location->>'latitude')::DOUBLE PRECISION,
  longitude = (location->>'longitude')::DOUBLE PRECISION
WHERE 
  location->>'latitude' IS NOT NULL 
  AND location->>'longitude' IS NOT NULL;

-- Create indexes for geospatial queries (simple B-tree on lat/long for bounding box queries)
-- PostGIS would be better but keeping it simple for now as per requirements
CREATE INDEX IF NOT EXISTS idx_users_location ON users(latitude, longitude);
CREATE INDEX IF NOT EXISTS idx_works_location ON works(latitude, longitude);
