import test from "node:test";
import assert from "node:assert/strict";
import { sanitizeNextPath } from "./sanitize-next.ts";
import { generateInviteCode } from "./invite-code.ts";

test("sanitizeNextPath blocks open redirects, protocol-relative URLs, and javascript URIs", () => {
  assert.equal(sanitizeNextPath(null), "/");
  assert.equal(sanitizeNextPath(undefined), "/");
  assert.equal(sanitizeNextPath(""), "/");
  assert.equal(sanitizeNextPath("https://evil.com"), "/");
  assert.equal(sanitizeNextPath("http://evil.com/phish"), "/");
  assert.equal(sanitizeNextPath("//evil.com"), "/");
  assert.equal(sanitizeNextPath("javascript:alert(1)"), "/");
  assert.equal(sanitizeNextPath("evil.com"), "/");
  assert.equal(sanitizeNextPath("/join/NOEL-1234"), "/join/NOEL-1234");
  assert.equal(sanitizeNextPath("/groups/abc-123"), "/groups/abc-123");
});

test("generateInviteCode produces valid holiday codes without ambiguous characters", () => {
  for (let i = 0; i < 100; i++) {
    const code = generateInviteCode();
    assert.match(code, /^[A-Z]+-[A-Z2-9]{4}$/);
    const [, suffix] = code.split("-");
    assert.doesNotMatch(suffix, /[01OI]/);
  }
});
