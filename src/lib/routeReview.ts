/**
 * Reviews a booked day: each tech's route in time order, estimated miles,
 * stops that are a long detour, and moves to another tech that would save
 * miles while keeping the customer's time, the tech's skills and brand tier.
 * Suggestions only; nothing is changed in Jobber.
 */

import { applianceKind, visitStage } from "@/lib/jobDetails";
import {
  areaForCity,
  DAY_START,
  miles,
  planInsertion,
  stopLabel,
  stopStart,
  techIdFor,
  type DayStop,
  type LatLng,
  type PickerData,
  type RouteStop,
  type TechRule,
} from "@/lib/techPicker";

export type ReviewStop = {
  techId: string;
  label: string; // "Chevy Chase 1:00 PM"
  title: string;
  jobNumber: number | null;
  city: string;
  start: number | null;
  point: LatLng | null;
  isComplete: boolean;
  skill: string; // "" when the title doesn't say
  tier: string; // "" when no known brand in the title
  detour: number; // extra miles this stop adds to its own route
};

export type TechRoute = { tech: TechRule; stops: ReviewStop[]; miles: number; unplaced: number };

export type Move = {
  stop: ReviewStop;
  from: TechRule;
  to: TechRule;
  saves: number;
  arrive: number;
  after: string | null;
  checkSkills: boolean;
};

export type DayReview = { routes: TechRoute[]; moves: Move[]; unmatched: string[] };

/** A stop adding at least this many miles is shown as a detour. */
export const DETOUR_MILES = 12;
/** Only suggest a move that saves at least this many miles. */
const MIN_SAVING = 8;

const SKILL_OF: Record<string, string> = {
  cooking: "oven",
  refrigeration: "ref",
  dishwasher: "dw",
  washer: "washer",
  dryer: "dryer",
  "disposer or compactor": "other",
};

/** Brand tier named in a title; the longest brand name wins ("GE Profile" over "GE"). */
function tierInTitle(data: PickerData, title: string): string {
  let best = { tier: "", len: 0 };
  for (const [tier, t] of Object.entries(data.tiers)) {
    for (const label of t.brands) {
      for (const name of label.split("/").map((x) => x.replace(/\(.*?\)/g, "").trim()).filter(Boolean)) {
        const re = new RegExp(`(^|[^A-Za-z])${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![A-Za-z])`, "i");
        if (re.test(title) && name.length > best.len) best = { tier, len: name.length };
      }
    }
  }
  return best.tier;
}

function canTake(t: TechRule, s: ReviewStop): boolean {
  if (s.skill && !t.skills.includes(s.skill)) return false;
  if (s.tier) {
    if (!t.tiers.includes(s.tier)) return false;
    const limit = t.tierSkillLimits?.[s.tier];
    if (limit && s.skill && !limit.includes(s.skill)) return false;
  }
  return true;
}

export function reviewDay(data: PickerData, stops: DayStop[], notBefore = 0): DayReview {
  const dist = (a: LatLng | null | undefined, b: LatLng | null | undefined) => (a && b ? miles(a, b, data.roadFactor) : 0);
  const byTech = new Map<string, ReviewStop[]>();
  const unmatched = new Set<string>();

  for (const s of stops) {
    const id = techIdFor(data, s.tech);
    if (!id) {
      unmatched.add(s.tech);
      continue;
    }
    const a = areaForCity(data, s.city);
    const title = s.title ?? "";
    const kind = applianceKind(title);
    const list = byTech.get(id) ?? [];
    list.push({
      techId: id,
      label: stopLabel(s),
      title,
      jobNumber: s.jobNumber ?? null,
      city: s.city,
      start: stopStart(s),
      point: a?.lat != null && a?.lng != null ? { lat: a.lat, lng: a.lng } : null,
      isComplete: s.isComplete,
      skill: SKILL_OF[kind] ?? "",
      tier: tierInTitle(data, title),
      detour: 0,
    });
    byTech.set(id, list);
  }

  const routes: TechRoute[] = [];
  for (const tech of data.techs) {
    const list = (byTech.get(tech.id) ?? []).sort((x, y) => (x.start ?? 9999) - (y.start ?? 9999));
    const chain = list.filter((s) => s.start != null && s.point);
    let total = 0;
    chain.forEach((s, i) => {
      const prev = i === 0 ? tech.home ?? null : chain[i - 1].point;
      const next = i === chain.length - 1 ? tech.home ?? null : chain[i + 1].point;
      total += dist(prev, s.point);
      s.detour = Math.max(0, dist(prev, s.point) + dist(s.point, next) - dist(prev, next));
    });
    if (chain.length) total += dist(chain[chain.length - 1].point, tech.home ?? null);
    routes.push({ tech, stops: list, miles: total, unplaced: list.length - chain.length });
  }

  // Moves: for each upcoming stop, try it in every other tech's day around its booked time.
  const moves: Move[] = [];
  for (const r of routes) {
    for (const s of r.stops) {
      if (s.isComplete || s.start == null || !s.point || s.start < notBefore || s.detour < MIN_SAVING) continue;
      // Repair and RETURN visits stay with the tech who diagnosed the job.
      if (visitStage(s.title) === "repair" || /\bRETURN\b/.test(s.title)) continue;
      let best: Move | null = null;
      for (const other of routes) {
        const to = other.tech;
        if (to.id === r.tech.id || Boolean(to.handyman) !== Boolean(r.tech.handyman) || !canTake(to, s)) continue;
        const theirRoute: RouteStop[] = other.stops.map((x) => ({ label: x.label, lat: x.point?.lat, lng: x.point?.lng, start: x.start }));
        // Keep the customer's time: arrive no earlier than 30 minutes before the booked start, at most 90 minutes after.
        const window: [number, number] = [Math.max(DAY_START, s.start - 30), s.start + 90];
        const plan = planInsertion(data, to.home, s.point, theirRoute, window, false, notBefore);
        if (!plan || !plan.located) continue;
        const saves = s.detour - plan.extraMiles;
        if (saves >= MIN_SAVING && (!best || saves > best.saves)) {
          best = { stop: s, from: r.tech, to, saves, arrive: plan.arrive, after: plan.after, checkSkills: !s.skill || !s.tier };
        }
      }
      if (best) moves.push(best);
    }
  }
  moves.sort((a, b) => b.saves - a.saves);
  return { routes, moves: moves.slice(0, 8), unmatched: [...unmatched] };
}
