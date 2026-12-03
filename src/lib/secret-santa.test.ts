import test from "node:test";
import assert from "node:assert/strict";
import { generateSecretSantaPairs } from "./secret-santa.ts";

function hasCycleOfLengthTwo(pairs: { giverId: string; receiverId: string }[]): boolean {
  const map = new Map(pairs.map((p) => [p.giverId, p.receiverId]));
  for (const [giver, receiver] of map.entries()) {
    if (map.get(receiver) === giver) {
      return true;
    }
  }
  return false;
}

test("throws when fewer than 2 members are provided", () => {
  assert.throws(() => generateSecretSantaPairs([]), /At least 2 members/);
  assert.throws(() => generateSecretSantaPairs(["a"]), /At least 2 members/);
});

test("throws on duplicate member IDs", () => {
  assert.throws(() => generateSecretSantaPairs(["a", "b", "a"]), /Duplicate member/);
});

test("never assigns a member to themselves and creates a single cycle without exclusions", () => {
  const sizes = [2, 3, 5, 12, 30];
  for (const size of sizes) {
    const members = Array.from({ length: size }, (_, i) => `user-${i}`);
    for (let run = 0; run < 250; run++) {
      const pairs = generateSecretSantaPairs(members);
      assert.equal(pairs.length, size);

      const givers = new Set(pairs.map((p) => p.giverId));
      const receivers = new Set(pairs.map((p) => p.receiverId));
      assert.equal(givers.size, size);
      assert.equal(receivers.size, size);

      for (const pair of pairs) {
        assert.notEqual(pair.giverId, pair.receiverId);
      }

      if (size >= 3) {
        assert.equal(hasCycleOfLengthTwo(pairs), false);
      }
    }
  }
});

test("enforces mutual exclusion pairs (couples / siblings)", () => {
  const members = ["alice", "bob", "charlie", "diana", "ethan", "fiona"];
  const exclusions = [
    { giverId: "alice", blockedReceiverId: "bob" },
    { giverId: "bob", blockedReceiverId: "alice" },
    { giverId: "charlie", blockedReceiverId: "diana" },
    { giverId: "diana", blockedReceiverId: "charlie" },
  ];

  for (let run = 0; run < 500; run++) {
    const pairs = generateSecretSantaPairs(members, exclusions);
    const map = new Map(pairs.map((p) => [p.giverId, p.receiverId]));

    assert.equal(pairs.length, members.length);
    assert.notEqual(map.get("alice"), "bob");
    assert.notEqual(map.get("bob"), "alice");
    assert.notEqual(map.get("charlie"), "diana");
    assert.notEqual(map.get("diana"), "charlie");

    for (const [g, r] of map.entries()) {
      assert.notEqual(g, r);
    }
  }
});

test("enforces one-way exclusion rules", () => {
  const members = ["a", "b", "c", "d"];
  const exclusions = [
    { giverId: "a", blockedReceiverId: "b" },
    { giverId: "a", blockedReceiverId: "c" },
  ];

  for (let run = 0; run < 100; run++) {
    const pairs = generateSecretSantaPairs(members, exclusions);
    const map = new Map(pairs.map((p) => [p.giverId, p.receiverId]));
    assert.equal(map.get("a"), "d");
  }
});

test("throws clear error when exclusion rules make matching impossible", () => {
  const members = ["a", "b", "c"];
  const exclusions = [
    { giverId: "a", blockedReceiverId: "b" },
    { giverId: "a", blockedReceiverId: "c" },
  ];
  assert.throws(() => generateSecretSantaPairs(members, exclusions), /No valid Secret Santa match/);

  const hallViolation = [
    { giverId: "a", blockedReceiverId: "b" },
    { giverId: "b", blockedReceiverId: "a" },
    { giverId: "c", blockedReceiverId: "a" },
    { giverId: "c", blockedReceiverId: "b" },
  ];
  assert.throws(
    () => generateSecretSantaPairs(["a", "b", "c", "d"], hallViolation),
    /Impossible exclusion rules|No valid Secret Santa match/
  );
});
