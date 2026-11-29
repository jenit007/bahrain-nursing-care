import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";

dotenv.config();

const BASE_URL = process.env.TEST_TARGET_URL || "https://www.nooralafiya.com";
const SUPABASE_URL = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "Newopen2026@";
const ADMIN_EMAIL = process.env.INITIAL_ADMIN_EMAIL || "nooralafiyahomecare@gmail.com";

export const QA_SERVICES = [
  {
    qaId: "QA-TEST-PATIENT-001",
    serviceName: "Patient Care",
    origin: "https://www.nooralafiya.com",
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
      notes: "QA synthetic test booking - safe for deletion",
    },
  },
  {
    qaId: "QA-TEST-ELDER-001",
    serviceName: "Elder Care",
    origin: "https://nooralafiya.com",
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
      notes: "QA synthetic test booking - safe for deletion",
    },
  },
  {
    qaId: "QA-TEST-NEWBORN-001",
    serviceName: "Newborn Baby Care",
    origin: "https://www.nooralafiya.com",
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
      notes: "QA synthetic test booking - safe for deletion",
    },
  },
  {
    qaId: "QA-TEST-CHILDREN-001",
    serviceName: "Children's Care",
    origin: "https://nooralafiya.com",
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
      notes: "QA synthetic test booking - safe for deletion",
    },
  },
  {
    qaId: "QA-TEST-ICU-001",
    serviceName: "ICU Patient Care",
    origin: "https://www.nooralafiya.com",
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
      notes: "QA synthetic test booking - safe for deletion",
    },
  },
  {
    qaId: "QA-TEST-CANCER-001",
    serviceName: "Cancer Patient Care",
    origin: "https://nooralafiya.com",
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
      notes: "QA synthetic test booking - safe for deletion",
    },
  },
  {
    qaId: "QA-TEST-VENTILATOR-001",
    serviceName: "Ventilator Patient Care",
    origin: "https://www.nooralafiya.com",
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
      notes: "QA synthetic test booking - safe for deletion",
    },
  },
  {
    qaId: "QA-TEST-BLOOD-001",
    serviceName: "Blood Collection Service",
    origin: "https://nooralafiya.com",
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
      notes: "QA synthetic test booking - safe for deletion",
    },
  },
];

export async function runQaSuite() {
  console.log("====================================================================");
  console.log("RUNNING NOOR AL AFIYA QA SUITE FOR 8 SERVICES");
  console.log("Target URL:", BASE_URL);
  console.log("====================================================================\n");

  const results = [];

  for (let i = 0; i < QA_SERVICES.length; i++) {
    const item = QA_SERVICES[i];
    console.log(`[${i + 1}/8] Testing: ${item.qaId} (${item.serviceName}) from ${item.origin}`);

    // Preflight OPTIONS
    const optRes = await fetch(`${BASE_URL}/api/bookings`, {
      method: "OPTIONS",
      headers: {
        Origin: item.origin,
        "Access-Control-Request-Method": "POST",
        "Access-Control-Request-Headers": "Content-Type,Authorization,Accept",
      },
    });

    const optAllowOrigin = optRes.headers.get("access-control-allow-origin");
    console.log(`  OPTIONS: status=${optRes.status}, allowOrigin=${optAllowOrigin}`);

    // POST Booking
    const postRes = await fetch(`${BASE_URL}/api/bookings`, {
      method: "POST",
      headers: {
        Origin: item.origin,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(item.payload),
    });

    const postData = await postRes.json();
    console.log(`  POST: status=${postRes.status}, ref=${postData?.booking?.bookingReference}`);

    results.push({
      qaId: item.qaId,
      serviceName: item.serviceName,
      origin: item.origin,
      preflightStatus: optRes.status,
      postStatus: postRes.status,
      bookingReference: postData?.booking?.bookingReference,
      dbId: postData?.booking?.id,
      error: postRes.status !== 201 ? postData?.error : null,
    });
  }

  return results;
}
