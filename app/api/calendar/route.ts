import { NextRequest, NextResponse } from "next/server";
import { getRole, PRIVATE_HEADERS } from "../../../lib/server/access";
import { getCalendar } from "../../../lib/server/schedule";

export function GET(request: NextRequest) {
  const role = getRole(request);
  if (!role) {
    return NextResponse.json({ error: "Necesitas el código de invitación." }, { status: 401, headers: PRIVATE_HEADERS });
  }

  const calendar = getCalendar();
  const preview = role === "preview";
  return NextResponse.json({
    ...calendar,
    preview,
    availableDays: preview ? calendar.days : calendar.availableDays,
    nextUnlock: preview ? null : calendar.nextUnlock,
  }, { headers: PRIVATE_HEADERS });
}
