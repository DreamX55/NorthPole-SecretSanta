export const DEFAULT_WISHLIST_LEAD_DAYS = 7;

export function subtractDaysFromIsoDate(isoDate: string, days: number): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) {
    return null;
  }
  const [year, month, day] = isoDate.split("-").map(Number);
  const utc = new Date(Date.UTC(year, month - 1, day));
  if (Number.isNaN(utc.getTime())) {
    return null;
  }
  utc.setUTCDate(utc.getUTCDate() - days);
  return utc.toISOString().slice(0, 10);
}

export function getEffectiveWishlistDeadline(
  exchangeDate: string | null | undefined,
  explicitDeadline: string | null | undefined
): string | null {
  if (explicitDeadline && /^\d{4}-\d{2}-\d{2}$/.test(explicitDeadline)) {
    return explicitDeadline;
  }
  if (exchangeDate && /^\d{4}-\d{2}-\d{2}$/.test(exchangeDate)) {
    return subtractDaysFromIsoDate(exchangeDate, DEFAULT_WISHLIST_LEAD_DAYS);
  }
  return null;
}

export function isWishlistLocked(
  status: "lobby" | "started",
  exchangeDate: string | null | undefined,
  explicitDeadline: string | null | undefined,
  now: Date = new Date()
): { locked: boolean; deadline: string | null } {
  const deadline = getEffectiveWishlistDeadline(exchangeDate, explicitDeadline);
  if (status !== "started" || !deadline) {
    return { locked: false, deadline };
  }

  const todayIso = now.toISOString().slice(0, 10);
  return {
    locked: todayIso > deadline,
    deadline,
  };
}
