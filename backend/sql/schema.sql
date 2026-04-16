CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  role VARCHAR(20) NOT NULL,
  full_name VARCHAR(120) NOT NULL,
  phone VARCHAR(30),
  village VARCHAR(120),
  mandal VARCHAR(120),
  district VARCHAR(120),
  username VARCHAR(80) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  team_size INTEGER,
  team_leader_name VARCHAR(120),
  team_name VARCHAR(120),
  machine_type VARCHAR(80),
  machine_capacity VARCHAR(80),
  availability_status VARCHAR(80),

  profile JSONB DEFAULT '{}'::jsonb,
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS works (
  id SERIAL PRIMARY KEY,
  farmer_id INTEGER REFERENCES users(id),
  assignee_id INTEGER REFERENCES users(id),
  assignee_role VARCHAR(20),
  details JSONB DEFAULT '{}'::jsonb,
  work_type VARCHAR(80),
  category VARCHAR(40),
  status VARCHAR(40) DEFAULT 'Posted',
  location JSONB DEFAULT '{}'::jsonb,
  schedule JSONB DEFAULT '{}'::jsonb,
  payment JSONB DEFAULT '{}'::jsonb,
  selected_workers JSONB DEFAULT '[]'::jsonb,
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Transactions table for payment tracking
CREATE TABLE IF NOT EXISTS transactions (
  id SERIAL PRIMARY KEY,
  work_id INTEGER REFERENCES works(id),
  farmer_id INTEGER REFERENCES users(id),
  provider_id INTEGER REFERENCES users(id),
  provider_role VARCHAR(20),
  amount DECIMAL(10, 2) NOT NULL,
  status VARCHAR(40) DEFAULT 'pending',
  payment_method VARCHAR(40),
  transaction_ref VARCHAR(100),
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Complaints table for user reports
CREATE TABLE IF NOT EXISTS complaints (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id),
  work_id INTEGER REFERENCES works(id),
  subject VARCHAR(200) NOT NULL,
  description TEXT NOT NULL,
  status VARCHAR(40) DEFAULT 'open',
  admin_notes TEXT,
  resolved_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Activity log for audit trail
CREATE TABLE IF NOT EXISTS activity_logs (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id),
  action VARCHAR(100) NOT NULL,
  entity_type VARCHAR(40),
  entity_id INTEGER,
  details JSONB DEFAULT '{}'::jsonb,
  ip_address VARCHAR(45),
  created_at TIMESTAMP DEFAULT NOW()
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
CREATE INDEX IF NOT EXISTS idx_works_status ON works(status);
CREATE INDEX IF NOT EXISTS idx_works_farmer ON works(farmer_id);
CREATE INDEX IF NOT EXISTS idx_transactions_status ON transactions(status);
CREATE INDEX IF NOT EXISTS idx_complaints_status ON complaints(status);
CREATE INDEX IF NOT EXISTS idx_activity_logs_user ON activity_logs(user_id);

-- Insert default admin user
-- Username: admin
-- Password: admin123
INSERT INTO users (role, full_name, username, password_hash)
VALUES ('admin', 'System Administrator', 'admin', '$2a$10$dFQqX2diyzfNR9On1TRu6OBati.lGtbclUH3Dt9CKgU4Fwn0wDqea')
ON CONFLICT (username) DO NOTHING;
