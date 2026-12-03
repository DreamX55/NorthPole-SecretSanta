import { randomInt } from "node:crypto";

const HOLIDAY_PREFIXES = [
  "NOEL",
  "STAR",
  "PINE",
  "SNOW",
  "BELL",
  "GIFT",
  "HOLLY",
  "JOLLY",
];

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function generateInviteCode(): string {
  const prefix = HOLIDAY_PREFIXES[randomInt(HOLIDAY_PREFIXES.length)];
  let suffix = "";
  for (let i = 0; i < 4; i++) {
    suffix += CODE_ALPHABET[randomInt(CODE_ALPHABET.length)];
  }
  return `${prefix}-${suffix}`;
}
