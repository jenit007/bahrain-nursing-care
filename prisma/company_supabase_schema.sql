-- ============================================================================
-- NOOR AL AFIYA Home Health Care Service W.L.L.
-- Official Company Supabase Database Initialization Script
-- Project URL: https://aeejpshndthhqsplrxql.supabase.co
-- ============================================================================
-- This script idempotently sets up all tables, indexes, constraints, functions,
-- row-level security (RLS) policies, and storage bucket configuration matching
-- the existing Prisma schema and migration history.
-- ============================================================================

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ----------------------------------------------------------------------------
-- 1. TABLE: admins
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS "public"."admins" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "auth_user_id" UUID NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "email" VARCHAR(255) NOT NULL,
    "role" VARCHAR(50) NOT NULL DEFAULT 'ADMIN',
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "admins_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "admins_auth_user_id_fkey" FOREIGN KEY ("auth_user_id") 
        REFERENCES "auth"."users"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS "admins_email_key" ON "public"."admins"("email");
CREATE UNIQUE INDEX IF NOT EXISTS "admins_auth_user_id_key" ON "public"."admins"("auth_user_id");
CREATE INDEX IF NOT EXISTS "admins_email_idx" ON "public"."admins"("email");
CREATE INDEX IF NOT EXISTS "admins_auth_user_id_idx" ON "public"."admins"("auth_user_id");

-- ----------------------------------------------------------------------------
-- 2. TABLE: care_bookings
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS "public"."care_bookings" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "booking_reference" VARCHAR(32) NOT NULL,
    "full_name" VARCHAR(150) NOT NULL,
    "email" VARCHAR(255),
    "phone" VARCHAR(40) NOT NULL,
    "care_type" VARCHAR(100) NOT NULL,
    "patient_details" JSONB NOT NULL,
    "preferred_date" DATE NOT NULL,
    "address" JSONB NOT NULL,
    "additional_notes" TEXT,
    "status" VARCHAR(50) NOT NULL DEFAULT 'Pending Verification',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "care_bookings_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "care_bookings_booking_reference_key" ON "public"."care_bookings"("booking_reference");
CREATE INDEX IF NOT EXISTS "care_bookings_booking_reference_idx" ON "public"."care_bookings"("booking_reference");
CREATE INDEX IF NOT EXISTS "care_bookings_status_idx" ON "public"."care_bookings"("status");
CREATE INDEX IF NOT EXISTS "care_bookings_preferred_date_idx" ON "public"."care_bookings"("preferred_date");
CREATE INDEX IF NOT EXISTS "care_bookings_created_at_idx" ON "public"."care_bookings"("created_at" DESC);
CREATE INDEX IF NOT EXISTS "care_bookings_phone_idx" ON "public"."care_bookings"("phone");

-- ----------------------------------------------------------------------------
-- 3. TABLE: booking_status_history
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS "public"."booking_status_history" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "booking_id" UUID NOT NULL,
    "previous_status" VARCHAR(50),
    "new_status" VARCHAR(50) NOT NULL,
    "changed_by" VARCHAR(255) NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "booking_status_history_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "booking_status_history_booking_id_fkey" FOREIGN KEY ("booking_id") 
        REFERENCES "public"."care_bookings"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "booking_status_history_booking_id_created_at_idx" 
    ON "public"."booking_status_history"("booking_id", "created_at" DESC);

-- ----------------------------------------------------------------------------
-- 4. TABLE: contact_enquiries
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS "public"."contact_enquiries" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "full_name" VARCHAR(150) NOT NULL,
    "email" VARCHAR(255) NOT NULL,
    "phone" VARCHAR(40) NOT NULL,
    "subject" VARCHAR(200) NOT NULL,
    "message" TEXT NOT NULL,
    "status" VARCHAR(50) NOT NULL DEFAULT 'New',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "contact_enquiries_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "contact_enquiries_status_idx" ON "public"."contact_enquiries"("status");
CREATE INDEX IF NOT EXISTS "contact_enquiries_created_at_idx" ON "public"."contact_enquiries"("created_at" DESC);

-- ----------------------------------------------------------------------------
-- 5. TABLE: job_applications
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS "public"."job_applications" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "application_reference" VARCHAR(32) NOT NULL,
    "full_name" VARCHAR(150) NOT NULL,
    "email" VARCHAR(255) NOT NULL,
    "phone" VARCHAR(40) NOT NULL,
    "cpr_no" VARCHAR(40),
    "address" TEXT NOT NULL,
    "position" VARCHAR(120) NOT NULL,
    "experience" VARCHAR(80) NOT NULL,
    "qualification" VARCHAR(180) NOT NULL,
    "license_number" VARCHAR(100),
    "availability" VARCHAR(80),
    "message" TEXT,
    "cv_path" VARCHAR(500),
    "cv_original_name" VARCHAR(255),
    "certificate_path" VARCHAR(500),
    "certificate_name" VARCHAR(255),
    "status" VARCHAR(50) NOT NULL DEFAULT 'Application Received',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "job_applications_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "job_applications_application_reference_key" 
    ON "public"."job_applications"("application_reference");
CREATE INDEX IF NOT EXISTS "job_applications_application_reference_idx" 
    ON "public"."job_applications"("application_reference");
CREATE INDEX IF NOT EXISTS "job_applications_status_idx" 
    ON "public"."job_applications"("status");
CREATE INDEX IF NOT EXISTS "job_applications_created_at_idx" 
    ON "public"."job_applications"("created_at" DESC);

-- ----------------------------------------------------------------------------
-- 6. DATABASE HELPER FUNCTIONS (SECURITY DEFINER)
-- ----------------------------------------------------------------------------

-- Check if current authenticated caller is an authorized active admin
CREATE OR REPLACE FUNCTION "public"."is_authorized_admin"()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM "public"."admins"
    WHERE "auth_user_id" = auth.uid()
      AND "is_active" = true
      AND UPPER("role") = 'ADMIN'
  );
$$;

REVOKE ALL ON FUNCTION "public"."is_authorized_admin"() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION "public"."is_authorized_admin"() TO anon, authenticated;

-- Public booking tracking function (minimal data exposure)
CREATE OR REPLACE FUNCTION "public"."track_booking_by_reference"(p_reference text)
RETURNS TABLE (
  booking_reference varchar,
  full_name varchar,
  care_type varchar,
  preferred_date date,
  status varchar,
  created_at timestamptz,
  updated_at timestamptz
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    cb."booking_reference",
    cb."full_name",
    cb."care_type",
    cb."preferred_date",
    cb."status",
    cb."created_at",
    cb."updated_at"
  FROM "public"."care_bookings" cb
  WHERE UPPER(TRIM(cb."booking_reference")) = UPPER(TRIM(COALESCE(p_reference, '')))
    AND LENGTH(TRIM(COALESCE(p_reference, ''))) >= 6
  LIMIT 1;
$$;

REVOKE ALL ON FUNCTION "public"."track_booking_by_reference"(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION "public"."track_booking_by_reference"(text) TO anon, authenticated;

-- ----------------------------------------------------------------------------
-- 7. ROW LEVEL SECURITY (RLS) & TABLE PRIVILEGES
-- ----------------------------------------------------------------------------

-- Enable RLS on all tables
ALTER TABLE "public"."admins" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."care_bookings" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."booking_status_history" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."contact_enquiries" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."job_applications" ENABLE ROW LEVEL SECURITY;

-- If _prisma_migrations exists, lock it down
DO $$
BEGIN
  IF EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public' AND tablename = '_prisma_migrations') THEN
    ALTER TABLE "public"."_prisma_migrations" ENABLE ROW LEVEL SECURITY;
    REVOKE ALL ON "public"."_prisma_migrations" FROM anon, authenticated;
  END IF;
END $$;

-- Configure PostgREST role privileges
REVOKE ALL ON "public"."admins" FROM anon, authenticated;
GRANT SELECT ON "public"."admins" TO authenticated;

REVOKE ALL ON "public"."care_bookings" FROM anon, authenticated;
GRANT INSERT ON "public"."care_bookings" TO anon, authenticated;
GRANT SELECT, UPDATE ON "public"."care_bookings" TO authenticated;

REVOKE ALL ON "public"."booking_status_history" FROM anon, authenticated;
GRANT SELECT, INSERT ON "public"."booking_status_history" TO authenticated;

REVOKE ALL ON "public"."contact_enquiries" FROM anon, authenticated;
GRANT INSERT ON "public"."contact_enquiries" TO anon, authenticated;
GRANT SELECT, UPDATE ON "public"."contact_enquiries" TO authenticated;

REVOKE ALL ON "public"."job_applications" FROM anon, authenticated;
GRANT INSERT ON "public"."job_applications" TO anon, authenticated;
GRANT SELECT, UPDATE ON "public"."job_applications" TO authenticated;

-- Policies: public.admins
DROP POLICY IF EXISTS "admins_select_own_active_record" ON "public"."admins";
CREATE POLICY "admins_select_own_active_record"
  ON "public"."admins"
  FOR SELECT
  TO authenticated
  USING (auth.uid() = "auth_user_id" AND "is_active" = true);

-- Policies: public.care_bookings
DROP POLICY IF EXISTS "care_bookings_public_insert" ON "public"."care_bookings";
CREATE POLICY "care_bookings_public_insert"
  ON "public"."care_bookings"
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    "status" = 'Pending Verification'
    AND LENGTH(TRIM("booking_reference")) > 0
    AND LENGTH(TRIM("full_name")) > 0
    AND LENGTH(TRIM("phone")) > 0
    AND LENGTH(TRIM("care_type")) > 0
  );

DROP POLICY IF EXISTS "care_bookings_admin_select" ON "public"."care_bookings";
CREATE POLICY "care_bookings_admin_select"
  ON "public"."care_bookings"
  FOR SELECT
  TO authenticated
  USING ("public"."is_authorized_admin"());

DROP POLICY IF EXISTS "care_bookings_admin_update" ON "public"."care_bookings";
CREATE POLICY "care_bookings_admin_update"
  ON "public"."care_bookings"
  FOR UPDATE
  TO authenticated
  USING ("public"."is_authorized_admin"())
  WITH CHECK ("public"."is_authorized_admin"());

-- Policies: public.booking_status_history
DROP POLICY IF EXISTS "booking_status_history_admin_select" ON "public"."booking_status_history";
CREATE POLICY "booking_status_history_admin_select"
  ON "public"."booking_status_history"
  FOR SELECT
  TO authenticated
  USING ("public"."is_authorized_admin"());

DROP POLICY IF EXISTS "booking_status_history_admin_insert" ON "public"."booking_status_history";
CREATE POLICY "booking_status_history_admin_insert"
  ON "public"."booking_status_history"
  FOR INSERT
  TO authenticated
  WITH CHECK ("public"."is_authorized_admin"());

-- Policies: public.contact_enquiries
DROP POLICY IF EXISTS "contact_enquiries_public_insert" ON "public"."contact_enquiries";
CREATE POLICY "contact_enquiries_public_insert"
  ON "public"."contact_enquiries"
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    "status" = 'New'
    AND LENGTH(TRIM("full_name")) > 0
    AND LENGTH(TRIM("email")) > 0
    AND LENGTH(TRIM("phone")) > 0
    AND LENGTH(TRIM("subject")) > 0
    AND LENGTH(TRIM("message")) > 0
  );

DROP POLICY IF EXISTS "contact_enquiries_admin_select" ON "public"."contact_enquiries";
CREATE POLICY "contact_enquiries_admin_select"
  ON "public"."contact_enquiries"
  FOR SELECT
  TO authenticated
  USING ("public"."is_authorized_admin"());

DROP POLICY IF EXISTS "contact_enquiries_admin_update" ON "public"."contact_enquiries";
CREATE POLICY "contact_enquiries_admin_update"
  ON "public"."contact_enquiries"
  FOR UPDATE
  TO authenticated
  USING ("public"."is_authorized_admin"())
  WITH CHECK ("public"."is_authorized_admin"());

-- Policies: public.job_applications
DROP POLICY IF EXISTS "job_applications_public_insert" ON "public"."job_applications";
CREATE POLICY "job_applications_public_insert"
  ON "public"."job_applications"
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    "status" = 'Application Received'
    AND LENGTH(TRIM("application_reference")) > 0
    AND LENGTH(TRIM("full_name")) > 0
    AND LENGTH(TRIM("email")) > 0
    AND LENGTH(TRIM("phone")) > 0
    AND LENGTH(TRIM("position")) > 0
  );

DROP POLICY IF EXISTS "job_applications_admin_select" ON "public"."job_applications";
CREATE POLICY "job_applications_admin_select"
  ON "public"."job_applications"
  FOR SELECT
  TO authenticated
  USING ("public"."is_authorized_admin"());

DROP POLICY IF EXISTS "job_applications_admin_update" ON "public"."job_applications";
CREATE POLICY "job_applications_admin_update"
  ON "public"."job_applications"
  FOR UPDATE
  TO authenticated
  USING ("public"."is_authorized_admin"())
  WITH CHECK ("public"."is_authorized_admin"());

-- ----------------------------------------------------------------------------
-- 8. STORAGE BUCKET: job-applications (PRIVATE)
-- ----------------------------------------------------------------------------
-- Create private storage bucket for job applicant CVs and certificates
INSERT INTO storage.buckets ("id", "name", "public", "file_size_limit", "allowed_mime_types")
VALUES (
  'job-applications',
  'job-applications',
  false,
  5242880, -- 5 MB
  ARRAY[
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'image/jpeg',
    'image/png'
  ]::text[]
)
ON CONFLICT ("id") DO UPDATE SET
  "public" = false,
  "file_size_limit" = 5242880,
  "allowed_mime_types" = ARRAY[
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'image/jpeg',
    'image/png'
  ]::text[];
