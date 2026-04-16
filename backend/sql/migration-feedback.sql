-- Migration: Add feedback field to reviews table
ALTER TABLE reviews ADD COLUMN IF NOT EXISTS feedback JSONB DEFAULT '{}'::jsonb;
-- feedback will store structured tags like: {"quality": true, "punctuality": true, "behavior": true, "skills": true, "communication": false}
