const BASE_URL = (process.env.LIVE_URL || "https://vesperapp.cv").replace(/\/$/, "");
const ROUTES = ["/", "/about", "/terms", "/privacy", "/rooms", "/community", "/bot"];

let failed = false;

for (const route of ROUTES) {
  const res = await fetch(`${BASE_URL}${route}`);
  const ok = res.status === 200;
  console.log(`${ok ? "OK  " : "FAIL"} ${route} -> HTTP ${res.status}`);
  if (!ok) failed = true;
}

const aether = await fetch(`${BASE_URL}/api/aether-chat`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ messages: [{ role: "user", content: "ping" }] }),
});
const authOk = aether.status === 401 || aether.status === 403;
console.log(`${authOk ? "OK  " : "WARN"} /api/aether-chat (no token) -> HTTP ${aether.status} (expected 401)`);
if (!authOk) failed = true;

if (failed) process.exit(1);
console.log("All live checks passed.");
