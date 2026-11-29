process.env.NODE_ENV = "test";
import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";

let server;
let serverUrl;

test.before(async () => {
  const { default: app } = await import("../server/index.js");
  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const port = server.address().port;
  serverUrl = `http://127.0.0.1:${port}`;
});

test.after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
});

// ============================================================================
// 1. CORS PREFLIGHT (OPTIONS) TESTS
// ============================================================================

test("CORS: OPTIONS preflight from https://www.nooralafiya.com returns 204 with required headers", async () => {
  const res = await fetch(`${serverUrl}/api/bookings`, {
    method: "OPTIONS",
    headers: {
      Origin: "https://www.nooralafiya.com",
      "Access-Control-Request-Method": "POST",
      "Access-Control-Request-Headers": "Content-Type,Authorization,Accept",
    },
  });

  assert.equal(res.status, 204);
  assert.equal(res.headers.get("access-control-allow-origin"), "https://www.nooralafiya.com");
  assert.equal(res.headers.get("access-control-allow-credentials"), "true");
  const methods = res.headers.get("access-control-allow-methods") || "";
  assert.ok(methods.includes("GET"), "Methods must include GET");
  assert.ok(methods.includes("POST"), "Methods must include POST");
  assert.ok(methods.includes("PUT"), "Methods must include PUT");
  assert.ok(methods.includes("PATCH"), "Methods must include PATCH");
  assert.ok(methods.includes("DELETE"), "Methods must include DELETE");
  assert.ok(methods.includes("OPTIONS"), "Methods must include OPTIONS");

  const headers = res.headers.get("access-control-allow-headers") || "";
  assert.ok(headers.toLowerCase().includes("content-type"), "Headers must include content-type");
  assert.ok(headers.toLowerCase().includes("authorization"), "Headers must include authorization");
  assert.ok(headers.toLowerCase().includes("accept"), "Headers must include accept");
});

test("CORS: OPTIONS preflight from https://nooralafiya.com returns 204 with required headers", async () => {
  const res = await fetch(`${serverUrl}/api/bookings`, {
    method: "OPTIONS",
    headers: {
      Origin: "https://nooralafiya.com",
      "Access-Control-Request-Method": "POST",
      "Access-Control-Request-Headers": "Content-Type,Authorization,Accept",
    },
  });

  assert.equal(res.status, 204);
  assert.equal(res.headers.get("access-control-allow-origin"), "https://nooralafiya.com");
  assert.equal(res.headers.get("access-control-allow-credentials"), "true");
});

test("CORS: OPTIONS preflight from https://bahrain-nursing-care.vercel.app returns 204", async () => {
  const res = await fetch(`${serverUrl}/api/bookings`, {
    method: "OPTIONS",
    headers: {
      Origin: "https://bahrain-nursing-care.vercel.app",
      "Access-Control-Request-Method": "POST",
      "Access-Control-Request-Headers": "Content-Type",
    },
  });

  assert.equal(res.status, 204);
  assert.equal(res.headers.get("access-control-allow-origin"), "https://bahrain-nursing-care.vercel.app");
});

test("CORS: OPTIONS preflight from http://localhost:5173 returns 204", async () => {
  const res = await fetch(`${serverUrl}/api/bookings`, {
    method: "OPTIONS",
    headers: {
      Origin: "http://localhost:5173",
      "Access-Control-Request-Method": "POST",
      "Access-Control-Request-Headers": "Content-Type",
    },
  });

  assert.equal(res.status, 204);
  assert.equal(res.headers.get("access-control-allow-origin"), "http://localhost:5173");
});

test("CORS: OPTIONS preflight from unauthorized origin is rejected (403)", async () => {
  const res = await fetch(`${serverUrl}/api/bookings`, {
    method: "OPTIONS",
    headers: {
      Origin: "https://unauthorized-attacker.example.com",
      "Access-Control-Request-Method": "POST",
      "Access-Control-Request-Headers": "Content-Type",
    },
  });

  assert.equal(res.status, 403);
  const data = await res.json();
  assert.equal(data.error, "Origin not allowed by CORS policy.");
  assert.equal(res.headers.get("access-control-allow-origin"), null);
});

test("CORS: GET /api/cors-check with Origin: https://www.nooralafiya.com sets CORS headers", async () => {
  const res = await fetch(`${serverUrl}/api/cors-check`, {
    headers: {
      Origin: "https://www.nooralafiya.com",
    },
  });

  assert.equal(res.headers.get("access-control-allow-origin"), "https://www.nooralafiya.com");
  assert.equal(res.headers.get("access-control-allow-credentials"), "true");
});

test("CORS: GET /api/cors-check with Origin: https://nooralafiya.com sets CORS headers", async () => {
  const res = await fetch(`${serverUrl}/api/cors-check`, {
    headers: {
      Origin: "https://nooralafiya.com",
    },
  });

  assert.equal(res.headers.get("access-control-allow-origin"), "https://nooralafiya.com");
  assert.equal(res.headers.get("access-control-allow-credentials"), "true");
});

test("CORS: Request with unauthorized origin is rejected with 403", async () => {
  const res = await fetch(`${serverUrl}/api/cors-check`, {
    headers: {
      Origin: "https://fake-phishing-domain.com",
    },
  });

  assert.equal(res.status, 403);
  const data = await res.json();
  assert.equal(data.error, "Origin not allowed by CORS policy.");
  assert.equal(res.headers.get("access-control-allow-origin"), null);
});
