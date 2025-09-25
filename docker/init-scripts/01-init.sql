-- Initialize Awards & Grants Database
-- This script runs when the PostgreSQL container starts for the first time

-- Create database if not exists (already handled by POSTGRES_DB env var)
-- CREATE DATABASE IF NOT EXISTS awards_db;

-- Connect to awards_db
\c awards_db;

-- Create extensions if needed
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Create users table
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(20) DEFAULT 'applicant',
    first_name VARCHAR(50),
    last_name VARCHAR(50),
    organization VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create awards table
CREATE TABLE IF NOT EXISTS awards (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title VARCHAR(200) NOT NULL,
    description TEXT,
    category VARCHAR(50),
    eligibility TEXT,
    deadline DATE,
    amount DECIMAL(15,2),
    status VARCHAR(20) DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create applications table
CREATE TABLE IF NOT EXISTS applications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    award_id UUID REFERENCES awards(id) ON DELETE CASCADE,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    proposal TEXT NOT NULL,
    requested_amount DECIMAL(15,2),
    status VARCHAR(20) DEFAULT 'submitted',
    submitted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    reviewed_at TIMESTAMP,
    reviewer_notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_awards_category ON awards(category);
CREATE INDEX IF NOT EXISTS idx_awards_status ON awards(status);
CREATE INDEX IF NOT EXISTS idx_applications_award_id ON applications(award_id);
CREATE INDEX IF NOT EXISTS idx_applications_user_id ON applications(user_id);
CREATE INDEX IF NOT EXISTS idx_applications_status ON applications(status);

-- Insert sample data
INSERT INTO users (username, email, password_hash, role, first_name, last_name, organization) VALUES
('admin', 'admin@awards.gov', '$2a$10$rOFUQqlL/5.EjA5ZrWW8TOO3tCDDchE5rptSNL85KVrVCNJAFk7N6', 'admin', 'System', 'Administrator', 'Awards & Grants System'),
('applicant', 'applicant@example.com', '$2a$10$rOFUQqlL/5.EjA5ZrWW8TOO3tCDDchE5rptSNL85KVrVCNJAFk7N6', 'applicant', 'John', 'Applicant', 'Test Organization')
ON CONFLICT (username) DO NOTHING;

INSERT INTO awards (title, description, category, eligibility, deadline, amount, status) VALUES
('Innovation Excellence Award', 'Recognizing outstanding innovation in technology', 'Innovation', 'Open to all organizations', '2024-12-31', 50000.00, 'active'),
('Community Impact Grant', 'Supporting community development initiatives', 'Community', 'Non-profit organizations only', '2024-11-30', 25000.00, 'active'),
('Environmental Sustainability Award', 'Promoting environmental conservation projects', 'Environment', 'Organizations with environmental focus', '2024-10-15', 75000.00, 'active'),
('Education Excellence Grant', 'Supporting innovative educational programs', 'Education', 'Educational institutions only', '2025-01-31', 40000.00, 'active')
ON CONFLICT DO NOTHING;

-- Create trigger to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_modified_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Apply trigger to tables
DROP TRIGGER IF EXISTS update_users_modtime ON users;
CREATE TRIGGER update_users_modtime BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION update_modified_column();

DROP TRIGGER IF EXISTS update_awards_modtime ON awards;
CREATE TRIGGER update_awards_modtime BEFORE UPDATE ON awards FOR EACH ROW EXECUTE FUNCTION update_modified_column();

DROP TRIGGER IF EXISTS update_applications_modtime ON applications;
CREATE TRIGGER update_applications_modtime BEFORE UPDATE ON applications FOR EACH ROW EXECUTE FUNCTION update_modified_column();

-- Grant permissions
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO awards;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO awards;

COMMIT;