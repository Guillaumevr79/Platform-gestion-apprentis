-- Migration: Add profile fields to users table (PROJ-10)
-- This script adds the new profile fields to the users table
-- Date: 2025-11-20

ALTER TABLE users ADD COLUMN IF NOT EXISTS full_name VARCHAR(500);
ALTER TABLE users ADD COLUMN IF NOT EXISTS phone VARCHAR(20);
ALTER TABLE users ADD COLUMN IF NOT EXISTS civility VARCHAR(10);
ALTER TABLE users ADD COLUMN IF NOT EXISTS "birthDate" VARCHAR(50);
ALTER TABLE users ADD COLUMN IF NOT EXISTS nationality VARCHAR(100);
ALTER TABLE users ADD COLUMN IF NOT EXISTS address VARCHAR(500);
ALTER TABLE users ADD COLUMN IF NOT EXISTS city VARCHAR(100);
ALTER TABLE users ADD COLUMN IF NOT EXISTS "postalCode" VARCHAR(10);
ALTER TABLE users ADD COLUMN IF NOT EXISTS "socialSecurityNumber" VARCHAR(15);
ALTER TABLE users ADD COLUMN IF NOT EXISTS last_login_at TIMESTAMP;
ALTER TABLE users ADD COLUMN IF NOT EXISTS created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;
ALTER TABLE users ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;

-- Créer un trigger pour mettre à jour automatiquement updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

DROP TRIGGER IF EXISTS update_users_updated_at ON users;
CREATE TRIGGER update_users_updated_at
    BEFORE UPDATE ON users
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Mettre à jour created_at pour les utilisateurs existants (si NULL)
UPDATE users SET created_at = CURRENT_TIMESTAMP WHERE created_at IS NULL;
