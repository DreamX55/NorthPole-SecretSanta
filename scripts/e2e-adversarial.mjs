import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const PORT = 3101;
const BASE_URL = `http://127.0.0.1:${PORT}`;
const SANDBOX_DB_PATH = join(process.cwd(), ".local-sandbox", "db.json");

let serverProcess = null;
let previousDbBackup = null;

async function waitForServer(timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(`${BASE_URL}/login`);
      if (res.ok) return;
    } catch {
      // Server still booting
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error("Timed out waiting for Next.js test server.");
}

async function apiRequest(path, { method = "GET", body, cookie } = {}) {
  const headers = {};
  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }
  if (cookie) {
    headers["Cookie"] = cookie;
  }

  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : typeof body === "string" ? body : JSON.stringify(body),
    redirect: "manual",
  });

  const setCookie = res.headers.get("set-cookie");
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    // HTML or non-JSON response
  }
  return { status: res.status, headers: res.headers, setCookie, text, json };
}

function extractSandboxCookie(setCookieHeader) {
  assert.ok(setCookieHeader, "Expected Set-Cookie header");
  const match = setCookieHeader.match(/santa_sandbox_uid=([^;]+)/);
  assert.ok(match, "Expected santa_sandbox_uid cookie");
  return `santa_sandbox_uid=${match[1]}`;
}

async function loginDummy(email, fullName) {
  const res = await apiRequest("/api/sandbox/login", {
    method: "POST",
    body: { email, fullName },
  });
  assert.equal(res.status, 200, `Login failed for ${email}: ${res.text}`);
  return {
    cookie: extractSandboxCookie(res.setCookie),
    user: res.json.user,
  };
}

async function runTests() {
  if (existsSync(SANDBOX_DB_PATH)) {
    previousDbBackup = readFileSync(SANDBOX_DB_PATH, "utf8");
  }

  serverProcess = spawn("npx", ["next", "start", "-p", String(PORT)], {
    env: { ...process.env, LOCAL_SANDBOX_MODE: "true" },
    stdio: "ignore",
  });

  await waitForServer();

  // 1. Reset sandbox DB
  const resetRes = await apiRequest("/api/sandbox/reset", { method: "POST" });
  assert.equal(resetRes.status, 200);

  // 2. Unauthenticated access blocked across all protected APIs
  assert.equal((await apiRequest("/api/groups", { method: "POST", body: { name: "Test" } })).status, 401);
  assert.equal((await apiRequest("/api/groups/fake/join", { method: "POST", body: { displayName: "A" } })).status, 401);
  assert.equal((await apiRequest("/api/groups/fake/exclusions", { method: "POST", body: {} })).status, 401);
  assert.equal((await apiRequest("/api/groups/fake/start", { method: "POST" })).status, 401);
  assert.equal((await apiRequest("/api/groups/fake/reveal", { method: "POST" })).status, 401);
  console.log("PASS 1: Unauthenticated requests return 401 across all protected API routes.");

  // 3. Invalid dummy login emails rejected
  assert.equal((await apiRequest("/api/sandbox/login", { method: "POST", body: { email: "" } })).status, 400);
  assert.equal((await apiRequest("/api/sandbox/login", { method: "POST", body: { email: "not-an-email" } })).status, 400);
  assert.equal((await apiRequest("/api/sandbox/login", { method: "POST", body: "bad-json" })).status, 400);
  console.log("PASS 2: Invalid login payloads and malformed JSON return 400.");

  // 4. Sign in 5 distinct dummy accounts
  const host = await loginDummy("qa.host@gmail.com", "QA Host");
  const alice = await loginDummy("qa.alice@gmail.com", "QA Alice");
  const bob = await loginDummy("qa.bob@gmail.com", "QA Bob");
  const charlie = await loginDummy("qa.charlie@gmail.com", "QA Charlie");
  const outsider = await loginDummy("qa.eve@gmail.com", "QA Eve");

  // 5. Group creation edge cases
  assert.equal((await apiRequest("/api/groups", { method: "POST", cookie: host.cookie, body: { name: "A" } })).status, 400);
  assert.equal((await apiRequest("/api/groups", { method: "POST", cookie: host.cookie, body: { name: "X".repeat(81) } })).status, 400);

  const createRes = await apiRequest("/api/groups", {
    method: "POST",
    cookie: host.cookie,
    body: {
      name: "QA E2E Group",
      description: "<script>alert('xss')</script>",
      budget: "₹500",
      hostDisplayName: "QA Host",
      hostWishlist: "Coffee",
    },
  });
  assert.equal(createRes.status, 201);
  const group = createRes.json.group;

  const outboxAfterCreate = await apiRequest("/api/sandbox/outbox");
  const createdEmails = outboxAfterCreate.json.emails.filter(
    (e) => e.kind === "room_created" && e.groupId === group.id
  );
  assert.equal(createdEmails.length, 1);
  assert.equal(createdEmails[0].toEmail, "qa.host@gmail.com");
  assert.ok(createdEmails[0].text.includes(`/groups/${group.id}`));
  console.log("PASS 3: Group creation validation, room_created email, and XSS-safe storage verified.");

  // 6. Cannot start with only 1 member
  const singleStart = await apiRequest(`/api/groups/${group.id}/start`, {
    method: "POST",
    cookie: host.cookie,
  });
  assert.equal(singleStart.status, 400);

  // 7. Friends join + empty displayName rejected + nonexistent group returns 404
  assert.equal(
    (await apiRequest(`/api/groups/nonexistent-id/join`, { method: "POST", cookie: alice.cookie, body: { displayName: "Alice" } })).status,
    404
  );
  assert.equal(
    (await apiRequest(`/api/groups/${group.id}/join`, { method: "POST", cookie: alice.cookie, body: { displayName: "   " } })).status,
    400
  );

  for (const [player, note] of [
    [alice, "Books"],
    [bob, "Tea"],
    [charlie, "Chocolate"],
  ]) {
    const joinRes = await apiRequest(`/api/groups/${group.id}/join`, {
      method: "POST",
      cookie: player.cookie,
      body: { displayName: player.user.full_name, wishlistNote: note },
    });
    assert.equal(joinRes.status, 201);
    assert.equal(joinRes.json.wishlistNotified, false);
  }

  // Updating wishlist BEFORE draw sends 0 wishlist_updated emails
  const preDrawWishlist = await apiRequest(`/api/groups/${group.id}/join`, {
    method: "POST",
    cookie: alice.cookie,
    body: { displayName: "QA Alice", wishlistNote: "Books & Matcha" },
  });
  assert.equal(preDrawWishlist.status, 200);
  assert.equal(preDrawWishlist.json.wishlistNotified, false);
  console.log("PASS 4: Join validation, 404 handling, and pre-draw wishlist updates verified.");

  // 8. Non-host cannot manage exclusions or start draw
  assert.equal(
    (
      await apiRequest(`/api/groups/${group.id}/exclusions`, {
        method: "POST",
        cookie: alice.cookie,
        body: { giverId: alice.user.id, blockedReceiverId: bob.user.id, mutual: true },
      })
    ).status,
    403
  );
  assert.equal(
    (await apiRequest(`/api/groups/${group.id}/start`, { method: "POST", cookie: alice.cookie })).status,
    403
  );
  console.log("PASS 5: Non-host exclusion/start attempts blocked with 403.");

  // 9. Self-exclusion & non-member exclusion rejected
  assert.equal(
    (
      await apiRequest(`/api/groups/${group.id}/exclusions`, {
        method: "POST",
        cookie: host.cookie,
        body: { giverId: alice.user.id, blockedReceiverId: alice.user.id, mutual: false },
      })
    ).status,
    400
  );
  assert.equal(
    (
      await apiRequest(`/api/groups/${group.id}/exclusions`, {
        method: "POST",
        cookie: host.cookie,
        body: { giverId: alice.user.id, blockedReceiverId: outsider.user.id, mutual: false },
      })
    ).status,
    400
  );

  // 10. Impossible exclusions fail cleanly without locking lobby
  const e1 = await apiRequest(`/api/groups/${group.id}/exclusions`, {
    method: "POST",
    cookie: host.cookie,
    body: { giverId: alice.user.id, blockedReceiverId: bob.user.id, mutual: false },
  });
  const e2 = await apiRequest(`/api/groups/${group.id}/exclusions`, {
    method: "POST",
    cookie: host.cookie,
    body: { giverId: alice.user.id, blockedReceiverId: charlie.user.id, mutual: false },
  });
  const e3 = await apiRequest(`/api/groups/${group.id}/exclusions`, {
    method: "POST",
    cookie: host.cookie,
    body: { giverId: alice.user.id, blockedReceiverId: host.user.id, mutual: false },
  });
  assert.equal(e1.status, 201);
  assert.equal(e2.status, 201);
  assert.equal(e3.status, 201);

  const impossibleStart = await apiRequest(`/api/groups/${group.id}/start`, {
    method: "POST",
    cookie: host.cookie,
  });
  assert.equal(impossibleStart.status, 400);

  // Clean up impossible rules, add Bob -> Alice so Alice <-> Bob are mutually blocked
  await apiRequest(
    `/api/groups/${group.id}/exclusions?exclusionId=${e2.json.exclusions[0].id}`,
    { method: "DELETE", cookie: host.cookie }
  );
  await apiRequest(
    `/api/groups/${group.id}/exclusions?exclusionId=${e3.json.exclusions[0].id}`,
    { method: "DELETE", cookie: host.cookie }
  );
  await apiRequest(`/api/groups/${group.id}/exclusions`, {
    method: "POST",
    cookie: host.cookie,
    body: { giverId: bob.user.id, blockedReceiverId: alice.user.id, mutual: false },
  });
  console.log("PASS 6: Impossible exclusions detected cleanly without corrupting lobby.");

  // 11. Host starts Secret Santa -> verify game_started emails sent to ALL 4 room members
  const startRes = await apiRequest(`/api/groups/${group.id}/start`, {
    method: "POST",
    cookie: host.cookie,
  });
  assert.equal(startRes.status, 200);
  assert.equal(startRes.json.assignedCount, 4);
  assert.equal(startRes.json.emailNotifications.sent, 4);

  const outboxAfterStart = await apiRequest("/api/sandbox/outbox");
  assert.equal(outboxAfterStart.status, 200);
  const startEmails = outboxAfterStart.json.emails.filter(
    (e) => e.kind === "game_started" && e.groupId === group.id
  );
  assert.equal(startEmails.length, 4);
  const emailedAddresses = new Set(startEmails.map((e) => e.toEmail));
  for (const expectedEmail of [
    "qa.host@gmail.com",
    "qa.alice@gmail.com",
    "qa.bob@gmail.com",
    "qa.charlie@gmail.com",
  ]) {
    assert.ok(emailedAddresses.has(expectedEmail), `Missing start email for ${expectedEmail}`);
  }
  for (const mail of startEmails) {
    assert.ok(mail.text.includes(`/groups/${group.id}`));
  }

  // 12. Double-start blocked
  const doubleStart = await apiRequest(`/api/groups/${group.id}/start`, {
    method: "POST",
    cookie: host.cookie,
  });
  assert.equal(doubleStart.status, 409);

  // 13. Late join by outsider blocked with 409; existing wishlist update notifies ONLY Alice's Secret Santa
  const lateJoin = await apiRequest(`/api/groups/${group.id}/join`, {
    method: "POST",
    cookie: outsider.cookie,
    body: { displayName: "Eve", wishlistNote: "" },
  });
  assert.equal(lateJoin.status, 409);

  const lateWishlist = await apiRequest(`/api/groups/${group.id}/join`, {
    method: "POST",
    cookie: alice.cookie,
    body: { displayName: "QA Alice", wishlistNote: "Updated: Earl Grey" },
  });
  assert.equal(lateWishlist.status, 200);
  assert.equal(lateWishlist.json.wishlistNotified, true);

  // Saving unchanged wishlist again must NOT send a duplicate email
  const unchangedWishlist = await apiRequest(`/api/groups/${group.id}/join`, {
    method: "POST",
    cookie: alice.cookie,
    body: { displayName: "QA Alice", wishlistNote: "Updated: Earl Grey" },
  });
  assert.equal(unchangedWishlist.status, 200);
  assert.equal(unchangedWishlist.json.wishlistNotified, false);

  const outboxAfterWishlist = await apiRequest("/api/sandbox/outbox");
  const wishlistEmails = outboxAfterWishlist.json.emails.filter(
    (e) => e.kind === "wishlist_updated" && e.groupId === group.id
  );
  assert.equal(wishlistEmails.length, 1);
  assert.notEqual(wishlistEmails[0].toEmail, "qa.alice@gmail.com");
  assert.notEqual(wishlistEmails[0].toEmail, "qa.bob@gmail.com"); // Bob & Alice are mutually excluded
  assert.ok(wishlistEmails[0].text.includes(`/groups/${group.id}`));
  assert.equal(wishlistEmails[0].text.includes("QA Alice"), false);

  // 14. Exclusions locked after start
  const lateExcl = await apiRequest(`/api/groups/${group.id}/exclusions`, {
    method: "POST",
    cookie: host.cookie,
    body: { giverId: charlie.user.id, blockedReceiverId: host.user.id, mutual: true },
  });
  assert.equal(lateExcl.status, 409);
  console.log("PASS 7: Lobby lock, double-start guard, and post-start exclusion lock verified.");

  // 15. SSR HTML & RSC payload leak check + security headers + forged-ID IDOR checks
  const outsiderPage = await apiRequest(`/groups/${group.id}`, { cookie: outsider.cookie });
  assert.ok(outsiderPage.status === 307 || outsiderPage.status === 200);
  assert.equal(outsiderPage.headers.get("x-frame-options"), "DENY");
  assert.equal(outsiderPage.headers.get("x-content-type-options"), "nosniff");
  assert.match(outsiderPage.headers.get("cache-control") ?? "", /no-store/);
  if (outsiderPage.status === 200) {
    assert.ok(outsiderPage.text.includes(`/join/${group.invite_code}`));
    assert.equal(outsiderPage.text.includes("QA Alice"), false);
  }

  // Forged hostId/userId in body still blocked for non-host
  const forgedStart = await apiRequest(`/api/groups/${group.id}/start`, {
    method: "POST",
    cookie: alice.cookie,
    body: { hostId: host.user.id, userId: host.user.id },
  });
  assert.equal(forgedStart.status, 403);

  // Outsider cannot reveal Alice's match by passing giverId
  const outsiderReveal = await apiRequest(`/api/groups/${group.id}/reveal`, {
    method: "POST",
    cookie: outsider.cookie,
    body: { giverId: alice.user.id },
  });
  assert.equal(outsiderReveal.status, 200);
  assert.equal(outsiderReveal.json.revealedAt, null);

  // Alice's SSR HTML/RSC payload escapes XSS and leaks zero emails or host exclusions
  const alicePage = await apiRequest(`/groups/${group.id}`, { cookie: alice.cookie });
  assert.equal(alicePage.status, 200);
  assert.equal(alicePage.text.includes("<script>alert('xss')</script>"), false);
  assert.equal(alicePage.text.includes("qa.bob@gmail.com"), false);
  assert.equal(alicePage.text.includes("qa.charlie@gmail.com"), false);
  assert.equal(alicePage.text.includes("qa.host@gmail.com"), false);
  assert.equal(alicePage.text.includes(`"exclusions":[{`), false);

  const revealRes = await apiRequest(`/api/groups/${group.id}/reveal`, {
    method: "POST",
    cookie: alice.cookie,
  });
  assert.equal(revealRes.status, 200);
  assert.ok(revealRes.json.revealedAt);
  console.log("PASS 8: Security headers, RSC leak checks, forged-ID IDOR, and match reveal verified.");

  // 16. Host-only budget/date update + email notifications, post-start leave block (409), host-only delete + room_deleted emails
  const nonHostPatch = await apiRequest(`/api/groups/${group.id}`, {
    method: "PATCH",
    cookie: alice.cookie,
    body: { budget: "₹9999" },
  });
  assert.equal(nonHostPatch.status, 403);

  const hostPatch = await apiRequest(`/api/groups/${group.id}`, {
    method: "PATCH",
    cookie: host.cookie,
    body: { budget: "₹1000", exchangeDate: "2026-12-25" },
  });
  assert.equal(hostPatch.status, 200);
  assert.equal(hostPatch.json.group.budget, "₹1000");
  assert.equal(hostPatch.json.group.exchange_date, "2026-12-25");
  assert.equal(hostPatch.json.emailNotifications.sent, 4);

  const unchangedPatch = await apiRequest(`/api/groups/${group.id}`, {
    method: "PATCH",
    cookie: host.cookie,
    body: { budget: "₹1000", exchangeDate: "2026-12-25" },
  });
  assert.equal(unchangedPatch.status, 200);
  assert.equal(unchangedPatch.json.emailNotifications.sent, 0);

  const outboxAfterPatch = await apiRequest("/api/sandbox/outbox");
  const updatedEmails = outboxAfterPatch.json.emails.filter(
    (e) => e.kind === "room_updated" && e.groupId === group.id
  );
  assert.equal(updatedEmails.length, 4);

  // Setting a past wishlistDeadline locks wishlist edits after start (409)
  const pastDeadlinePatch = await apiRequest(`/api/groups/${group.id}`, {
    method: "PATCH",
    cookie: host.cookie,
    body: {
      budget: "₹1000",
      exchangeDate: "2026-12-25",
      wishlistDeadline: "2020-01-01",
    },
  });
  assert.equal(pastDeadlinePatch.status, 200);
  const lockedWishlistEdit = await apiRequest(`/api/groups/${group.id}/join`, {
    method: "POST",
    cookie: alice.cookie,
    body: { displayName: "QA Alice", wishlistNote: "Too late gift idea" },
  });
  assert.equal(lockedWishlistEdit.status, 409);

  const lateLeave = await apiRequest(`/api/groups/${group.id}/join`, {
    method: "DELETE",
    cookie: alice.cookie,
  });
  assert.equal(lateLeave.status, 409);

  const nonHostDelete = await apiRequest(`/api/groups/${group.id}`, {
    method: "DELETE",
    cookie: alice.cookie,
  });
  assert.equal(nonHostDelete.status, 403);

  const hostDelete = await apiRequest(`/api/groups/${group.id}`, {
    method: "DELETE",
    cookie: host.cookie,
  });
  assert.equal(hostDelete.status, 200);
  assert.equal(hostDelete.json.emailNotifications.sent, 4);

  const outboxAfterDelete = await apiRequest("/api/sandbox/outbox");
  const deletedEmails = outboxAfterDelete.json.emails.filter(
    (e) => e.kind === "room_deleted" && e.groupId === group.id
  );
  assert.equal(deletedEmails.length, 4);

  const afterDeletePage = await apiRequest(`/groups/${group.id}`, {
    cookie: host.cookie,
  });
  assert.ok(afterDeletePage.text.includes("Group Not Found"));
  console.log("PASS 9: Budget/date update emails, post-start leave block, and host delete emails verified.");
}

runTests()
  .then(() => {
    console.log("ALL 8 E2E ADVERSARIAL CHECKS PASSED.");
  })
  .catch((err) => {
    console.error("E2E ADVERSARIAL TEST FAILED:", err);
    process.exitCode = 1;
  })
  .finally(() => {
    if (serverProcess) {
      serverProcess.kill("SIGTERM");
    }
    if (previousDbBackup !== null) {
      writeFileSync(SANDBOX_DB_PATH, previousDbBackup, "utf8");
    } else if (existsSync(SANDBOX_DB_PATH)) {
      rmSync(SANDBOX_DB_PATH, { force: true });
    }
  });
