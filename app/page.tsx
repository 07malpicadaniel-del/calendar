import { getCalendar } from "../lib/server/schedule";
import { Advent } from "./advent";

export const dynamic = "force-dynamic";

export default function Page() {
  return <Advent initialCalendar={getCalendar()} />;
}
