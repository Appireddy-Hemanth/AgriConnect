-- Migration: Create work_labours relational mapping table
CREATE TABLE IF NOT EXISTS work_labours (
  id SERIAL PRIMARY KEY,
  work_id INTEGER NOT NULL REFERENCES works(id) ON DELETE CASCADE,
  labour_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(work_id, labour_id)
);

CREATE INDEX IF NOT EXISTS idx_work_labours_work ON work_labours(work_id);
CREATE INDEX IF NOT EXISTS idx_work_labours_labour ON work_labours(labour_id);

-- Backfill: insert existing assignees into work_labours
INSERT INTO work_labours (work_id, labour_id, created_at)
SELECT id, assignee_id, created_at
FROM works
WHERE assignee_id IS NOT NULL
  AND status IN ('Accepted', 'In Progress', 'Completed')
ON CONFLICT (work_id, labour_id) DO NOTHING;
