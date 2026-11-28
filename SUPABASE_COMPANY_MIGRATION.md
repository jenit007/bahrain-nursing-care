# NOOR AL AFIYA Home Health Care Service W.L.L.
# Company Supabase Migration & Architecture Manual

**Project URL:** `https://aeejpshndthhqsplrxql.supabase.co`  
**Target Environment:** Company-Owned Supabase Infrastructure & Vercel Deployment  
**Status:** Database Migrations Deployed & Verified — Tables, RLS, Storage Ready  

---

## 1. EXISTING DATABASE ARCHITECTURE

The application architecture uses a decoupled hybrid structure:
- **Database Engine:** PostgreSQL hosted on Supabase.
- **ORM / Schema Management:** Prisma ORM (`prisma-client-js` with `@prisma/client` 6.19.3).
- **Security & Authorization:** PostgreSQL Row Level Security (RLS) policies + `SECURITY DEFINER` helper functions.
- **Authentication:** Supabase Auth (GoTrue) managing user credentials, sessions, and JWTs.
- **Admin Authorization:** Direct foreign-key linkage from `public.admins` (`auth_user_id`) to `auth.users(id)`.
- **File Storage:** Private Supabase Storage bucket (`job-applications`) managed via backend service role key and HMAC signed URLs.
- **Runtime API:** Node.js Express server (`server/index.js` / Vercel Serverless Function `/api/index.js`).
- **Frontend:** React 19 Single Page Application built with Vite.

---

## 2. EXACT LIST OF CONFIRMED DATABASE TABLES

From `prisma/schema.prisma` and `prisma/migrations/`:

| # | Table Name | Source & Verification Status | Description |
|---|---|---|---|
| 1 | `public.admins` | Confirmed in Prisma & Migration 01, 02, 03 | Stores authorized administrators linked to Supabase Auth users |
| 2 | `public.care_bookings` | Confirmed in Prisma & Migration 01, 03 | Core customer booking records for home nursing services |
| 3 | `public.booking_status_history` | Confirmed in Prisma & Migration 01, 03 | Audit trail of booking status transitions |
| 4 | `public.contact_enquiries` | Confirmed in Prisma & Migration 01, 03 | Public customer inquiries submitted via contact forms |
| 5 | `public.job_applications` | Confirmed in Prisma & Migration 01, 03 | Nursing & staff employment applications with CV/certificate paths |
| 6 | `public._prisma_migrations` | Confirmed in Migration 03 (Prisma internal) | Migration history tracking table; locked down under RLS |

---

## 3. TABLE DEFINITIONS: COLUMNS, DATA TYPES & CONSTRAINTS

### 3.1 `public.admins`
Stores authorized administrator profiles. Never stores passwords locally.

| Column | Data Type | Nullable | Default | Constraints & References |
|---|---|---|---|---|
| `id` | `UUID` | NOT NULL | `gen_random_uuid()` | PRIMARY KEY (`admins_pkey`) |
| `auth_user_id` | `UUID` | NOT NULL | None | UNIQUE (`admins_auth_user_id_key`), FK &rarr; `auth.users(id)` ON DELETE CASCADE ON UPDATE CASCADE |
| `name` | `VARCHAR(120)` | NOT NULL | None | — |
| `email` | `VARCHAR(255)` | NOT NULL | None | UNIQUE (`admins_email_key`) |
| `role` | `VARCHAR(50)` | NOT NULL | `'ADMIN'` | Checked by `is_authorized_admin()` |
| `is_active` | `BOOLEAN` | NOT NULL | `true` | Checked by middleware & RLS |
| `created_at` | `TIMESTAMPTZ(6)`| NOT NULL | `CURRENT_TIMESTAMP` | — |
| `updated_at` | `TIMESTAMPTZ(6)`| NOT NULL | `CURRENT_TIMESTAMP` | Managed by application / Prisma `@updatedAt` |

### 3.2 `public.care_bookings`
Stores all nursing service bookings.

| Column | Data Type | Nullable | Default | Constraints & References |
|---|---|---|---|---|
| `id` | `UUID` | NOT NULL | `gen_random_uuid()` | PRIMARY KEY (`care_bookings_pkey`) |
| `booking_reference` | `VARCHAR(32)` | NOT NULL | None | UNIQUE (`care_bookings_booking_reference_key`), e.g., `REQ-XXXXXXXX` |
| `full_name` | `VARCHAR(150)` | NOT NULL | None | Patient / requester contact name |
| `email` | `VARCHAR(255)` | NULLABLE | None | Requester email address |
| `phone` | `VARCHAR(40)` | NOT NULL | None | Requester contact number |
| `care_type` | `VARCHAR(100)` | NOT NULL | None | E.g., `Patient Care`, `Elder Care`, `Newborn Baby Care`, etc. |
| `patient_details` | `JSONB` | NOT NULL | None | Medical condition, shift, urgency, CPR number, preferred tests |
| `preferred_date` | `DATE` | NOT NULL | None | Selected start date |
| `address` | `JSONB` | NOT NULL | None | Building, flat/block, area, governorate, country |
| `additional_notes`| `TEXT` | NULLABLE | None | Freeform notes |
| `status` | `VARCHAR(50)` | NOT NULL | `'Pending Verification'` | E.g., `Pending Verification`, `Verified`, `Completed` |
| `created_at` | `TIMESTAMPTZ(6)`| NOT NULL | `CURRENT_TIMESTAMP` | — |
| `updated_at` | `TIMESTAMPTZ(6)`| NOT NULL | `CURRENT_TIMESTAMP` | Managed by application / Prisma `@updatedAt` |

### 3.3 `public.booking_status_history`
Maintains status change audit logs for bookings.

| Column | Data Type | Nullable | Default | Constraints & References |
|---|---|---|---|---|
| `id` | `UUID` | NOT NULL | `gen_random_uuid()` | PRIMARY KEY (`booking_status_history_pkey`) |
| `booking_id` | `UUID` | NOT NULL | None | FK &rarr; `public.care_bookings(id)` ON DELETE CASCADE ON UPDATE CASCADE |
| `previous_status`| `VARCHAR(50)` | NULLABLE | None | Previous status string |
| `new_status` | `VARCHAR(50)` | NOT NULL | None | New status string |
| `changed_by` | `VARCHAR(255)` | NOT NULL | None | Name or email of administrator |
| `created_at` | `TIMESTAMPTZ(6)`| NOT NULL | `CURRENT_TIMESTAMP` | — |

### 3.4 `public.contact_enquiries`
Customer contact submissions.

| Column | Data Type | Nullable | Default | Constraints & References |
|---|---|---|---|---|
| `id` | `UUID` | NOT NULL | `gen_random_uuid()` | PRIMARY KEY (`contact_enquiries_pkey`) |
| `full_name` | `VARCHAR(150)` | NOT NULL | None | Submitter name |
| `email` | `VARCHAR(255)` | NOT NULL | None | Submitter email |
| `phone` | `VARCHAR(40)` | NOT NULL | None | Submitter phone |
| `subject` | `VARCHAR(200)` | NOT NULL | None | Inquiry topic |
| `message` | `TEXT` | NOT NULL | None | Inquiry body |
| `status` | `VARCHAR(50)` | NOT NULL | `'New'` | E.g., `New`, `In Progress`, `Resolved` |
| `created_at` | `TIMESTAMPTZ(6)`| NOT NULL | `CURRENT_TIMESTAMP` | — |
| `updated_at` | `TIMESTAMPTZ(6)`| NOT NULL | `CURRENT_TIMESTAMP` | Managed by application / Prisma `@updatedAt` |

### 3.5 `public.job_applications`
Applicant career submissions with private document references.

| Column | Data Type | Nullable | Default | Constraints & References |
|---|---|---|---|---|
| `id` | `UUID` | NOT NULL | `gen_random_uuid()` | PRIMARY KEY (`job_applications_pkey`) |
| `application_reference` | `VARCHAR(32)` | NOT NULL | None | UNIQUE (`job_applications_application_reference_key`), e.g., `JOB-XXXXXXXX` |
| `full_name` | `VARCHAR(150)` | NOT NULL | None | Candidate name |
| `email` | `VARCHAR(255)` | NOT NULL | None | Candidate email |
| `phone` | `VARCHAR(40)` | NOT NULL | None | Candidate phone |
| `cpr_no` | `VARCHAR(40)` | NULLABLE | None | CPR Number |
| `address` | `TEXT` | NOT NULL | None | Candidate residence address |
| `position` | `VARCHAR(120)` | NOT NULL | None | Position applied for |
| `experience` | `VARCHAR(80)` | NOT NULL | None | Experience level |
| `qualification` | `VARCHAR(180)` | NOT NULL | None | Education / qualification |
| `license_number`| `VARCHAR(100)` | NULLABLE | None | Medical / Nursing License number |
| `availability` | `VARCHAR(80)` | NULLABLE | None | Shift / availability preference |
| `message` | `TEXT` | NULLABLE | None | Candidate message |
| `cv_path` | `VARCHAR(500)` | NULLABLE | None | Path in Supabase Storage or local vault |
| `cv_original_name` | `VARCHAR(255)` | NULLABLE | None | Original filename of uploaded CV |
| `certificate_path` | `VARCHAR(500)` | NULLABLE | None | Path in Supabase Storage or local vault |
| `certificate_name` | `VARCHAR(255)` | NULLABLE | None | Original filename of certificate |
| `status` | `VARCHAR(50)` | NOT NULL | `'Application Received'` | E.g., `Application Received`, `Under Review`, `Approved`, `Rejected` |
| `created_at` | `TIMESTAMPTZ(6)`| NOT NULL | `CURRENT_TIMESTAMP` | — |
| `updated_at` | `TIMESTAMPTZ(6)`| NOT NULL | `CURRENT_TIMESTAMP` | Managed by application / Prisma `@updatedAt` |

---

## 4. INDEXES & CONSTRAINTS

| Table | Index Name | Columns / Properties | Purpose |
|---|---|---|---|
| `admins` | `admins_pkey` | `id` (PRIMARY KEY) | Entity identity |
| `admins` | `admins_email_key` | `email` (UNIQUE) | Prevents duplicate admin accounts |
| `admins` | `admins_auth_user_id_key` | `auth_user_id` (UNIQUE) | Strict 1-to-1 link with `auth.users` |
| `admins` | `admins_email_idx` | `email` (B-TREE) | Fast lookup by login email |
| `admins` | `admins_auth_user_id_idx` | `auth_user_id` (B-TREE) | Fast token verification lookup |
| `care_bookings` | `care_bookings_pkey` | `id` (PRIMARY KEY) | Entity identity |
| `care_bookings` | `care_bookings_booking_reference_key` | `booking_reference` (UNIQUE) | Fast lookup by reference code |
| `care_bookings` | `care_bookings_booking_reference_idx` | `booking_reference` (B-TREE) | Fast tracking query index |
| `care_bookings` | `care_bookings_status_idx` | `status` (B-TREE) | Fast filtering by status in Admin |
| `care_bookings` | `care_bookings_preferred_date_idx` | `preferred_date` (B-TREE) | Fast scheduling queries |
| `care_bookings` | `care_bookings_created_at_idx` | `created_at DESC` (B-TREE) | Optimizes reverse chronological lists |
| `care_bookings` | `care_bookings_phone_idx` | `phone` (B-TREE) | Quick patient lookup by phone |
| `booking_status_history` | `booking_status_history_pkey` | `id` (PRIMARY KEY) | Entity identity |
| `booking_status_history` | `booking_status_history_booking_id_created_at_idx` | `booking_id, created_at DESC` | Status timeline sorting |
| `contact_enquiries` | `contact_enquiries_pkey` | `id` (PRIMARY KEY) | Entity identity |
| `contact_enquiries` | `contact_enquiries_status_idx` | `status` (B-TREE) | Filtering by status |
| `contact_enquiries` | `contact_enquiries_created_at_idx` | `created_at DESC` (B-TREE) | Timeline ordering |
| `job_applications` | `job_applications_pkey` | `id` (PRIMARY KEY) | Entity identity |
| `job_applications` | `job_applications_application_reference_key` | `application_reference` (UNIQUE) | Reference lookup |
| `job_applications` | `job_applications_application_reference_idx` | `application_reference` (B-TREE) | Fast lookup |
| `job_applications` | `job_applications_status_idx` | `status` (B-TREE) | Filtering by status |
| `job_applications` | `job_applications_created_at_idx` | `created_at DESC` (B-TREE) | Reverse chronological order |

---

## 5. DATABASE FUNCTIONS & TRIGGERS

### 5.1 Function: `public.is_authorized_admin()`
- **Type:** SQL Function, `STABLE`, `SECURITY DEFINER`
- **Search Path:** Explicitly set to `public` to prevent path poisoning attacks.
- **Purpose:** Verifies whether `auth.uid()` corresponds to an active administrator with role `'ADMIN'`.
- **Permissions:** `REVOKE ALL FROM PUBLIC; GRANT EXECUTE TO anon, authenticated;`
```sql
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
```

### 5.2 Function: `public.track_booking_by_reference(p_reference text)`
- **Type:** SQL Function, `STABLE`, `SECURITY DEFINER`
- **Search Path:** Explicitly set to `public`.
- **Purpose:** Secure public tracking RPC. Allows customers to query booking status by exact reference code without exposing full records, sensitive patient details, or addresses.
- **Permissions:** `REVOKE ALL FROM PUBLIC; GRANT EXECUTE TO anon, authenticated;`
```sql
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
```

---

## 6. ROW LEVEL SECURITY (RLS) POLICIES

All public tables have RLS strictly enabled. PostgREST role privileges are configured on a least-privilege principle:

### 6.1 `public.admins`
- `REVOKE ALL FROM anon, authenticated;`
- `GRANT SELECT ON "public"."admins" TO authenticated;`
- **Policy `admins_select_own_active_record`:**
  - `FOR SELECT TO authenticated`
  - `USING (auth.uid() = "auth_user_id" AND "is_active" = true)`
  - *No client writes permitted. Writes are server-only via backend/postgres connection.*

### 6.2 `public.care_bookings`
- `REVOKE ALL FROM anon, authenticated;`
- `GRANT INSERT TO anon, authenticated;`
- `GRANT SELECT, UPDATE TO authenticated;`
- **Policy `care_bookings_public_insert`:**
  - `FOR INSERT TO anon, authenticated`
  - `WITH CHECK ("status" = 'Pending Verification' AND LENGTH(TRIM("booking_reference")) > 0 AND LENGTH(TRIM("full_name")) > 0 AND LENGTH(TRIM("phone")) > 0 AND LENGTH(TRIM("care_type")) > 0)`
- **Policy `care_bookings_admin_select`:**
  - `FOR SELECT TO authenticated USING ("public"."is_authorized_admin"())`
- **Policy `care_bookings_admin_update`:**
  - `FOR UPDATE TO authenticated USING ("public"."is_authorized_admin"()) WITH CHECK ("public"."is_authorized_admin"())`

### 6.3 `public.booking_status_history`
- `REVOKE ALL FROM anon, authenticated;`
- `GRANT SELECT, INSERT TO authenticated;`
- **Policy `booking_status_history_admin_select`:**
  - `FOR SELECT TO authenticated USING ("public"."is_authorized_admin"())`
- **Policy `booking_status_history_admin_insert`:**
  - `FOR INSERT TO authenticated WITH CHECK ("public"."is_authorized_admin"())`

### 6.4 `public.contact_enquiries`
- `REVOKE ALL FROM anon, authenticated;`
- `GRANT INSERT TO anon, authenticated;`
- `GRANT SELECT, UPDATE TO authenticated;`
- **Policy `contact_enquiries_public_insert`:**
  - `FOR INSERT TO anon, authenticated WITH CHECK ("status" = 'New' AND LENGTH(TRIM("full_name")) > 0 AND LENGTH(TRIM("email")) > 0 AND LENGTH(TRIM("phone")) > 0 AND LENGTH(TRIM("subject")) > 0 AND LENGTH(TRIM("message")) > 0)`
- **Policy `contact_enquiries_admin_select`:**
  - `FOR SELECT TO authenticated USING ("public"."is_authorized_admin"())`
- **Policy `contact_enquiries_admin_update`:**
  - `FOR UPDATE TO authenticated USING ("public"."is_authorized_admin"()) WITH CHECK ("public"."is_authorized_admin"())`

### 6.5 `public.job_applications`
- `REVOKE ALL FROM anon, authenticated;`
- `GRANT INSERT TO anon, authenticated;`
- `GRANT SELECT, UPDATE TO authenticated;`
- **Policy `job_applications_public_insert`:**
  - `FOR INSERT TO anon, authenticated WITH CHECK ("status" = 'Application Received' AND LENGTH(TRIM("application_reference")) > 0 AND LENGTH(TRIM("full_name")) > 0 AND LENGTH(TRIM("email")) > 0 AND LENGTH(TRIM("phone")) > 0 AND LENGTH(TRIM("position")) > 0)`
- **Policy `job_applications_admin_select`:**
  - `FOR SELECT TO authenticated USING ("public"."is_authorized_admin"())`
- **Policy `job_applications_admin_update`:**
  - `FOR UPDATE TO authenticated USING ("public"."is_authorized_admin"()) WITH CHECK ("public"."is_authorized_admin"())`

---

## 7. STORAGE BUCKETS & POLICIES

- **Bucket Name:** `job-applications`
- **Public Visibility:** `false` (Strictly Private)
- **File Size Limit:** `5242880` bytes (5 MB)
- **Allowed MIME Types:**
  - `application/pdf`
  - `application/msword` (.doc)
  - `application/vnd.openxmlformats-officedocument.wordprocessingml.document` (.docx)
  - `image/jpeg`
  - `image/png`
- **Subdirectories:**
  - `cvs/YYYY-MM-DD/<uuid>.<ext>`
  - `certificates/YYYY-MM-DD/<uuid>.<ext>`
- **Access Pattern:**
  - Uploads are performed server-side via `server/routes/jobs.js` using `SUPABASE_SERVICE_ROLE_KEY`.
  - Viewing/downloading is strictly protected: `server/services/storage.js` creates a short-lived (60-second) signed URL only for authenticated admins who call `/api/admin/job-applications/:id/document/url`.

---

## 8. SUPABASE AUTH & ADMIN AUTHENTICATION

### 8.1 Authentication Architecture
1. **Admin Login:** Handled on client via `supabase.auth.signInWithPassword({ email, password })`.
2. **Access Token Handshake:** The browser receives a signed JWT access token.
3. **Backend Verification:** Every protected request sends `Authorization: Bearer <token>`.
4. **Validation Pipeline (`server/middleware/auth.js`):**
   - Backend calls `supabase.auth.getUser(accessToken)` via the official Supabase Client.
   - It retrieves `user.id` (UUID).
   - It queries `public.admins` WHERE `auth_user_id = user.id`.
   - It checks: `isActive === true` AND `role === 'ADMIN'`.
   - If user does not exist in `public.admins`, it checks whether user's email matches `INITIAL_ADMIN_EMAIL`. If so, it creates/links the administrator row automatically.

### 8.2 Admin User Migration Instructions
Because Supabase Auth stores passwords as securely salted bcrypt/argon2 hashes inside `auth.users`, passwords cannot be decrypted or exported as plaintext.
To migrate the administrator into the new company Supabase project:
1. Open the new Supabase Dashboard:
   `https://supabase.com/dashboard/project/aeejpshndthhqsplrxql/auth/users`
2. Click **Add User** &rarr; **Create User**.
3. Enter the official company administrator email (e.g. `admin@nooralafiya.com`) and a strong, secure password.
4. Set **Auto Confirm User?** to **Yes** (checked).
5. Copy the generated User UID (UUID).
6. To link this user to `public.admins`, either:
   - Run `npm run db:seed` with `INITIAL_ADMIN_EMAIL` set in your local `.env`.
   - OR run this simple SQL in Supabase SQL Editor:
     ```sql
     INSERT INTO "public"."admins" ("auth_user_id", "name", "email", "role", "is_active")
     VALUES (
       '<COPIED_USER_UID>',
       'NOOR AL AFIYA Administrator',
       'admin@nooralafiya.com',
       'ADMIN',
       true
     )
     ON CONFLICT ("auth_user_id") DO UPDATE SET
       "is_active" = true,
       "role" = 'ADMIN';
     ```

---

## 9. REQUIRED ENVIRONMENT VARIABLES & SECURITY

| Variable | Scope | Secret? | Required In | Description / Example |
|---|---|---|---|---|
| `DATABASE_URL` | Server | **SECRET** | Local `.env`, Vercel | Transaction pooler URL on port 6543 (append `?pgbouncer=true`) |
| `DIRECT_URL` | Server (build/migrate) | **SECRET** | Local `.env`, Vercel | Session pooler / Direct connection on port 5432 |
| `VITE_SUPABASE_URL` | Client (Vite) | Public | Local `.env`, Vercel | `https://aeejpshndthhqsplrxql.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | Client (Vite) | Public | Local `.env`, Vercel | `sb_publishable_ByUctneCsWN5NB8kg2y4Ug__Z5ZvNC7` |
| `SUPABASE_URL` | Server | Public/Internal | Local `.env`, Vercel | `https://aeejpshndthhqsplrxql.supabase.co` |
| `SUPABASE_ANON_KEY` | Server | Public/Internal | Local `.env`, Vercel | `sb_publishable_ByUctneCsWN5NB8kg2y4Ug__Z5ZvNC7` |
| `SUPABASE_SERVICE_ROLE_KEY` | Server | **CRITICAL SECRET** | Local `.env`, Vercel | Rotated company secret key (Never expose in browser!) |
| `SUPABASE_STORAGE_BUCKET`| Server | Non-secret | Local `.env`, Vercel | `job-applications` |
| `NODE_ENV` | Server | Non-secret | Local `.env`, Vercel | `production` (or `development` locally) |
| `PORT` | Server | Non-secret | Local `.env` | `4000` |
| `CORS_ORIGIN` | Server | Non-secret | Local `.env`, Vercel | Allowed origins (e.g. `https://bahrain-nursing-care.vercel.app`) |
| `SESSION_SECRET` | Server | **SECRET** | Local `.env`, Vercel | Random 64-char hex string for HMAC signing |
| `INITIAL_ADMIN_EMAIL` | Server | Non-secret | Local `.env`, Vercel | Authorized admin email for initial seed |
| `INITIAL_ADMIN_NAME` | Server | Non-secret | Local `.env`, Vercel | Admin display name |
| `VITE_API_BASE_URL` | Client | Non-secret | Local `.env`, Vercel | Leave empty for same-origin Vercel deployment |

---

## 10. DATABASE CONNECTION & MIGRATION EXECUTION

### 10.1 Retrieving Database Connection Strings
In Supabase Dashboard for project `aeejpshndthhqsplrxql`:
1. Click **Connect** (top navigation bar) &rarr; Select **Prisma**.
2. Note the two connection strings:
   - **DATABASE_URL (Transaction Pooler - port 6543):**
     ```
     postgresql://postgres.aeejpshndthhqsplrxql:[YOUR-PASSWORD]@aws-0-[REGION].pooler.supabase.com:6543/postgres?pgbouncer=true
     ```
   - **DIRECT_URL (Session Pooler / Direct - port 5432):**
     ```
     postgresql://postgres.aeejpshndthhqsplrxql:[YOUR-PASSWORD]@aws-0-[REGION].pooler.supabase.com:5432/postgres
     ```

### 10.2 Applying Migrations via Prisma
When ready to migrate, set `DATABASE_URL` and `DIRECT_URL` in `.env` and run:
```bash
npx prisma migrate deploy
```
*Why `npx prisma migrate deploy`?*
- It applies existing migration files (`20261101000000`, `20261101010000`, `20261102000000`) in sequence without prompting for a reset.
- It records migration checksums in `public._prisma_migrations`.
- It is 100% safe and non-destructive.

### 10.3 Alternative SQL Initialization
If CLI migration is blocked by network firewalls, the prepared file:
`prisma/company_supabase_schema.sql`
can be pasted directly into **Supabase Dashboard &rarr; SQL Editor &rarr; Run**.
After executing, mark migrations applied in Prisma:
```bash
npx prisma migrate resolve --applied 20261101000000_init_supabase_schema
npx prisma migrate resolve --applied 20261101010000_supabase_admin_auth_and_rls
npx prisma migrate resolve --applied 20261102000000_complete_rls_policies
```

---

## 11. CUSTOMER DATA MIGRATION PLAN

To ensure zero customer data loss from the personal Supabase project:

### Step 1: Export Customer Data from the Source Project
In the personal Supabase SQL Editor (or via `pg_dump`), export the data for:
1. `public.care_bookings`
2. `public.booking_status_history`
3. `public.contact_enquiries`
4. `public.job_applications`

Export query example (SQL Editor &rarr; Download as CSV or SQL):
```sql
-- 1. Bookings
SELECT * FROM "public"."care_bookings" ORDER BY "created_at" ASC;

-- 2. Status History
SELECT * FROM "public"."booking_status_history" ORDER BY "created_at" ASC;

-- 3. Contact Enquiries
SELECT * FROM "public"."contact_enquiries" ORDER BY "created_at" ASC;

-- 4. Job Applications
SELECT * FROM "public"."job_applications" ORDER BY "created_at" ASC;
```

### Step 2: Import Order into Company Database
Because of foreign-key constraints:
1. First import `public.care_bookings`.
2. Second import `public.booking_status_history` (references `care_bookings.id`).
3. Import `public.contact_enquiries`.
4. Import `public.job_applications`.
5. For `public.admins`, do NOT import old records directly; create the admin user in Supabase Auth first, then link their new `auth_user_id` as described in Section 8.2.

### Step 3: Storage Files Migration
If there are files in the old Supabase storage bucket `job-applications`:
1. Download the contents of bucket `job-applications` from the old Supabase dashboard.
2. In the new company Supabase project, navigate to **Storage &rarr; job-applications**.
3. Upload the files maintaining the identical directory paths (`cvs/...` and `certificates/...`) so existing `cv_path` and `certificate_path` database records match.

---

## 12. VERCEL DEPLOYMENT PREPARATION

### 12.1 Project Settings in Vercel
- **Framework Preset:** Vite
- **Root Directory:** `./`
- **Build Command:** `npm run build` (runs `prisma generate && vite build`)
- **Output Directory:** `dist`
- **Node.js Version:** 20.x or 22.x

### 12.2 Environment Variables to Configure in Vercel
Add under Vercel &rarr; Project Settings &rarr; Environment Variables:
1. `DATABASE_URL` (Secret)
2. `DIRECT_URL` (Secret)
3. `VITE_SUPABASE_URL` = `https://aeejpshndthhqsplrxql.supabase.co`
4. `VITE_SUPABASE_ANON_KEY` = `sb_publishable_ByUctneCsWN5NB8kg2y4Ug__Z5ZvNC7`
5. `SUPABASE_URL` = `https://aeejpshndthhqsplrxql.supabase.co`
6. `SUPABASE_ANON_KEY` = `sb_publishable_ByUctneCsWN5NB8kg2y4Ug__Z5ZvNC7`
7. `SUPABASE_SERVICE_ROLE_KEY` = (Secret)
8. `SUPABASE_STORAGE_BUCKET` = `job-applications`
9. `NODE_ENV` = `production`
10. `SESSION_SECRET` = (Secret 64-char string)
11. `CORS_ORIGIN` = `https://<YOUR-VERCEL-DOMAIN>.vercel.app`
12. `INITIAL_ADMIN_EMAIL` = (Admin email)

---

## 13. VERIFICATION CHECKLIST

- [x] All 5 tables created with exact column names and types.
- [x] Primary keys and foreign keys created (`admins` &rarr; `auth.users`, `booking_status_history` &rarr; `care_bookings`).
- [x] Indexes created on `booking_reference`, `status`, `created_at DESC`, `phone`, and `auth_user_id`.
- [x] Database functions `is_authorized_admin()` and `track_booking_by_reference()` compiled and active.
- [x] RLS enabled on all 6 tables and 12 policies active.
- [x] Private bucket `job-applications` created with 5 MB limit and permitted MIME types.
- [x] Admin user created in Supabase Auth and confirmed (`nooralafiyahomecare@gmail.com`).
- [x] Admin user linked in `public.admins` with `role = 'ADMIN'` and `is_active = true`.
- [ ] Customer booking records imported without ID changes (if migrating from old project).
- [ ] Storage documents migrated if applicable.
- [x] Admin login verified via client auth (`signInWithPassword` successful).
- [ ] Booking tracking verified via reference code (`/track` or header lookup).
- [ ] Booking submission tested (creates record with `Pending Verification`).
- [ ] Contact form submission tested (creates record with `New`).
- [ ] Job application submission tested with CV upload.
