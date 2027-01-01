/**
 * Parts check-in: shared shapes and the Jobber title the check-in produces.
 * Client-safe (no server imports).
 */

export type PartStatus = "waiting" | "office" | "truck" | "installed";

export const PART_STATUS_LABEL: Record<PartStatus, string> = {
  waiting: "Still waiting",
  office: "In office",
  truck: "In truck",
  installed: "Installed",
};

/** One status change on a part: what it became, when (ISO) and who set it. Written by the server. */
export type PartEvent = { status: PartStatus; at: string; by: string };

/**
 * `tracking`: carrier tracking number while the part is on its way (optional).
 * `history`: every status change, oldest first (the server keeps it; the browser can't change it).
 */
export type PartLine = { name: string; status: PartStatus; eta: string; tracking?: string; history?: PartEvent[] };

/** Statuses only parts handlers (and the admin) can set or change: they say where the box physically is. */
export const HANDLER_ONLY: PartStatus[] = ["office", "truck", "installed"];

/** The latest status change on a part, if any. */
export const lastEvent = (p: PartLine): PartEvent | undefined => p.history?.[p.history.length - 1];

/** True when a part is somewhere only a parts handler can move it from. */
export const handlerLocked = (p: PartLine) => {
  const last = lastEvent(p);
  return Boolean(last && HANDLER_ONLY.includes(last.status));
};

/** Tracking numbers: letters and digits, 8 to 34 long (spaces removed). */
export const cleanTracking = (t: string) => t.replace(/\s+/g, "").toUpperCase().slice(0, 34);
export const TRACKING_FORMAT = /^[A-Z0-9]{8,34}$/;

/** A link to the carrier's tracking page, guessed from the number's shape. */
export function trackingLink(num: string): { carrier: string; url: string } {
  const n = cleanTracking(num);
  if (/^1Z[A-Z0-9]{16}$/.test(n)) return { carrier: "UPS", url: `https://www.ups.com/track?tracknum=${n}` };
  if (/^9\d{19,21}$/.test(n)) return { carrier: "USPS", url: `https://tools.usps.com/go/TrackConfirmAction?tLabels=${n}` };
  if (/^\d{12}$|^\d{15}$|^\d{20}$|^\d{22}$/.test(n)) return { carrier: "FedEx", url: `https://www.fedex.com/fedextrack/?trknbr=${n}` };
  return { carrier: "Track", url: `https://www.google.com/search?q=${encodeURIComponent(n)}+tracking` };
}

/** Pulls tracking numbers out of pasted text (e.g. FedEx links or a chat message). */
export function trackingNumbersIn(text: string): string[] {
  const out = new Set<string>();
  for (const m of text.matchAll(/trknbr=([A-Za-z0-9]+)/g)) out.add(cleanTracking(m[1]));
  for (const m of text.matchAll(/\b(1Z[A-Z0-9]{16}|\d{12,22})\b/gi)) out.add(cleanTracking(m[1]));
  return [...out];
}

/** One job's parts, as saved by the in-house team. */
export type PartsCheckIn = {
  jobId: string;
  jobNumber: number;
  client: string;
  city: string;
  title: string; // the open visit title (or job title) at check-in
  techs: string[];
  parts: PartLine[];
  note: string;
  updatedAt: string; // ISO
  updatedBy: string;
  updatedByUid?: string;
};

/** A job found by the check-in search, with the parts on it in Jobber. */
export type PartsJob = {
  jobId: string;
  jobNumber: number;
  client: string;
  city: string;
  title: string;
  techs: string[];
  parts: string[]; // line item names that look like parts
  url: string | null;
};

/** Line items that are fees or labor, not parts. */
const NOT_A_PART = /\b(labor|labour|diagnos\w*|service\s*call|trip|fee|haul|install(ation)?|delivery|discount|credit|warranty|L\d{1,3})\b/i;
export const isPartLine = (name: string) => Boolean(name.trim()) && !NOT_A_PART.test(name);

/** "12/31" style ETA must be month/day, optionally with a year. */
export const ETA_FORMAT = /^\d{1,2}\/\d{1,2}(\/\d{2,4})?$/;

/**
 * The parts bracket for the Jobber title, in the team's format, e.g.
 * "[Part in office]", "[2 parts in truck]", "[1 part in office, 1 part ETA 1/4]".
 */
export function partsBracket(parts: PartLine[]): string {
  const open = parts.filter((p) => p.status !== "installed");
  if (!parts.length) return "";
  if (!open.length) return parts.length === 1 ? "[Part installed]" : "[Parts installed]";
  const one = parts.length === 1;
  const seg = (n: number, what: string) => (one ? `Part ${what}` : `${n} part${n === 1 ? "" : "s"} ${what}`);
  const out: string[] = [];
  const office = open.filter((p) => p.status === "office").length;
  const truck = open.filter((p) => p.status === "truck").length;
  if (office) out.push(seg(office, "in office"));
  if (truck) out.push(seg(truck, "in truck"));
  const waiting = open.filter((p) => p.status === "waiting");
  const byEta = new Map<string, number>();
  for (const p of waiting) byEta.set(p.eta || "", (byEta.get(p.eta || "") ?? 0) + 1);
  for (const [eta, n] of byEta) out.push(seg(n, eta ? `ordered ETA ${eta}` : "ordered"));
  return `[${out.join(", ")}]`;
}

const PARTS_WORDS = /\b(parts?|eta|ordered|ordering|installed)\b/i;

/**
 * Removes the parts wording from the title's notes and keeps everything else:
 * "(opted for Jan 4, pls call; Parts in office)" becomes "(opted for Jan 4, pls call)".
 */
function withoutPartsNotes(title: string): string {
  return title.replace(/\s*([([])([^)\]]*)([)\]])/g, (whole, open: string, inner: string, close: string) => {
    if (!PARTS_WORDS.test(inner)) return whole;
    const keep = inner
      .split(/[;,]/)
      .map((x) => x.trim())
      .filter((x) => x && !PARTS_WORDS.test(x) && !/^(or\s+)?\d{1,2}\/\d{1,2}(\/\d{2,4})?$/.test(x));
    return keep.length ? ` ${open}${keep.join(", ")}${close}` : "";
  });
}

/** The visit title with its old parts note swapped for the new bracket. */
export function titleWithParts(title: string, parts: PartLine[]): string {
  const base = withoutPartsNotes(title).replace(/\s{2,}/g, " ").trim();
  const bracket = partsBracket(parts);
  return bracket ? `${base} ${bracket}` : base;
}
