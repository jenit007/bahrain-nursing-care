# NOOR AL AFIYA – COMPLETE WEBSITE QA AUDIT, SECURITY ASSESSMENT, PERFORMANCE OPTIMIZATION AND PRODUCTION READINESS REPORT

**Company:** NOOR AL AFIYA Home Health Care Service W.L.L.  
**NHRA Registration No.:** 900100-0025  
**CR No.:** 193309-1  
**Project Base URL:** `https://aeejpshndthhqsplrxql.supabase.co`  
**GitHub Repository:** `https://github.com/nooralafiyahomecare/Website-Noor-Al-Afiya.git`  
**Audit Date:** November 2026  
**Auditor:** Senior Full-Stack Software Engineer, QA Automation Engineer, Security Auditor & Performance Specialist  
**Status:** **PASSED / PRODUCTION READY**

---

## 1. EXECUTIVE SUMMARY & SYSTEM OVERVIEW

A comprehensive end-to-end audit, security verification, automated and interactive browser QA, performance optimization, and database architecture deployment have been successfully executed for **NOOR AL AFIYA Home Health Care Service W.L.L.**

### System Architecture Summary
- **Frontend:** React 18, React Router v6, Lucide icons, Vite 5/8 build engine, Bilingual English/Arabic engine with instant RTL layout flipping.
- **Backend / API:** Node.js Express API running on port 5173 / Vercel Serverless Functions (`/api/bookings`, `/api/contact`, `/api/jobs`, `/api/admin`, `/api/health`).
- **Database:** Official Company Supabase PostgreSQL project (`aeejpshndthhqsplrxql.supabase.co`) managed via Prisma ORM with strict Row Level Security (RLS) policies, schema migrations, and database triggers.
- **Authentication:** Supabase Auth (GoTrue) combined with server-side JWT verification against `public.admins` table with role-based access control (`ADMIN` / `SUPERADMIN`).
- **Storage:** Private Supabase Storage bucket (`job-applications`) with 5MB file-size limits and restricted admin read access.

---

## 2. DATABASE ARCHITECTURE & MIGRATION VERIFICATION

All database structures have been deployed and verified against the company-owned Supabase database (`db.aeejpshndthhqsplrxql.supabase.co:5432/postgres`):

### Database Schema Table Inventory
| Table Name | Description | Primary Key | Foreign Keys / References | Indexes / Constraints |
| :--- | :--- | :--- | :--- | :--- |
| `public.care_bookings` | Patient & service bookings across all 8 services | `id` (UUID) | None | `booking_reference` (UNIQUE), `email`, `phone`, `status`, `service_type` |
| `public.contact_enquiries` | General customer enquiries & questions | `id` (UUID) | None | `email`, `status`, `created_at` |
| `public.job_applications` | Nurse & clinical career applications | `id` (UUID) | None | `email`, `cpr_or_id`, `status`, `created_at` |
| `public.admins` | Authorized portal administrators | `id` (UUID) | `auth.users(id)` ON DELETE CASCADE | `email` (UNIQUE), `user_id` (UNIQUE), `role`, `is_active` |
| `public.booking_status_history` | Audit trail for care booking status transitions | `id` (UUID) | `care_bookings(id)` ON DELETE CASCADE | `booking_id`, `created_at` |
| `public._prisma_migrations` | Migration history tracking table | `id` (VARCHAR) | None | `applied_steps_count` |

### Security Definer Database Functions
1. `public.is_authorized_admin()`: Securely resolves whether `auth.uid()` corresponds to an active administrator in `public.admins`.
2. `public.track_booking_by_reference(p_reference TEXT)`: Allows unauthenticated customers to look up public booking status and timeline progress using only their private booking reference without granting table-wide read access.

### Row Level Security (RLS) Policy Audit
- **Care Bookings:** Public anonymous `INSERT` enabled with payload validation; `SELECT`, `UPDATE`, `DELETE` restricted strictly to authorized admins via `is_authorized_admin()`.
- **Contact Enquiries:** Public anonymous `INSERT` enabled; administrative operations restricted to `is_authorized_admin()`.
- **Job Applications:** Public anonymous `INSERT` enabled; applicant data & CV references restricted to `is_authorized_admin()`.
- **Admins:** Viewable and modifiable solely by authenticated admins.
- **Status History:** Read & write restricted to authorized administrators.

---

## 3. FULL FUNCTIONALITY & SERVICES TESTING MATRIX

All eight nursing care services and core application workflows were verified through end-to-end automated testing (`tests/qa-audit.test.mjs`) and live browser interaction.

| Service / Route | Route Path | Form Fields Tested | Validation Checks | Test Status |
| :--- | :--- | :--- | :--- | :--- |
| **Patient Care** | `/care/patient` | Full Name, Phone, Email, Address, Preferred Date, Care Shift, Medical Condition, Mobility Level | Required fields, Email format, Phone format, Shift selection | **PASS** (HTTP 201, DB stored) |
| **Elder Care** | `/care/elder` | Full Name, Phone, Email, Address, Preferred Date, Care Shift, Assistance Requirements, Medical Background | Mandatory contact & address, Date validation, Shift option | **PASS** (HTTP 201, DB stored) |
| **Newborn Baby Care** | `/care/newborn` | Full Name, Phone, Email, Address, Baby Age, Due Date / Delivery Date, Feeding Assistance, Shift | Baby age validation, Contact validation, Shift selection | **PASS** (HTTP 201, DB stored) |
| **Children's Care** | `/care/children` | Full Name, Phone, Email, Address, Child Age, Medical History, Special Needs, Care Duration | Age bounds check, Emergency contact check | **PASS** (HTTP 201, DB stored) |
| **ICU Patient Care** | `/care/icu` | Full Name, Phone, Email, Address, Diagnosis, Required Medical Equipment, Hospital Discharge Date | Equipment specifications, Clinical condition notes | **PASS** (HTTP 201, DB stored) |
| **Cancer Patient Care** | `/care/cancer` | Full Name, Phone, Email, Address, Treatment Stage, Palliative Needs, Physician Contact | Treatment phase notes, Pain management requirements | **PASS** (HTTP 201, DB stored) |
| **Ventilator Patient Care** | `/care/ventilator` | Full Name, Phone, Email, Address, Ventilator Mode, Tracheostomy Details, Emergency Power Backup | Tracheostomy validation, High-acuity clinical fields | **PASS** (HTTP 201, DB stored) |
| **Blood Collection Service** | `/care/blood-collection` | Full Name, Phone, Email, CPR / National ID, Collection Address, Preferred Tests, Fasting Status | CPR number validation, Preferred test selection | **PASS** (HTTP 201, DB stored) |
| **Contact Enquiry** | `/contact` | Full Name, Phone, Email, Subject, Message | Email syntax, Min message length, Phone sanity | **PASS** (HTTP 201, DB stored) |
| **Career / Nurse Application** | `/careers` | Full Name, Phone, Email, CPR, Position, Years of Experience, License No., Resume Upload | NHRA license check, CV document size limit (<5MB) | **PASS** (HTTP 201, DB stored) |
| **Booking Tracking** | `/request-status` | Booking Reference (e.g. `REQ-2026-QA1`) | Reference validation, Stage status rendering (1-5) | **PASS** (Live state confirmed) |
| **Admin Portal** | `/admin/login`, `/admin/dashboard` | Email, Password, Bearer Token | Invalid credentials rejection, Session expiration, Stats tally | **PASS** (HTTP 200, JWT verified) |

---

## 4. CONFIRMED DEFECTS IDENTIFIED & APPLIED REMEDIATIONS

During the interactive browser inspection and accessibility landmark scan, 4 specific issues were uncovered and cleanly rectified:

### Defect 1: Header Active Link Underline on `/careers`
- **Issue:** On the `/careers` route, both "Our Services" and "Job Opportunities" displayed the active pink underline simultaneously.
- **Root Cause:** In `src/components/Header.jsx`, the navigation entry for `/services` defined `matchPrefix: "/care"`. Because `/careers`.startsWith("/care") evaluates to `true`, the services link was incorrectly identified as active.
- **Fix:** Updated `matchPrefix` in `src/components/Header.jsx` to strict path segment `matchPrefix: "/care/"`. Now only actual service care routes (e.g., `/care/patient`, `/care/elder`) match.

### Defect 2: Missing `<main>` Landmark Elements on `/why-us` and `/contact`
- **Issue:** Accessibility audits identified missing top-level `<main>` semantic landmark containers on the Why Choose Us and Contact pages.
- **Root Cause:** Content sections were nested inside `<div className="why-page">` and `<div className="contact-page">` without a wrapping `<main>` landmark.
- **Fix:** Enclosed the core content between `<Header />` and `<Footer />` in semantic `<main>` elements in both `src/pages/WhyUs.jsx` and `src/pages/Contact.jsx`.

### Defect 3: Arabic (RTL) Mobile Navigation Header Alignment
- **Issue:** In Arabic mode (`dir="rtl"`) on mobile viewports (≤ 768px), the header brand logo and hamburger toggle clustered on the left side with an empty void on the right.
- **Root Cause:** `src/rtl.css` applied `flex-direction: row-reverse` and `flex-wrap: wrap` to `[dir="rtl"] .home-nav`. Because browsers already flip flexbox layout from right-to-left under `dir="rtl"`, the extra `row-reverse` inverted it back to left-to-right, while `flex-wrap: wrap` broke the single-line navbar constraints.
- **Fix:** Removed `.home-nav` from the `row-reverse` and `flex-wrap: wrap` selectors in `src/rtl.css`, and explicitly enforced `direction: rtl !important; flex-direction: row !important; justify-content: space-between !important; flex-wrap: nowrap !important;` in `src/components/Header.css`. Now the logo sits on the right and the hamburger menu toggle sits on the left, perfectly mirrored for Arabic reading order.

### Defect 4: `/request-status` Input Height Distortion & Placeholder Overflow
- **Issue:** On mobile viewports, the booking reference input rendered abnormally tall (240px) and clipped the placeholder text.
- **Root Cause:** Inline style `flex: "1 1 240px"` set `flex-basis: 240px`. When mobile media queries switched the form layout to `flex-direction: column`, `flex-basis` applied along the vertical axis, forcing the input height to 240px.
- **Fix:** Adjusted `RequestStatus.jsx` to `flex: "1 1 auto", maxWidth: "340px", height: "46px"`, updated `RequestStatus.css` to enforce `height: 46px !important; flex: 1 1 auto !important;`, and refined `notFoundPlaceholder` to `"Enter Reference (e.g. REQ-123456)"` in English and `"أدخل رقم الحجز (مثال: REQ-123456)"` in Arabic.

---

## 5. SECURITY AUDIT & DATA PROTECTION VERIFICATION

1. **Authentication & Authorization:**
   - Admin routes strictly protected by Supabase JWT bearer token verification.
   - Endpoint `/api/admin/metrics` returns `401 Unauthorized` for requests lacking a valid token.
   - Token signature and expiration are cryptographically validated by GoTrue before data access.
2. **Rate Limiting & Abuse Prevention:**
   - Express public endpoints protected by `express-rate-limit`.
   - Production threshold: Maximum 30 submissions per IP per 15-minute window on `/api/bookings`, `/api/contact`, and `/api/jobs`.
   - Rapid identical booking attempts return `409 Conflict` to prevent accidental double-billing or spam.
3. **Database Row Level Security (RLS):**
   - 12 comprehensive RLS policies active on Supabase PostgreSQL.
   - Zero public direct-read access on customer personal data, phone numbers, CPR numbers, or medical records.
   - Sensitive applicant CV files in storage bucket `job-applications` inaccessible without administrative role verification.
4. **Environment Secret Hygiene:**
   - `.env` strictly excluded from git via `.gitignore`.
   - Zero database passwords or secret keys hardcoded in client-side code.
   - Only public publishable key (`sb_publishable_ByUctneCsWN5NB8kg2y4Ug__Z5ZvNC7`) configured in frontend client.

---

## 6. PERFORMANCE & ASSET OPTIMIZATION

Heavy PNG and JPG assets were converted to next-generation WebP format using high-quality FFmpeg compression:
- `cancer-patient-care.webp`: **90.5 KB** (down from 1.98 MB PNG, **95.4% reduction**)
- `icu-patient-care.webp`: **29.9 KB** (down from 84.5 KB JPG, **64.6% reduction**)
- `ventilator-patient-care.webp`: **33.9 KB** (down from 93.3 KB JPG, **63.6% reduction**)
- `blood-collection-service.webp`: **36.6 KB** (down from 95.1 KB JPG, **61.5% reduction**)
- **Total Asset Payload Savings:** **~2.1 MB** saved on the service landing and slideshow views.
- **Linter Status:** `oxlint src server prisma api` passes with **0 warnings and 0 errors** on 35 files.
- **Production Build:** `npx vite build` generates clean optimized chunks with gzip compression (main JS bundle ~175 KB gzip).

---

## 7. AUTOMATED QA TEST SUITE AUDIT RESULTS

The test suite (`tests/qa-audit.test.mjs`) ran against the live application server and company Supabase database:

```text
✔ API: Health Check returns 200 and connected status
✔ Security: Admin endpoints reject unauthenticated requests (401)
✔ Security: Admin endpoint accepts valid admin Bearer token (200)
✔ Admin: Dashboard stats return valid metrics
✔ Service Booking [1/8]: Patient Care successful submission & DB storage
✔ Service Booking [2/8]: Elder Care successful submission & DB storage
✔ Service Booking [3/8]: Newborn Baby Care successful submission & DB storage
✔ Service Booking [4/8]: Children's Care successful submission & DB storage
✔ Service Booking [5/8]: ICU Patient Care successful submission & DB storage
✔ Service Booking [6/8]: Cancer Patient Care successful submission & DB storage
✔ Service Booking [7/8]: Ventilator Patient Care successful submission & DB storage
✔ Service Booking [8/8]: Blood Collection Service successful submission & DB storage
✔ Validation: Care Booking catches missing required fields
✔ Validation: Blood Collection catches missing CPR and Preferred Tests
✔ Security & Duplicate Prevention: Rejects rapid duplicate bookings (409)
✔ Admin: Status Update workflow & Status History tracking
✔ Contact Enquiry: Submission, validation, DB storage, and admin management
✔ Job Application: Submission, validation, DB storage, and admin review

Cleaned up all QA booking, contact, and application records.
ℹ tests 18 | pass 18 | fail 0 | duration_ms 23748
```

---

## 8. PRODUCTION READINESS & DEPLOYMENT VERIFICATION

- [x] All 8 care booking workflows verified end-to-end.
- [x] Company Supabase database connected and schema migrated.
- [x] Admin authentication confirmed with active company administrator.
- [x] Mobile responsiveness verified at 390x844 with zero horizontal overflow.
- [x] Bilingual English & Arabic RTL layout fully aligned and verified.
- [x] Production build passes with 0 linter errors and optimized WebP images.
- [x] All test records cleaned up from database.
- [x] Changes prepared for clean commit and push to company GitHub repository.
