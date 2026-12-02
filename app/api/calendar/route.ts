import { NextResponse } from "next/server";
import { getCalendar, NO_STORE_HEADERS } from "../../../lib/server/schedule";

export const dynamic = "force-dynamic";

export function GET() {
  return NextResponse.json(getCalendar(), { headers: NO_STORE_HEADERS });
}
