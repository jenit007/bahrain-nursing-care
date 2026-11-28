import test from "node:test";
import assert from "node:assert/strict";
import { createClient } from "@supabase/supabase-js";
import { prisma } from "../server/db.js";

const BASE_URL = process.env.BASE_URL || process.env.LOCAL_API_BASE || "http://localhost:5173";
const SUPABASE_URL = "https://aeejpshndthhqsplrxql.supabase.co";
const SUPABASE_KEY = "sb_publishable_ByUctneCsWN5NB8kg2y4Ug__Z5ZvNC7";

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

// Track IDs created during testing for clean teardown
const createdBookingIds = [];
const createdEnquiryIds = [];
const createdJobIds = [];
let adminAccessToken = null;

test.before(async () => {
  // Login as admin to get bearer token
  const { data, error } = await supabase.auth.signInWithPassword({
    email: "nooralafiyahomecare@gmail.com",
    password: process.env.ADMIN_PASSWORD || process.env.INITIAL_ADMIN_PASSWORD || "",
  });
  assert.equal(error, null, `Admin login failed: ${error?.message}`);
  assert.ok(data?.session?.access_token, "No access token received");
  adminAccessToken = data.session.access_token;
});

test.after(async () => {
  // Clean up all QA test records by exact IDs
  try {
    if (createdBookingIds.length > 0) {
      await prisma.bookingStatusHistory.deleteMany({
        where: { bookingId: { in: createdBookingIds } },
      }).catch(() => {});
      await prisma.careBooking.deleteMany({
        where: { id: { in: createdBookingIds } },
      }).catch(() => {});
      console.log(`Cleaned up ${createdBookingIds.length} QA booking records.`);
    }

    if (createdEnquiryIds.length > 0) {
      await prisma.contactEnquiry.deleteMany({
        where: { id: { in: createdEnquiryIds } },
      }).catch(() => {});
      console.log(`Cleaned up ${createdEnquiryIds.length} QA contact enquiries.`);
    }

    if (createdJobIds.length > 0) {
      await prisma.jobApplication.deleteMany({
        where: { id: { in: createdJobIds } },
      }).catch(() => {});
      console.log(`Cleaned up ${createdJobIds.length} QA job applications.`);
    }
  } catch (err) {
    console.warn("Teardown database cleanup notice:", err?.message || err);
  } finally {
    await prisma.$disconnect().catch(() => {});
  }
});

test("API: Health Check returns 200 and connected status", async () => {
  const res = await fetch(`${BASE_URL}/api/health`);
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.equal(data.status, "ok");
  assert.equal(data.database, "connected");
});

test("Security: Admin endpoints reject unauthenticated requests (401)", async () => {
  const res = await fetch(`${BASE_URL}/api/admin/dashboard`);
  assert.equal(res.status, 401);
  const data = await res.json();
  assert.ok(data.error.includes("Authentication required"));
});

test("Security: Admin endpoint accepts valid admin Bearer token (200)", async () => {
  const res = await fetch(`${BASE_URL}/api/admin/auth/me`, {
    headers: { Authorization: `Bearer ${adminAccessToken}` },
  });
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.equal(data.admin.email, "nooralafiyahomecare@gmail.com");
  assert.equal(data.admin.role, "ADMIN");
  assert.equal(data.admin.isActive, true);
});

test("Admin: Dashboard stats return valid metrics", async () => {
  const res = await fetch(`${BASE_URL}/api/admin/dashboard`, {
    headers: { Authorization: `Bearer ${adminAccessToken}` },
  });
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.ok(data.stats);
  assert.equal(typeof data.stats.totalBookings, "number");
  assert.equal(typeof data.stats.totalEnquiries, "number");
  assert.equal(typeof data.stats.totalApplications, "number");
});

// Test All 8 Services
const SERVICES_TO_TEST = [
  {
    careType: "Patient Care",
    condition: "Bedridden",
    shift: "12h",
    preferredTime: "Morning",
  },
  {
    careType: "Elder Care",
    condition: "Wheelchair",
    shift: "24h",
    preferredTime: "Evening",
  },
  {
    careType: "Newborn Baby Care",
    condition: "Normal",
    shift: "12h",
    preferredTime: "Night",
  },
  {
    careType: "Children's Care",
    condition: "Normal",
    shift: "12h",
    preferredTime: "Morning",
  },
  {
    careType: "ICU Patient Care",
    condition: "Critical Care Support",
    shift: "24h",
    preferredTime: "Full Day",
  },
  {
    careType: "Cancer Patient Care",
    condition: "Palliative Care",
    shift: "12h",
    preferredTime: "Morning",
  },
  {
    careType: "Ventilator Patient Care",
    condition: "",
    shift: "24h",
    preferredTime: "Full Day",
  },
  {
    careType: "Blood Collection Service",
    condition: "",
    shift: "",
    preferredTime: "",
    cprNumber: "900112345",
    preferredTests: "Complete Blood Count, Lipid Profile",
  },
];

const RUN_ID = Date.now().toString().slice(-4);

for (const [index, s] of SERVICES_TO_TEST.entries()) {
  test(`Service Booking [${index + 1}/8]: ${s.careType} successful submission & DB storage`, async () => {
    const payload = {
      fullName: `NOOR QA TEST USER ${index + 1}`,
      email: `qa-test-${RUN_ID}-${index + 1}@nooralafiya.test`,
      phone: `+97339${RUN_ID}${String(index).padStart(2, "0")}`,
      careType: s.careType,
      preferredDate: "2026-12-01",
      condition: s.condition,
      shift: s.shift,
      preferredTime: s.preferredTime,
      cprNumber: s.cprNumber || "",
      preferredTests: s.preferredTests || "",
      urgency: "Normal",
      address: {
        flatNo: "12",
        buildingNo: "345",
        area: "Manama",
        governorate: "Capital",
      },
      additionalNotes: `QA-TEST-2026-${String(index + 1).padStart(3, "0")} Automated verification note`,
    };

    const res = await fetch(`${BASE_URL}/api/bookings`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    assert.equal(res.status, 201, `Failed to submit for ${s.careType}`);
    const data = await res.json();
    assert.ok(data.booking);
    assert.ok(data.booking.bookingReference.startsWith("REQ-"));
    assert.equal(data.booking.fullName, payload.fullName);
    assert.equal(data.booking.careType, s.careType);
    assert.equal(data.booking.status, "Pending Verification");

    // Verify in PostgreSQL directly
    const stored = await prisma.careBooking.findUnique({
      where: { bookingReference: data.booking.bookingReference },
    });
    assert.ok(stored, "Record not found in PostgreSQL!");
    assert.equal(stored.fullName, payload.fullName);
    assert.equal(stored.careType, s.careType);
    assert.equal(stored.status, "Pending Verification");
    createdBookingIds.push(stored.id);

    // Verify Public Tracking Endpoint
    const trackRes = await fetch(`${BASE_URL}/api/bookings/track/${data.booking.bookingReference}`);
    assert.equal(trackRes.status, 200);
    const trackData = await trackRes.json();
    assert.equal(trackData.booking.bookingReference, data.booking.bookingReference);
    assert.equal(trackData.booking.status, "Pending Verification");
  });
}

test("Validation: Care Booking catches missing required fields", async () => {
  // Missing full name, invalid phone, missing address
  const res = await fetch(`${BASE_URL}/api/bookings`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      careType: "Patient Care",
      phone: "123", // too short
      preferredDate: "invalid-date",
      address: {},
    }),
  });
  assert.equal(res.status, 400);
  const data = await res.json();
  assert.ok(data.details.fullName);
  assert.ok(data.details.phone);
  assert.ok(data.details.preferredDate);
  assert.ok(data.details.address);
});

test("Validation: Blood Collection catches missing CPR and Preferred Tests", async () => {
  const res = await fetch(`${BASE_URL}/api/bookings`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      fullName: "QA User",
      phone: "+97339009999",
      careType: "Blood Collection Service",
      preferredDate: "2026-12-05",
      address: { flatNo: "1", buildingNo: "2", area: "Riffa" },
      // cprNumber and preferredTests missing
    }),
  });
  assert.equal(res.status, 400);
  const data = await res.json();
  assert.ok(data.details.cprNumber);
  assert.ok(data.details.preferredTests);
});

test("Security & Duplicate Prevention: Rejects rapid duplicate bookings (409)", async () => {
  const payload = {
    fullName: "NOOR QA DUPLICATE TEST",
    phone: `+97339${RUN_ID}99`,
    careType: "Elder Care",
    preferredDate: "2026-12-10",
    address: { flatNo: "5", buildingNo: "10", area: "Muharraq" },
  };

  const res1 = await fetch(`${BASE_URL}/api/bookings`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  assert.equal(res1.status, 201);
  const data1 = await res1.json();
  const stored1 = await prisma.careBooking.findUnique({
    where: { bookingReference: data1.booking.bookingReference },
  });
  if (stored1) createdBookingIds.push(stored1.id);

  // Exact duplicate submission immediately
  const res2 = await fetch(`${BASE_URL}/api/bookings`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  assert.equal(res2.status, 409);
  const data2 = await res2.json();
  assert.ok(data2.error.includes("matching care booking was just submitted"));
});

test("Admin: Status Update workflow & Status History tracking", async () => {
  const bookingId = createdBookingIds[0];
  assert.ok(bookingId, "No test booking ID available");

  // Update to 'Verified'
  const updateRes = await fetch(`${BASE_URL}/api/admin/bookings/${bookingId}/status`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${adminAccessToken}`,
    },
    body: JSON.stringify({ status: "Verified" }),
  });
  assert.equal(updateRes.status, 200);
  const updateData = await updateRes.json();
  assert.equal(updateData.booking.status, "Verified");

  // Verify status history was created in DB
  const history = await prisma.bookingStatusHistory.findMany({
    where: { bookingId },
  });
  assert.ok(history.length >= 1);
  assert.equal(history[0].newStatus, "Verified");
});

test("Contact Enquiry: Submission, validation, DB storage, and admin management", async () => {
  // Test validation error
  const invalidRes = await fetch(`${BASE_URL}/api/contact`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ fullName: "A" }),
  });
  assert.equal(invalidRes.status, 400);

  // Valid submission
  const validRes = await fetch(`${BASE_URL}/api/contact`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      fullName: "NOOR QA CONTACT TEST",
      email: `qa-contact-${RUN_ID}@nooralafiya.test`,
      phone: `+97339${RUN_ID}88`,
      subject: `Nursing Inquiry QA ${RUN_ID}`,
      message: "This is an automated QA test message for contact enquiries.",
    }),
  });
  assert.equal(validRes.status, 201);
  const data = await validRes.json();
  assert.ok(data.enquiryId);
  createdEnquiryIds.push(data.enquiryId);

  // Admin list enquiries
  const adminRes = await fetch(`${BASE_URL}/api/admin/enquiries`, {
    headers: { Authorization: `Bearer ${adminAccessToken}` },
  });
  assert.equal(adminRes.status, 200);
  const adminData = await adminRes.json();
  assert.ok(Array.isArray(adminData.enquiries));
  const found = adminData.enquiries.find((e) => e.id === data.enquiryId);
  assert.ok(found, "Enquiry not found in admin list");

  // Admin update status to 'In Progress'
  const patchRes = await fetch(`${BASE_URL}/api/admin/enquiries/${data.enquiryId}/status`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${adminAccessToken}`,
    },
    body: JSON.stringify({ status: "In Progress" }),
  });
  assert.equal(patchRes.status, 200);
});

test("Job Application: Submission, validation, DB storage, and admin review", async () => {
  // Valid JSON application
  const res = await fetch(`${BASE_URL}/api/jobs/apply`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      fullName: "NOOR QA APPLICANT",
      email: `qa-applicant-${RUN_ID}@nooralafiya.test`,
      phone: `+97339${RUN_ID}77`,
      cprNo: "850123456",
      address: "Manama, Bahrain",
      position: "Registered Nurse",
      experience: "3-5 years",
      qualification: "BSc in Nursing",
      availability: "Full-Time 24h",
      message: "Automated QA applicant cover note",
    }),
  });

  assert.equal(res.status, 201);
  const data = await res.json();
  assert.ok(data.application);
  assert.ok(data.application.applicationReference.startsWith("JOB-"));

  // Check DB
  const appInDb = await prisma.jobApplication.findUnique({
    where: { applicationReference: data.application.applicationReference },
  });
  assert.ok(appInDb);
  createdJobIds.push(appInDb.id);

  // Admin review
  const adminJobsRes = await fetch(`${BASE_URL}/api/admin/job-applications`, {
    headers: { Authorization: `Bearer ${adminAccessToken}` },
  });
  assert.equal(adminJobsRes.status, 200);
  const adminJobsData = await adminJobsRes.json();
  const matchedJob = adminJobsData.applications.find(
    (a) => a.id === data.application.applicationReference
  );
  assert.ok(matchedJob, "Job application not found in admin list");
});
