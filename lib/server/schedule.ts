import type { Calendar } from "../types";

export const YEAR = 2026;
export const DAYS = 25;
export const ZONE = "America/Mexico_City";
export const NO_STORE_HEADERS = { "Cache-Control": "private, no-store" };
const DAY_MS = 24 * 60 * 60 * 1000;

const localTime = new Intl.DateTimeFormat("en-GB", {
  timeZone: ZONE,
  hour: "2-digit",
  hourCycle: "h23",
});

// At 12:00 UTC on Dec 1, Mexico City is 06:00 local; subtracting localHour gives 00:00 (midnight) local.
const utcNoon = Date.UTC(YEAR, 11, 1, 12);
const localHour = Number(localTime.formatToParts(utcNoon).find(({ type }) => type === "hour")?.value ?? "6");
export const firstUnlock = utcNoon - localHour * 3_600_000;
const unlockTimes = Array.from({ length: DAYS }, (_, index) => firstUnlock + index * DAY_MS);

export function isValidDay(day: number) {
  return Number.isInteger(day) && day >= 1 && day <= DAYS;
}

export function isUnlocked(day: number, now = Date.now()) {
  return isValidDay(day) && now >= unlockTimes[day - 1];
}

export function getCalendar(now = Date.now()): Calendar {
  const nextIndex = unlockTimes.findIndex((unlock) => unlock > now);

  return {
    year: YEAR,
    days: DAYS,
    availableDays: nextIndex === -1 ? DAYS : nextIndex,
    serverNow: now,
    firstUnlock,
    nextUnlock: nextIndex === -1 ? null : unlockTimes[nextIndex],
  };
}
