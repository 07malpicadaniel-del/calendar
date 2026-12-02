import { NextRequest, NextResponse } from "next/server";
import { getRole, PRIVATE_HEADERS } from "../../../lib/server/access";
import { getCalendar } from "../../../lib/server/schedule";

export const dynamic = "force-dynamic";

export function GET(request: NextRequest) {
  const role = getRole(request);
  const calendar = getCalendar();
  const preview = role === "preview";
  return NextResponse.json({
    ...calendar,
    preview,
    availableDays: preview ? calendar.days : calendar.availableDays,
    nextUnlock: preview ? null : calendar.nextUnlock,
  }, { headers: PRIVATE_HEADERS });
}
