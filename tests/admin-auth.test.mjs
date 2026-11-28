import test from "node:test";
import assert from "node:assert/strict";
import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";

dotenv.config();

const SUPABASE_URL = (
  process.env.VITE_SUPABASE_URL ||
  process.env.SUPABASE_URL ||
  "https://aeejpshndthhqsplrxql.supabase.co"
).trim();

const SUPABASE_ANON_KEY = (
  process.env.VITE_SUPABASE_ANON_KEY ||
  process.env.SUPABASE_ANON_KEY ||
  "sb_publishable_ByUctneCsWN5NB8kg2y4Ug__Z5ZvNC7"
).trim();

const ADMIN_EMAIL = (process.env.INITIAL_ADMIN_EMAIL || "nooralafiyahomecare@gmail.com").trim();
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || process.env.INITIAL_ADMIN_PASSWORD || "";
const LOCAL_API_BASE = "http://localhost:5173";

test("1. Supabase Client Initialization with publishable key", async () => {
  assert.ok(SUPABASE_URL.startsWith("https://"), "Supabase URL must start with https://");
  assert.ok(SUPABASE_ANON_KEY.startsWith("sb_publishable_"), "Publishable key must start with sb_publishable_");

  const client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  assert.ok(client, "Client instance must be defined");
  assert.ok(client.auth, "Client auth module must be defined");
});

test("2. Admin Login: Valid credentials successfully authenticate", async () => {
  const client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  const { data, error } = await client.auth.signInWithPassword({
    email: ADMIN_EMAIL,
    password: ADMIN_PASSWORD,
  });

  assert.equal(error, null, "Should not return an authentication error for valid credentials");
  assert.ok(data?.session?.access_token, "Must return an access token");
  assert.ok(data?.user?.id, "Must return a user ID");
  assert.equal(data.user.email.toLowerCase(), ADMIN_EMAIL.toLowerCase(), "Authenticated email must match admin");
});

test("3. Invalid Password Handling: Safely rejects incorrect password", async () => {
  const client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  const { data, error } = await client.auth.signInWithPassword({
    email: ADMIN_EMAIL,
    password: "IncorrectPassword123!",
  });

  assert.ok(error, "Must return an error for invalid password");
  assert.equal(data?.session, null, "Session must be null");
  assert.match(error.message, /invalid login credentials/i, "Error message must indicate invalid credentials");
});

test("4. Invalid Email Handling: Safely rejects non-existent email", async () => {
  const client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  const { data, error } = await client.auth.signInWithPassword({
    email: "nonexistent.user.2026@domain-not-registered.com",
    password: "AnyPassword123!",
  });

  assert.ok(error, "Must return an error for invalid email");
  assert.equal(data?.session, null, "Session must be null");
});

test("5. Session Persistence: Verifies session structure and token lifetime", async () => {
  const client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  const { data, error } = await client.auth.signInWithPassword({
    email: ADMIN_EMAIL,
    password: ADMIN_PASSWORD,
  });

  assert.equal(error, null);
  const session = data.session;
  assert.ok(session.access_token, "Session must have access_token");
  assert.ok(session.refresh_token, "Session must have refresh_token");
  assert.ok(session.expires_at, "Session must have expires_at timestamp");
  assert.ok(session.expires_in > 0, "Session must have valid positive expires_in");
});

test("6. Logout: Clears the authenticated session", async () => {
  const client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  await client.auth.signInWithPassword({
    email: ADMIN_EMAIL,
    password: ADMIN_PASSWORD,
  });

  const { error: signOutError } = await client.auth.signOut();
  assert.equal(signOutError, null, "signOut should succeed without error");

  const { data: sessionData } = await client.auth.getSession();
  assert.equal(sessionData?.session, null, "Session must be null after signOut");
});

test("7. Forgot Password Flow: Initiates password reset for admin email", async () => {
  const client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  const { error } = await client.auth.resetPasswordForEmail(ADMIN_EMAIL, {
    redirectTo: "https://www.nooralafiya.com/admin/reset-password",
  });

  if (error && (error.status === 429 || error.message?.includes("rate limit"))) {
    assert.ok(true, "Supabase Auth security rate limit active");
  } else {
    assert.equal(error, null, "resetPasswordForEmail should not throw an unhandled error");
  }
});

test("8. Unauthorized Dashboard Access: Rejects unauthenticated requests (401)", async () => {
  const res = await fetch(`${LOCAL_API_BASE}/api/admin/auth/me`);
  assert.equal(res.status, 401, "Unauthenticated request must return 401");

  const statsRes = await fetch(`${LOCAL_API_BASE}/api/admin/stats`);
  assert.equal(statsRes.status, 401, "Unauthenticated stats request must return 401");
});

test("9. Admin API Authorization: Valid Bearer token grants admin access (200)", async () => {
  const client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  const { data } = await client.auth.signInWithPassword({
    email: ADMIN_EMAIL,
    password: ADMIN_PASSWORD,
  });

  const token = data.session.access_token;

  // 1. Check /api/admin/auth/me
  const meRes = await fetch(`${LOCAL_API_BASE}/api/admin/auth/me`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  assert.equal(meRes.status, 200, "Authorized admin must receive HTTP 200");
  const meData = await meRes.json();
  assert.ok(meData.admin, "Must return admin object");
  assert.equal(meData.admin.email.toLowerCase(), ADMIN_EMAIL.toLowerCase(), "Admin email must match");
  assert.equal(meData.admin.role, "ADMIN", "Role must be ADMIN");
  assert.equal(meData.admin.isActive, true, "Admin must be active");

  // 2. Check /api/admin/stats
  const statsRes = await fetch(`${LOCAL_API_BASE}/api/admin/stats`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  assert.equal(statsRes.status, 200, "Authorized admin stats must return HTTP 200");
  const statsData = await statsRes.json();
  assert.ok(statsData.stats, "Must return dashboard stats");
});
