export interface ExclusionRule {
  giverId: string;
  blockedReceiverId: string;
}

export interface AssignmentPair {
  giverId: string;
  receiverId: string;
}

function shuffleArray<T>(items: readonly T[], randomFn: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(randomFn() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function validateResult(
  memberIds: readonly string[],
  pairs: readonly AssignmentPair[],
  blockedMap: ReadonlyMap<string, ReadonlySet<string>>
): void {
  if (pairs.length !== memberIds.length) {
    throw new Error("Generated pairing count does not match member count.");
  }

  const givers = new Set<string>();
  const receivers = new Set<string>();

  for (const pair of pairs) {
    if (pair.giverId === pair.receiverId) {
      throw new Error("Invalid self-assignment detected.");
    }
    if (blockedMap.get(pair.giverId)?.has(pair.receiverId)) {
      throw new Error("Invalid assignment violates an exclusion rule.");
    }
    givers.add(pair.giverId);
    receivers.add(pair.receiverId);
  }

  if (givers.size !== memberIds.length || receivers.size !== memberIds.length) {
    throw new Error("Generated pairing is not a valid 1-to-1 bijection.");
  }
}

export function generateSecretSantaPairs(
  memberIds: readonly string[],
  exclusions: readonly ExclusionRule[] = [],
  randomFn: () => number = Math.random
): AssignmentPair[] {
  const uniqueIds = Array.from(new Set(memberIds));
  if (uniqueIds.length !== memberIds.length) {
    throw new Error("Duplicate member IDs detected.");
  }
  if (uniqueIds.length < 2) {
    throw new Error("At least 2 members are required to start Secret Santa.");
  }

  const memberSet = new Set(uniqueIds);
  const blockedMap = new Map<string, Set<string>>();
  for (const id of uniqueIds) {
    blockedMap.set(id, new Set([id]));
  }

  for (const rule of exclusions) {
    if (memberSet.has(rule.giverId) && memberSet.has(rule.blockedReceiverId)) {
      blockedMap.get(rule.giverId)!.add(rule.blockedReceiverId);
    }
  }

  const hasActiveExclusions = Array.from(blockedMap.values()).some(
    (set) => set.size > 1
  );

  if (!hasActiveExclusions) {
    const shuffled = shuffleArray(uniqueIds, randomFn);
    const pairs = shuffled.map((giverId, index) => ({
      giverId,
      receiverId: shuffled[(index + 1) % shuffled.length],
    }));
    validateResult(uniqueIds, pairs, blockedMap);
    return pairs;
  }

  const candidatesByGiver = new Map<string, string[]>();
  for (const giverId of uniqueIds) {
    const blocked = blockedMap.get(giverId)!;
    const allowed = shuffleArray(
      uniqueIds.filter((candidate) => !blocked.has(candidate)),
      randomFn
    );
    if (allowed.length === 0) {
      throw new Error(
        "No valid Secret Santa match exists because at least one member has all others excluded."
      );
    }
    candidatesByGiver.set(giverId, allowed);
  }

  const orderedGivers = [...uniqueIds].sort(
    (a, b) => candidatesByGiver.get(a)!.length - candidatesByGiver.get(b)!.length
  );

  const chosen = new Map<string, string>();
  const usedReceivers = new Set<string>();
  const maxSteps = 200_000;
  let steps = 0;

  function backtrack(index: number): boolean {
    if (index === orderedGivers.length) {
      return true;
    }
    if (++steps > maxSteps) {
      return false;
    }

    const giverId = orderedGivers[index];
    const candidates = candidatesByGiver.get(giverId)!;

    for (const receiverId of candidates) {
      if (usedReceivers.has(receiverId)) {
        continue;
      }

      chosen.set(giverId, receiverId);
      usedReceivers.add(receiverId);

      if (backtrack(index + 1)) {
        return true;
      }

      usedReceivers.delete(receiverId);
      chosen.delete(giverId);
    }

    return false;
  }

  if (!backtrack(0)) {
    throw new Error(
      "Impossible exclusion rules: no complete Secret Santa pairing satisfies all constraints."
    );
  }

  const pairs = uniqueIds.map((giverId) => ({
    giverId,
    receiverId: chosen.get(giverId)!,
  }));

  validateResult(uniqueIds, pairs, blockedMap);
  return pairs;
}
