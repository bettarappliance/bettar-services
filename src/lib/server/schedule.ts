import type { DayStop } from "@/lib/techPicker";
import { jobberQuery } from "./jobber";
import { DAY_VISITS, type RawDayVisit } from "./jobberQueries";

/** UTC offset of New York on a date, e.g. -5 in winter and -4 in summer. */
function newYorkOffset(date: string): number {
  const name = new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", timeZoneName: "shortOffset" })
    .formatToParts(new Date(`${date}T12:00:00Z`))
    .find((p) => p.type === "timeZoneName")?.value;
  const m = name?.match(/GMT([+-]\d+)/);
  return m ? Number(m[1]) : -5;
}

/** Start and end of a calendar day in New York, as UTC timestamps. */
function dayBounds(date: string) {
  const offset = newYorkOffset(date);
  const start = new Date(`${date}T00:00:00Z`);
  start.setUTCHours(start.getUTCHours() - offset);
  const end = new Date(start.getTime() + 24 * 3600_000);
  return { from: start.toISOString(), to: end.toISOString() };
}

const isAnchor = (t: string) => /route anchor|internal anchor|home base|office parts pickup|warehouse/i.test(t);

/**
 * Every visit booked that day: who, which city/ZIP, and when. No customer
 * names or street addresses leave the server.
 */
export async function dayStops(date: string): Promise<DayStop[]> {
  const { from, to } = dayBounds(date);
  const stops: DayStop[] = [];
  let after: string | null = null;
  for (let page = 0; page < 6; page++) {
    const r: { visits: { nodes: RawDayVisit[]; pageInfo: { hasNextPage: boolean; endCursor: string | null } } } =
      await jobberQuery(DAY_VISITS, { after, from, to });
    for (const v of r.visits.nodes) {
      const title = `${v.title ?? ""} ${v.job?.title ?? ""}`;
      if (isAnchor(title)) continue;
      const window = /^\s*AM\b/i.test(v.title ?? "") ? "am" : /^\s*PM\b/i.test(v.title ?? "") ? "pm" : "";
      for (const u of v.assignedUsers?.nodes ?? []) {
        const tech = u.name?.full;
        if (!tech) continue;
        stops.push({
          tech,
          title: (v.title || v.job?.title || "").trim(),
          jobNumber: v.job?.jobNumber ?? null,
          city: v.job?.property?.address?.city ?? "",
          zip: (v.job?.property?.address?.postalCode ?? "").slice(0, 5),
          startAt: v.startAt,
          anytime: v.allDay,
          window,
          isComplete: v.isComplete,
        });
      }
    }
    if (!r.visits.pageInfo.hasNextPage) break;
    after = r.visits.pageInfo.endCursor;
  }
  return stops;
}
