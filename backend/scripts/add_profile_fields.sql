-- Migration: Add profile fields to users table
-- This script adds the new profile fields to the users table

ALTER TABLE users ADD COLUMN IF NOT EXISTS civility VARCHAR(10);
ALTER TABLE users ADD COLUMN IF NOT EXISTS "birthDate" VARCHAR(50);
ALTER TABLE users ADD COLUMN IF NOT EXISTS nationality VARCHAR(100);
ALTER TABLE users ADD COLUMN IF NOT EXISTS address VARCHAR(500);
ALTER TABLE users ADD COLUMN IF NOT EXISTS city VARCHAR(100);
ALTER TABLE users ADD COLUMN IF NOT EXISTS "postalCode" VARCHAR(10);
ALTER TABLE users ADD COLUMN IF NOT EXISTS "socialSecurityNumber" VARCHAR(50);
