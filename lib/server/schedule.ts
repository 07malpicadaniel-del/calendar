import type { Calendar } from "../types";

export const YEAR = 2026;
export const DAYS = 25;
export const ZONE = "America/Mexico_City";

const localTime = new Intl.DateTimeFormat("en-GB", {
  timeZone: ZONE,
  hour: "2-digit",
  hourCycle: "h23",
});

function noon(day: number) {
  // At 12:00 UTC on these dates, the local time is on the same calendar day.
  const utcNoon = Date.UTC(YEAR, 11, day, 12);
  const localHour = localTime.formatToParts(utcNoon).find(({ type }) => type === "hour");
  return utcNoon + (12 - Number(localHour?.value)) * 3_600_000;
}

const unlockTimes = Array.from({ length: DAYS }, (_, index) => noon(index + 1));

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
    nextUnlock: nextIndex === -1 ? null : unlockTimes[nextIndex],
  };
}
