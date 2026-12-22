-- Run this on the database BEFORE deploying the code that uses it: the app
-- selects both columns, so without them every page with check-ins fails.
-- Safe to run twice. Adds two empty columns, changes no existing data.
ALTER TABLE "CheckIn" ADD COLUMN IF NOT EXISTS "scores" JSONB;
ALTER TABLE "CheckIn" ADD COLUMN IF NOT EXISTS "previousApproval" TEXT;
