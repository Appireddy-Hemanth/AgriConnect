-- Reviews table for rating workers after work completion
CREATE TABLE IF NOT EXISTS reviews (
  id SERIAL PRIMARY KEY,
  work_id INTEGER REFERENCES works(id) ON DELETE CASCADE,
  reviewer_id INTEGER REFERENCES users(id),
  reviewee_id INTEGER REFERENCES users(id),
  rating INTEGER CHECK (rating >= 1 AND rating <= 5),
  comment TEXT,
  feedback JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (work_id, reviewer_id)
);

-- Add feedback column if table already exists without it
ALTER TABLE reviews ADD COLUMN IF NOT EXISTS feedback JSONB DEFAULT '{}'::jsonb;

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_reviews_work ON reviews(work_id);
CREATE INDEX IF NOT EXISTS idx_reviews_reviewer ON reviews(reviewer_id);
CREATE INDEX IF NOT EXISTS idx_reviews_reviewee ON reviews(reviewee_id);
CREATE INDEX IF NOT EXISTS idx_reviews_rating ON reviews(rating);
