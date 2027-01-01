/**
 * Tech picker ranking. Pure logic only: every team-specific rule (techs,
 * territories, home areas, notes) is loaded from Firestore after staff sign-in,
 * so nothing internal ships in the public site bundle.
 */

export type LatLng = { label?: string; lat: number; lng: number };

export type TechRule = {
  id: string;
  name: string;
  color: string;
  skills: string[];
  tiers: string[];
  areas: string[];
  onlyAreas?: boolean;
  handyman?: boolean;
  home?: LatLng;
  notes?: string[];
  /** Skills the tech can do but prefers not to: ranked lower, with a note. */
  dislikes?: { skills: string[]; penalty: number; note: string };
  /** Per-tier limits, e.g. { mass: ["dw","washer","dryer"] }. */
  tierSkillLimits?: Record<string, string[]>;
  /** Exclusive account types (e.g. "gov"). */
  exclusive?: string[];
};

export type TierRule = { label: string; rule: string; brands: string[]; preferred?: string[] };

export type PickerData = {
  office: LatLng;
  roadFactor: number;
  tiers: Record<string, TierRule>;
  appliances: { group: string; options: { value: string; label: string }[] }[];
  applianceNames: Record<string, string>;
  /** `zips`: ZIP codes in the area, so a CSR can search by ZIP or paste an address. */
  areas: { name: string; lat?: number; lng?: number; note?: string; zips?: string[] }[];
  brandNotes?: Record<string, string>;
  applianceNotes?: Record<string, string>;
  exclusiveNotes?: Record<string, string>;
  helperNote?: string;
  /** Areas served only inside a line, judged by ZIP (e.g. DC inside the red line). */
  serviceLines?: { area: string; name: string; insideZips: string[]; outsideNote: string }[];
  /** Busy areas no single tech owns: booked with whoever is already there that day. */
  sharedAreas?: string[];
  sharedAreaNote?: string;
  reminders: string[];
  techs: TechRule[];
};

export type PickerInput = {
  appliance: string; // e.g. "ref" or "ref|W/C"
  tier: string; // tier id or "unknown"
  brand: string;
  area: string;
  slot: "first" | "mid" | "last";
  parts: boolean;
  helper: boolean;
  exclusive: string | null; // e.g. "gov"
  /** Ids of techs who already have a stop in or near this area that day. */
  nearby: string[];
  /** That day's booking per tech, from Jobber (optional). */
  day?: Record<string, TechDay>;
  /** Customer's window; used to place the job in each tech's day. */
  window?: CustomerWindow;
  /** Booking for today: no arrival earlier than this (minutes after midnight, New York). */
  notBefore?: number;
  /** The customer's ZIP, when known. */
  zip?: string;
  /** Repair visit: id of the tech who diagnosed the job. Only he is offered. */
  diagnosedBy?: string;
};

/** One booked visit that day, as the schedule API returns it. */
export type DayStop = {
  tech: string; // Jobber user name, e.g. "Alex G."
  title?: string;
  jobNumber?: number | null;
  city: string;
  zip: string;
  startAt: string | null;
  anytime: boolean;
  window: "am" | "pm" | "";
  isComplete: boolean;
};

/** A booked stop placed on the map and the clock (minutes after midnight, New York). */
export type RouteStop = { label: string; lat?: number; lng?: number; start: number | null };

export type TechDay = { count: number; nearStops: string[]; route: RouteStop[] };

export const DAY_START = 8 * 60; // first arrivals
const LAST_ARRIVAL = 15 * 60; // 3:00 PM is the last slot
const VISIT_MIN = 60; // typical time on site
const MPH = 25; // average local driving speed
const SLACK_MIN = 30; // how late the next stop may slip

const WINDOWS: Record<CustomerWindow, [number, number]> = {
  am: [8 * 60, 12 * 60],
  pm: [12 * 60, 15 * 60],
  any: [8 * 60, 15 * 60],
  fixed: [8 * 60, 15 * 60],
};

/** How soon a tech can reach a job booked today: wrap up, get the call, drive. */
export const SAME_DAY_LEAD_MIN = 30;

/** Minutes after midnight right now in New York. */
export function nowInNewYork(at = new Date()): number {
  return nyMinutes(at.toISOString());
}

export function fmtMinutes(m: number): string {
  const h = Math.floor(m / 60);
  const min = Math.round(m % 60);
  const hh = ((h + 11) % 12) + 1;
  return `${hh}:${String(min).padStart(2, "0")} ${h >= 12 ? "PM" : "AM"}`;
}

/** Minutes after midnight in New York for an ISO time. */
export function nyMinutes(iso: string): number {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", hour: "numeric", minute: "numeric", hourCycle: "h23" }).formatToParts(new Date(iso));
  const h = Number(parts.find((p) => p.type === "hour")?.value ?? 0);
  const m = Number(parts.find((p) => p.type === "minute")?.value ?? 0);
  return h * 60 + m;
}

export type Plan = {
  extraMiles: number;
  arrive: number;
  after: string | null; // label of the stop before, null = leaving home
  before: string | null; // label of the stop after, null = heading home
  located: boolean; // false when no distances could be estimated
};

/**
 * Tries the new job in every gap of a tech's day and returns the gap that adds
 * the fewest miles while the arrival fits the customer's window and the next
 * stop can still be reached. Null when no gap fits.
 */
export function planInsertion(
  data: PickerData,
  home: LatLng | undefined,
  job: LatLng,
  route: RouteStop[],
  window: CustomerWindow | [number, number],
  parts: boolean,
  notBefore = 0,
): Plan | null {
  const stops = route.filter((r) => r.start != null && r.lat != null && r.lng != null) as (RouteStop & { start: number; lat: number; lng: number })[];
  const dist = (a: LatLng | null | undefined, b: LatLng | null | undefined) => (a && b ? miles(a, b, data.roadFactor) : 0);
  const drive = (mi: number) => (mi / MPH) * 60;
  const [winStart, winEnd] = Array.isArray(window) ? window : WINDOWS[window];
  let best: Plan | null = null;
  for (let i = 0; i <= stops.length; i++) {
    const prev = i === 0 ? null : stops[i - 1];
    const next = i === stops.length ? null : stops[i];
    const prevPt = prev ?? home ?? null;
    const nextPt = next ?? home ?? null;
    const toJob = parts ? dist(prevPt, data.office) + dist(data.office, job) : dist(prevPt, job);
    const fromJob = dist(job, nextPt);
    const extra = Math.max(0, toJob + fromJob - dist(prevPt, nextPt));
    const earliest = prev ? prev.start + VISIT_MIN + drive(toJob) : DAY_START;
    const arrive = Math.ceil(Math.max(earliest, winStart, notBefore) / 15) * 15;
    if (arrive > winEnd || arrive > LAST_ARRIVAL) continue;
    if (next && arrive + VISIT_MIN + drive(fromJob) > next.start + SLACK_MIN) continue;
    if (!best || extra < best.extraMiles - 0.5) {
      best = { extraMiles: extra, arrive, after: prev?.label ?? null, before: next?.label ?? null, located: Boolean(prevPt || nextPt) };
    }
  }
  return best;
}

/** Stops a tech can usually fit in one day; at this count the picker warns. */
export const FULL_DAY_STOPS = 6;
/** A stop this close (estimated road miles) to the new job counts as nearby. */
export const NEARBY_MILES = 6;

/** Jobber city names that map to a differently named service area. */
const ALIASES: Record<string, string> = {
  washington: "DC",
  "washington dc": "DC",
  "district of columbia": "DC",
  wheaton: "Wheaton-Glenmont",
  glenmont: "Wheaton-Glenmont",
  "silver spring md": "Silver Spring",
  "n bethesda": "North Bethesda",
  "forest glen": "Silver Spring",
  brookeville: "Brookville",
  "north potomac": "Potomac",
  "cabin john": "Bethesda",
  "chevy chase village": "Chevy Chase",
  hyattsville: "Riverdale",
  "riverdale park": "Riverdale",
  "east riverdale": "Riverdale",
};

/** Matches a Jobber user name to a tech by first name ("Alex G." → alex). */
export function techIdFor(data: PickerData, jobberName: string): string | undefined {
  const first = jobberName.split(/[\s-]/)[0].toLowerCase();
  return data.techs.find((t) => t.name.split(" ")[0].toLowerCase() === first)?.id;
}

export function stopLabel(s: DayStop): string {
  const when = s.anytime
    ? s.window
      ? s.window.toUpperCase()
      : "anytime"
    : s.startAt
      ? new Date(s.startAt).toLocaleTimeString("en-US", { timeZone: "America/New_York", hour: "numeric", minute: "2-digit" })
      : "";
  return [s.city || s.zip || "unknown area", when].filter(Boolean).join(" ");
}

/** The service area a Jobber city belongs to (handles common spellings). */
export function areaForCity(data: PickerData, city: string) {
  const clean = city.replace(/[,.]+$/g, "").trim();
  const name = ALIASES[clean.toLowerCase()] ?? clean;
  return data.areas.find((a) => a.name.toLowerCase() === name.toLowerCase());
}

/** A stop's planned time (minutes, New York): its start, or 9 AM / 1 PM for AM / PM Anytime visits. */
export function stopStart(s: DayStop): number | null {
  if (s.anytime) return s.window === "am" ? 9 * 60 : s.window === "pm" ? 13 * 60 : null;
  return s.startAt ? nyMinutes(s.startAt) : null;
}

/**
 * Who is already near the new job's area that day, and how full each tech's
 * day is. Stops are matched to the service-area list by city.
 */
export function summarizeDay(data: PickerData, stops: DayStop[], area: string): { nearby: string[]; day: Record<string, TechDay> } {
  const areaOf = (city: string) => areaForCity(data, city);
  const target = data.areas.find((a) => a.name === area);
  const targetPoint = target && target.lat != null && target.lng != null ? { lat: target.lat, lng: target.lng } : null;
  const day: Record<string, TechDay> = {};
  for (const s of stops) {
    const id = techIdFor(data, s.tech);
    if (!id) continue;
    const entry = (day[id] ??= { count: 0, nearStops: [], route: [] });
    entry.count++;
    const a = areaOf(s.city);
    const start = stopStart(s);
    entry.route.push({ label: stopLabel(s), lat: a?.lat, lng: a?.lng, start });
    const same = a?.name === area;
    const close =
      !!targetPoint && a?.lat != null && a?.lng != null && miles(targetPoint, { lat: a.lat, lng: a.lng }, data.roadFactor) <= NEARBY_MILES;
    if (same || close) entry.nearStops.push(stopLabel(s));
  }
  for (const d of Object.values(day)) d.route.sort((x, y) => (x.start ?? 9999) - (y.start ?? 9999));
  const nearby = Object.entries(day)
    .filter(([, d]) => d.nearStops.length > 0)
    .map(([id]) => id);
  return { nearby, day };
}

export type CustomerWindow = "am" | "pm" | "fixed" | "any";

export type BookingAdvice = { jobber: string; script: string };

/** How to book the visit in Jobber, and what the CSR says to the customer. */
export function bookingAdvice(window: CustomerWindow): BookingAdvice {
  const call = "He'll call or text when he's on the way.";
  switch (window) {
    case "am":
      return {
        jobber: "Book as Anytime and start the visit title with \"AM\".",
        script: `We have a technician in your area that day. He'll arrive in the morning, between 8 AM and 12 PM. ${call}`,
      };
    case "pm":
      return {
        jobber: "Book as Anytime and start the visit title with \"PM\".",
        script: `We have a technician in your area that day. He'll arrive in the afternoon, between 12 and 3 PM. ${call}`,
      };
    case "fixed":
      return {
        jobber: "Book as Timed at the customer's time. Only for a real limit, like \"must be done by 10 AM\".",
        script: `We'll book that time for you. ${call}`,
      };
    default:
      return {
        jobber: "Book as Anytime with no AM or PM note. This gives the route the most room.",
        script: `We'll fit you into his route that day. ${call}`,
      };
  }
}

/**
 * A two-hour arrival window around the picker's estimate, starting on the hour
 * at or before it (an 11:15 estimate gives 11 AM to 1 PM). The window stays
 * between 8 AM and the 3 PM last slot (a 2:45 estimate gives 1 to 3 PM).
 */
export function twoHourWindow(arrive: number): { start: number; end: number } {
  const start = Math.min(Math.max(Math.floor(arrive / 60) * 60, DAY_START), LAST_ARRIVAL - 120);
  return { start, end: start + 120 };
}

/** What to say when the customer wants an exact time: offer the two-hour window. */
export function exactTimeReply(arrive?: number): string {
  if (arrive == null) return EXACT_TIME_REPLY;
  const w = twoHourWindow(arrive);
  return `We can't promise an exact time, because each repair depends on what the technician finds at the stop before you. What I can do is a two-hour window: between ${fmtMinutes(w.start)} and ${fmtMinutes(w.end)}. He'll call or text when he's on the way. Does that work?`;
}

export const EXACT_TIME_REPLY =
  "We can't promise an exact time, because each repair depends on what the technician finds at the stop before you. The window lets us reach you that day instead of next week. Is there any time in that window you can't do?";

export type Reason = { text: string; kind: "yes" | "no" | "" };
export type Ranked = { tech: TechRule; ok: boolean; score: number; reasons: Reason[]; plan?: Plan | null };
export type PickerResult = { ranked: Ranked[]; alerts: { text: string; warn: boolean }[] };

export function miles(a: LatLng, b: LatLng, roadFactor: number): number {
  const R = 3959;
  const r = (x: number) => (x * Math.PI) / 180;
  const dLa = r(b.lat - a.lat);
  const dLo = r(b.lng - a.lng);
  const h = Math.sin(dLa / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(dLo / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h)) * roadFactor;
}

export function rankTechs(data: PickerData, input: PickerInput): PickerResult {
  const [skill] = input.appliance.split("|");
  const handy = data.techs.some((t) => t.handyman && t.skills.includes(skill));
  const areaInfo = data.areas.find((a) => a.name === input.area);
  const job: LatLng | null =
    areaInfo && areaInfo.lat != null && areaInfo.lng != null ? { lat: areaInfo.lat, lng: areaInfo.lng } : null;
  const tier = data.tiers[input.tier];
  const alerts: { text: string; warn: boolean }[] = [];
  const shared = data.sharedAreas?.includes(input.area) ?? false;

  const line = data.serviceLines?.find((l) => l.area === input.area);
  if (line) {
    const inside = line.insideZips.join(", ");
    if (!input.zip) alerts.push({ text: `Ask for the ZIP: ${input.area} is served inside ${line.name} only (${inside}).`, warn: false });
    else if (line.insideZips.includes(input.zip)) alerts.push({ text: `ZIP ${input.zip} is inside ${line.name}.`, warn: false });
    else alerts.push({ text: `ZIP ${input.zip} is past ${line.name}. ${line.outsideNote}`, warn: true });
  }
  if (areaInfo?.note) alerts.push({ text: areaInfo.note, warn: areaInfo.note.toUpperCase().includes("OUT OF SERVICE") });
  if (!job) alerts.push({ text: "Area not on the list, so no distance estimate. Check the Jobber map for who's nearby that day.", warn: false });
  else if (shared)
    alerts.push({ text: data.sharedAreaNote ?? `${input.area} is shared: book the tech who already has a stop there that day.`, warn: false });
  else if (!data.techs.some((t) => t.areas.includes(input.area)))
    alerts.push({ text: `No tech owns ${input.area} in the CSR guide, so home distance decides the ranking.`, warn: false });
  if (!input.day && input.slot === "mid") alerts.push({ text: "Middle of the day: home distance doesn't matter. Tick who already has a stop nearby that day.", warn: false });
  if (input.helper && data.helperNote) alerts.push({ text: data.helperNote, warn: false });
  if (input.parts) alerts.push({ text: `Add the ${data.office.label ?? "office"} pickup (+15 min) before this visit.`, warn: false });
  if (!handy && data.brandNotes?.[input.brand]) alerts.push({ text: data.brandNotes[input.brand], warn: false });
  if (data.applianceNotes?.[skill]) alerts.push({ text: data.applianceNotes[skill], warn: false });
  if (!handy && input.tier === "unknown") alerts.push({ text: "Unknown brand tier. Ask for the model number before choosing a tech.", warn: false });
  if (input.exclusive && data.exclusiveNotes?.[input.exclusive]) alerts.push({ text: data.exclusiveNotes[input.exclusive], warn: true });

  const applName = data.applianceNames[skill] ?? skill;

  const ranked: Ranked[] = data.techs
    .filter((t) => (handy ? t.handyman : !t.handyman))
    .map((t) => {
      const reasons: Reason[] = [];
      let ok = true;
      let score = 0;

      if (t.skills.includes(skill)) reasons.push({ text: `Does ${applName}`, kind: "yes" });
      else {
        reasons.push({ text: `Doesn't do ${applName}`, kind: "no" });
        ok = false;
      }
      if (ok && t.dislikes?.skills.includes(skill)) {
        score -= t.dislikes.penalty;
        reasons.push({ text: t.dislikes.note, kind: "no" });
      }

      if (!handy && ok) {
        if (input.tier === "unknown" || !tier) {
          reasons.push({ text: "Brand tier unknown", kind: "no" });
          score -= 1;
        } else if (!t.tiers.includes(input.tier)) {
          reasons.push({ text: `${tier.label} is outside their brands`, kind: "no" });
          ok = false;
        } else if (t.tierSkillLimits?.[input.tier] && !t.tierSkillLimits[input.tier].includes(skill)) {
          reasons.push({ text: `${tier.label}: only for ${t.tierSkillLimits[input.tier].map((s) => data.applianceNames[s] ?? s).join(", ")}`, kind: "no" });
          ok = false;
        } else {
          reasons.push({ text: `Handles ${tier.label.toLowerCase()} brands`, kind: "yes" });
          score += 2;
          if (tier.preferred?.includes(t.id)) score += 2;
          if (input.tier === "ultra" || input.tier === "mass") score += 1;
        }
      }

      if (input.exclusive) {
        if (t.exclusive?.includes(input.exclusive)) {
          score += 10;
          reasons.push({ text: "Exclusive account holder", kind: "yes" });
        } else if (!handy) {
          ok = false;
          reasons.push({ text: "This account type belongs to another tech", kind: "no" });
        }
      }

      if (input.diagnosedBy) {
        if (t.id === input.diagnosedBy) {
          score += 20;
          reasons.push({ text: "Diagnosed this job, so the repair stays with him", kind: "yes" });
        } else {
          ok = false;
          const who = data.techs.find((x) => x.id === input.diagnosedBy)?.name ?? "the tech who diagnosed it";
          reasons.push({ text: `Repair stays with ${who}, who diagnosed it`, kind: "no" });
        }
      }

      const today = input.day?.[t.id];
      const plan = input.day && job ? planInsertion(data, t.home, job, today?.route ?? [], input.window ?? "any", input.parts, input.notBefore) : undefined;
      if (input.nearby.includes(t.id)) {
        score += input.day ? 2 : 6;
        const where = today?.nearStops.length ? ` (${today.nearStops.slice(0, 3).join(", ")})` : "";
        reasons.push({ text: `Already has a stop near ${input.area} that day${where}`, kind: "yes" });
      }
      if (input.day) {
        const count = today?.count ?? 0;
        if (count >= FULL_DAY_STOPS) {
          score -= 4;
          reasons.push({ text: `Full day: ${count} stops already booked`, kind: "no" });
        } else {
          reasons.push({ text: count ? `${count} stop${count === 1 ? "" : "s"} booked that day` : "Nothing booked that day yet", kind: "" });
        }
      }

      if (t.areas.includes(input.area)) {
        score += 3;
        reasons.push({ text: `${input.area} is in their zone`, kind: "yes" });
      } else if (t.onlyAreas) {
        ok = false;
        reasons.push({ text: `Only covers ${t.areas.join(", ")}`, kind: "no" });
      } else if (t.areas.length && !shared) reasons.push({ text: "Outside their zone", kind: "no" });

      if (input.day && job) {
        const win = input.window ?? "any";
        const winName = win === "am" ? "morning" : win === "pm" ? "afternoon" : "day";
        if (!plan) {
          score -= 6;
          reasons.push({ text: `No room in his ${winName} for this job`, kind: "no" });
        } else if (!plan.located) {
          reasons.push({ text: `Could fit around ${fmtMinutes(plan.arrive)}; no distance check (home base or stop areas unknown)`, kind: "" });
        } else {
          score -= plan.extraMiles / 3;
          const where =
            plan.after && plan.before
              ? `between ${plan.after} and ${plan.before}`
              : plan.after
                ? `after ${plan.after}, then home`
                : plan.before
                  ? `first stop, before ${plan.before}`
                  : `only stop, from home${t.home?.label ? ` (${t.home.label})` : ""}`;
          const mi = Math.round(plan.extraMiles);
          reasons.push({
            text: `Best slot: ${where}. Adds ≈ ${mi} mi, arrives around ${fmtMinutes(plan.arrive)}${input.parts ? " (incl. office pickup)" : ""}`,
            kind: mi <= 8 ? "yes" : mi <= 16 ? "" : "no",
          });
        }
      } else if (t.home && job && input.slot !== "mid") {
        let d: number;
        let text: string;
        const home = t.home;
        if (input.slot === "first") {
          if (input.parts) {
            const toOffice = miles(home, data.office, data.roadFactor);
            const toJob = miles(data.office, job, data.roadFactor);
            d = toOffice + toJob;
            text = `≈ ${Math.round(d)} mi: home (${home.label}) → office ${Math.round(toOffice)} mi → job ${Math.round(toJob)} mi`;
          } else {
            d = miles(home, job, data.roadFactor);
            text = `≈ ${Math.round(d)} mi from home (${home.label}) to first stop`;
          }
        } else {
          d = miles(job, home, data.roadFactor);
          text = `≈ ${Math.round(d)} mi from last stop to home (${home.label})`;
        }
        score -= d / 5;
        const lim = input.parts ? 18 : 10;
        reasons.push({ text, kind: d <= lim ? "yes" : d <= lim * 2 ? "" : "no" });
      } else if (!t.home && input.slot !== "mid" && !handy) {
        reasons.push({ text: "Home base not set up, so no distance check", kind: "" });
      }

      for (const n of t.notes ?? []) reasons.push({ text: n, kind: "" });
      return { tech: t, ok, score, reasons, plan };
    })
    .sort((a, b) => Number(b.ok) - Number(a.ok) || b.score - a.score);

  return { ranked, alerts };
}

/** The first 5-digit ZIP in an address or text, or "". */
export function zipIn(text: string): string {
  return text.match(/\b(\d{5})(?:-\d{4})?\b/)?.[1] ?? "";
}

/** Service areas whose ZIP list includes this ZIP. */
export function areasForZip(data: PickerData, zip: string): string[] {
  return zip ? data.areas.filter((a) => a.zips?.includes(zip)).map((a) => a.name) : [];
}

/**
 * The service area a pasted address points to: by ZIP first, then by town
 * name (e.g. "..., Olney, Maryland" → Olney). Returns every match.
 */
export function areasForAddress(data: PickerData, text: string): { zip: string; areas: string[]; by: "zip" | "town" | "" } {
  const zip = zipIn(text);
  const byZip = areasForZip(data, zip);
  const town = townIn(data, text);
  if (byZip.length) {
    // A ZIP shared by two areas: the town named in the address decides.
    if (byZip.length > 1 && town && byZip.includes(town)) return { zip, areas: [town], by: "zip" };
    return { zip, areas: byZip, by: "zip" };
  }
  return { zip, areas: town ? [town] : [], by: town ? "town" : "" };
}

/** The service area named as a town in the text; the longest name wins ("north bethesda" over "bethesda"). */
function townIn(data: PickerData, text: string): string {
  const lower = ` ${text.toLowerCase().replace(/[^a-z0-9]+/g, " ")} `;
  const candidates = [
    ...data.areas.map((a) => ({ word: a.name.toLowerCase(), area: a.name })),
    ...Object.entries(ALIASES).map(([word, area]) => ({ word, area })),
  ]
    .filter((c) => data.areas.some((a) => a.name === c.area))
    .map((c) => ({ ...c, word: c.word.replace(/[^a-z0-9]+/g, " ").trim() }))
    .filter((c) => c.word && lower.includes(` ${c.word} `))
    .sort((a, b) => b.word.length - a.word.length);
  return candidates[0]?.area ?? "";
}
