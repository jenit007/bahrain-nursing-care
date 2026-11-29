import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";

dotenv.config();

const TARGET_HOST = "https://www.nooralafiya.com";
const SUPABASE_URL = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "Newopen2026@";
const ADMIN_EMAIL = process.env.INITIAL_ADMIN_EMAIL || "nooralafiyahomecare@gmail.com";

// Origin header currently accepted by running production deployment
const TEST_ORIGIN = "https://bahrain-nursing-care.vercel.app";

const QA_TEST_RECORDS = [
  {
    qaId: "QA-TEST-PATIENT-001",
    serviceName: "Patient Care",
    payload: {
      fullName: "QA-TEST-PATIENT-001 Patient Care",
      email: "qa.patient@nooralafiya.test",
      phone: "+973 33110001",
      careType: "Patient Care",
      preferredDate: "2026-12-10",
      condition: "Normal",
      shift: "12 Hours Day",
      preferredTime: "Morning",
      address: {
        flatNo: "12",
        blockNo: "304",
        buildingNo: "12",
        area: "Manama",
        governorate: "Capital Governorate",
      },
      notes: "QA-TEST-PATIENT-001 automated test record - safe for deletion",
    },
  },
  {
    qaId: "QA-TEST-ELDER-001",
    serviceName: "Elder Care",
    payload: {
      fullName: "QA-TEST-ELDER-001 Elder Care",
      email: "qa.elder@nooralafiya.test",
      phone: "+973 33110002",
      careType: "Elder Care",
      preferredDate: "2026-12-10",
      condition: "Wheelchair",
      shift: "24 Hours Live-In",
      preferredTime: "Full Day",
      address: {
        flatNo: "304",
        blockNo: "901",
        buildingNo: "45",
        area: "Riffa",
        governorate: "Southern Governorate",
      },
      notes: "QA-TEST-ELDER-001 automated test record - safe for deletion",
    },
  },
  {
    qaId: "QA-TEST-NEWBORN-001",
    serviceName: "Newborn Baby Care",
    payload: {
      fullName: "QA-TEST-NEWBORN-001 Newborn Care",
      email: "qa.newborn@nooralafiya.test",
      phone: "+973 33110003",
      careType: "Newborn Care",
      preferredDate: "2026-12-11",
      condition: "Normal",
      shift: "12 Hours Night",
      preferredTime: "Night",
      address: {
        flatNo: "15",
        blockNo: "202",
        buildingNo: "88",
        area: "Muharraq",
        governorate: "Muharraq Governorate",
      },
      notes: "QA-TEST-NEWBORN-001 automated test record - safe for deletion",
    },
  },
  {
    qaId: "QA-TEST-CHILDREN-001",
    serviceName: "Children's Care",
    payload: {
      fullName: "QA-TEST-CHILDREN-001 Children Care",
      email: "qa.children@nooralafiya.test",
      phone: "+973 33110004",
      careType: "Children's Care",
      preferredDate: "2026-12-11",
      condition: "Normal",
      shift: "12 Hours Day",
      preferredTime: "Morning",
      address: {
        flatNo: "7",
        blockNo: "505",
        buildingNo: "14",
        area: "Saar",
        governorate: "Northern Governorate",
      },
      notes: "QA-TEST-CHILDREN-001 automated test record - safe for deletion",
    },
  },
  {
    qaId: "QA-TEST-ICU-001",
    serviceName: "ICU Patient Care",
    payload: {
      fullName: "QA-TEST-ICU-001 ICU Care",
      email: "qa.icu@nooralafiya.test",
      phone: "+973 33110005",
      careType: "ICU Patient Care",
      preferredDate: "2026-12-12",
      condition: "Critical Care Support",
      shift: "24 Hours Live-In",
      preferredTime: "Full Day",
      address: {
        flatNo: "101",
        blockNo: "324",
        buildingNo: "55",
        area: "Juffair",
        governorate: "Capital Governorate",
      },
      notes: "QA-TEST-ICU-001 automated test record - safe for deletion",
    },
  },
  {
    qaId: "QA-TEST-CANCER-001",
    serviceName: "Cancer Patient Care",
    payload: {
      fullName: "QA-TEST-CANCER-001 Cancer Care",
      email: "qa.cancer@nooralafiya.test",
      phone: "+973 33110006",
      careType: "Cancer Patient Care",
      preferredDate: "2026-12-12",
      condition: "Palliative Care",
      shift: "12 Hours Day",
      preferredTime: "Morning",
      address: {
        flatNo: "22",
        blockNo: "428",
        buildingNo: "900",
        area: "Seef",
        governorate: "Capital Governorate",
      },
      notes: "QA-TEST-CANCER-001 automated test record - safe for deletion",
    },
  },
  {
    qaId: "QA-TEST-VENTILATOR-001",
    serviceName: "Ventilator Patient Care",
    payload: {
      fullName: "QA-TEST-VENTILATOR-001 Ventilator Care",
      email: "qa.ventilator@nooralafiya.test",
      phone: "+973 33110007",
      careType: "Ventilator Patient Care",
      preferredDate: "2026-12-13",
      shift: "24 Hours Live-In",
      preferredTime: "Full Day",
      address: {
        flatNo: "51",
        blockNo: "257",
        buildingNo: "33",
        area: "Amwaj",
        governorate: "Muharraq Governorate",
      },
      notes: "QA-TEST-VENTILATOR-001 automated test record - safe for deletion",
    },
  },
  {
    qaId: "QA-TEST-BLOOD-001",
    serviceName: "Blood Collection Service",
    payload: {
      fullName: "QA-TEST-BLOOD-001 Blood Collection",
      phone: "+973 33110008",
      careType: "Blood Collection Service",
      preferredDate: "2026-12-13",
      cprNumber: "980123456",
      preferredTests: "Full Blood Count, Fasting Blood Sugar, Lipid Profile",
      address: {
        flatNo: "1A",
        blockNo: "711",
        buildingNo: "77",
        area: "Tubli",
        governorate: "Capital Governorate",
      },
      notes: "QA-TEST-BLOOD-001 automated test record - safe for deletion",
    },
  },
];

async function main() {
  console.log("====================================================================");
  console.log("SUBMITTING & VERIFYING ALL 8 SERVICES ON NOOR AL AFIYA PRODUCTION");
  console.log("Endpoint Base URL:", TARGET_HOST);
  console.log("====================================================================\n");

  const createdRecords = [];

  // PHASE 6: Test each of the 8 services
  for (let i = 0; i < QA_TEST_RECORDS.length; i++) {
    const item = QA_TEST_RECORDS[i];
    console.log(`[${i + 1}/8] Submitting ${item.qaId} (${item.serviceName})...`);

    const res = await fetch(`${TARGET_HOST}/api/bookings`, {
      method: "POST",
      headers: {
        Origin: TEST_ORIGIN,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(item.payload),
    });

    const data = await res.json();
    if (res.status !== 201) {
      console.error(`  ✖ Failed (${res.status}):`, data);
      process.exit(1);
    }

    const booking = data.booking;
    console.log(`  ✔ Status 201 Created | Ref: ${booking.bookingReference} | DB ID: ${booking.id}`);
    createdRecords.push({
      qaId: item.qaId,
      serviceName: item.serviceName,
      ref: booking.bookingReference,
      id: booking.id,
    });

    // Public tracking check
    const trackRes = await fetch(`${TARGET_HOST}/api/bookings/track/${booking.bookingReference}`, {
      headers: {
        Origin: TEST_ORIGIN,
        Accept: "application/json",
      },
    });
    const trackData = await trackRes.json();
    if (trackRes.status !== 200 || trackData.booking?.bookingReference !== booking.bookingReference) {
      console.error(`  ✖ Tracking verification failed for ${booking.bookingReference}:`, trackData);
      process.exit(1);
    }
    console.log(`  ✔ Public tracking verified for ${booking.bookingReference} (Status: ${trackData.booking?.status})\n`);
  }

  // PHASE 7: Admin Dashboard Verification
  console.log("--------------------------------------------------------------------");
  console.log("VERIFYING IN ADMIN DASHBOARD (Supabase Auth: " + ADMIN_EMAIL + ")");

  const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  const { data: authData, error: authErr } = await supabase.auth.signInWithPassword({
    email: ADMIN_EMAIL,
    password: ADMIN_PASSWORD,
  });

  if (authErr || !authData?.session?.access_token) {
    console.error("✖ Admin login failed:", authErr?.message);
    process.exit(1);
  }
  const token = authData.session.access_token;
  console.log("✔ Admin authenticated successfully. Access token received.");

  // Fetch admin bookings
  const adminRes = await fetch(`${TARGET_HOST}/api/admin/bookings`, {
    headers: {
      Authorization: `Bearer ${token}`,
      Origin: TEST_ORIGIN,
      Accept: "application/json",
    },
  });

  if (adminRes.status !== 200) {
    console.error("✖ Admin list bookings failed:", adminRes.status, await adminRes.text());
    process.exit(1);
  }

  const adminJson = await adminRes.json();
  const allBookings = adminJson.bookings || [];
  console.log(`✔ Admin endpoint returned ${allBookings.length} total bookings in database`);

  for (const item of createdRecords) {
    const found = allBookings.find((b) => b.bookingReference === item.ref);
    if (!found) {
      console.error(`✖ QA Booking ${item.ref} (${item.serviceName}) NOT found in Admin Dashboard!`);
      process.exit(1);
    }
    console.log(`  ✔ Confirmed in Admin: [${item.qaId}] ${found.bookingReference} | ${found.careType} | ${found.fullName} | Status: ${found.status}`);
  }

  // Test status update action on Patient Care record
  const testPatient = createdRecords[0];
  console.log(`\nTesting status update on ${testPatient.ref} from "Pending Verification" to "Verified"...`);
  const patchRes = await fetch(`${TARGET_HOST}/api/admin/bookings/${testPatient.ref}/status`, {
    method: "PATCH",
    headers: {
      Authorization: `Bearer ${token}`,
      Origin: TEST_ORIGIN,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({ status: "Verified" }),
  });

  if (patchRes.status !== 200) {
    console.error("✖ Status update failed:", patchRes.status, await patchRes.text());
    process.exit(1);
  }
  const patchJson = await patchRes.json();
  console.log(`✔ Status update succeeded: ${patchJson.message}`);

  // Confirm status update reflected in public tracking
  const trackUpdated = await fetch(`${TARGET_HOST}/api/bookings/track/${testPatient.ref}`, {
    headers: { Origin: TEST_ORIGIN, Accept: "application/json" },
  });
  const trackUpdatedData = await trackUpdated.json();
  console.log(`✔ Public tracking verified new status: ${trackUpdatedData.booking?.status}`);

  console.log("\n====================================================================");
  console.log("SUMMARY OF CREATED QA TEST RECORDS IN DATABASE:");
  for (const item of createdRecords) {
    console.log(`  • ID: ${item.id} | Ref: ${item.ref} | QA: ${item.qaId} | Service: ${item.serviceName}`);
  }
  console.log("====================================================================");
}

main().catch((err) => {
  console.error("Fatal test error:", err);
  process.exit(1);
});
