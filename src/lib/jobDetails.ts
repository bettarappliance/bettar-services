/**
 * Reads the job details the office fills in Jobber: the Appliance, Brand and
 * Model number custom fields, the parts status written in the job or visit
 * title (e.g. "[Part ordered ETA 12/31]"), and the tech's notes in the
 * Diagnostic Fee line item ("Appliance:", "Model/Serial:").
 */

export type RawCustomField = { __typename?: string; label?: string; valueDropdown?: string; valueText?: string };
export type RawLineItem = { name?: string | null; description?: string | null };

export type JobDetails = {
  appliance: string;
  brand: string;
  model: string;
  /** Parts status read from the title, e.g. "Part ordered". */
  partsStatus: string;
  /** Latest part ETA found in the title, as typed (month/day/year). */
  partEta: string;
  /** What the tech wrote in the line item description. */
  reportAppliance: string;
  reportModel: string;
};

export const FIELD_LABELS = {
  appliance: "Appliance",
  brand: "Brand",
  model: "Model number",
} as const;

/** Parts statuses that still need a follow-up (quote, order or return visit). */
export const PARTS_WAITING = new Set([
  "part needed - quoting",
  "quote sent - waiting on customer",
  "part ordered",
  "part in office",
  "part in truck",
]);

const norm = (s: string | null | undefined) => String(s ?? "").trim().toLowerCase();

function fieldValue(fields: RawCustomField[], label: string): string {
  const f = fields.find((x) => norm(x.label) === norm(label));
  return String(f?.valueDropdown ?? f?.valueText ?? "").trim();
}

function reportLine(text: string, name: RegExp): string {
  for (const line of text.split(/\r?\n/)) {
    const m = line.match(name);
    if (m) return line.slice(m[0].length).trim();
  }
  return "";
}

// Order matters: the first match wins, so later steps are checked first.
const PART_STEPS: [string, RegExp][] = [
  ["Customer declined", /\bdeclined\b/i],
  ["Part installed", /\binstalled\b/i],
  ["Part in truck", /\bin\s+(the\s+)?truck\b/i],
  ["Part in office", /\bin\s+(the\s+)?office\b|\bpart[s]?\s+received\b/i],
  ["Quote sent - waiting on customer", /\bquote\s+sent\b|\bwaiting\s+on\s+(the\s+)?customer\b/i],
  ["Part ordered", /\bordered\b|\bordering\b|\beta\b/i],
  ["Part needed - quoting", /\bquoting\b|\bpart[s]?\s+needed\b|\bneeds?\s+(a\s+)?part/i],
  ["No parts needed", /\bno\s+parts?\b/i],
];

const DATE_IN_TEXT = /\b(\d{1,2}\/\d{1,2}(?:\/\d{2,4})?)\b/g;

/**
 * Parts status and ETA from a title. The agreed format is a bracket such as
 * "[Part ordered ETA 12/31]" or "[Part in office]"; older free-text notes like
 * "(Parts ETA 12/31)" are read too. With several ETAs, the latest one wins.
 */
export function readPartsFromTitle(title: string, now = new Date()): { partsStatus: string; partEta: string } {
  const bracket = [...title.matchAll(/\[([^\]]*)\]/g)].map((m) => m[1]).find((t) => /part|quote|declined|eta/i.test(t));
  const text = bracket ?? (/\bparts?\b|\beta\b|\bquote\b/i.test(title) ? title : "");
  if (!text) return { partsStatus: "", partEta: "" };
  const partsStatus = PART_STEPS.find(([, re]) => re.test(text))?.[0] ?? "";
  const etaText = text.split(/\beta\b/i).slice(1).join(" ");
  let partEta = "";
  let latest = -Infinity;
  for (const m of etaText.matchAll(DATE_IN_TEXT)) {
    const d = parseEta(m[1], now);
    if (d && d.getTime() > latest) {
      latest = d.getTime();
      partEta = m[1];
    }
  }
  return { partsStatus, partEta };
}

export function readJobDetails(
  fields: RawCustomField[] | null | undefined,
  lineItems: RawLineItem[] | null | undefined,
  titles: string[] = [],
): JobDetails {
  const f = fields ?? [];
  const notes = (lineItems ?? []).map((l) => l.description ?? "").join("\n");
  const parts = titles.map((t) => readPartsFromTitle(t)).find((p) => p.partsStatus || p.partEta) ?? { partsStatus: "", partEta: "" };
  return {
    appliance: fieldValue(f, FIELD_LABELS.appliance),
    brand: fieldValue(f, FIELD_LABELS.brand),
    model: fieldValue(f, FIELD_LABELS.model),
    partsStatus: parts.partsStatus,
    partEta: parts.partEta,
    reportAppliance: reportLine(notes, /^\s*appliance\s*:/i),
    reportModel: reportLine(notes, /^\s*model(\s*\/\s*serial)?\s*:/i),
  };
}

/** "D/W - Dishwasher" → "D/W" */
export const applianceCode = (value: string) => value.split(" - ")[0].trim();

const KINDS: [string, RegExp][] = [
  ["cooking", /\b(G\s?RNG|RNG|GAS\s?C\/T|C\/T|DBL\s?W\/O|W\/O|OTR|range|oven|stove|cooktop|microwave)\b/i],
  ["refrigeration", /\b(RFG|I\/M|B\/C|W\/C|refrigerator|fridge|freezer|ice\s?maker|wine|beverage)\b/i],
  ["dishwasher", /\b(D\/W|dishwasher)\b/i],
  ["washer", /\b(A\/W|washer|washing)\b/i],
  ["dryer", /\b(A\/D|G\/D|dryer)\b/i],
  ["disposer or compactor", /\b(DISP|T\/C|dispos\w*|compactor)\b/i],
];

/** Broad appliance kind from a code or free text, or "" when unclear. */
export function applianceKind(text: string): string {
  const hits = KINDS.filter(([, re]) => re.test(text)).map(([k]) => k);
  return hits.length === 1 ? hits[0] : "";
}

/** True when the booked appliance and the tech's report clearly disagree. */
export function applianceMismatch(d: JobDetails): boolean {
  const booked = applianceKind(d.appliance);
  const found = applianceKind(d.reportAppliance);
  return Boolean(booked && found && booked !== found);
}

/** Booking fields still blank (the model counts as filled if the tech wrote it). */
export function missingFields(d: JobDetails): string[] {
  const out: string[] = [];
  if (!d.appliance) out.push(FIELD_LABELS.appliance);
  if (!d.brand) out.push(FIELD_LABELS.brand);
  if (!d.model && !d.reportModel) out.push(FIELD_LABELS.model);
  return out;
}

/**
 * Reads a month/day date such as "1/12", "1/12/27" or "1/12/2027". Without a
 * year it picks the next 1/12 within about two months back, so a date typed in
 * December for January lands in the new year.
 */
export function parseEta(text: string, now = new Date()): Date | null {
  const m = text.trim().match(/^(\d{1,2})[/.-](\d{1,2})(?:[/.-](\d{2,4}))?$/);
  if (!m) return null;
  const month = Number(m[1]) - 1;
  const day = Number(m[2]);
  let year = m[3] ? Number(m[3]) : now.getFullYear();
  if (m[3] && m[3].length === 2) year += 2000;
  let d = new Date(year, month, day);
  if (d.getMonth() !== month || d.getDate() !== day) return null;
  if (!m[3] && d.getTime() < now.getTime() - 60 * 86_400_000) d = new Date(year + 1, month, day);
  return d;
}

/** The part is still on order and its ETA has passed. */
export function etaOverdue(d: JobDetails, now = new Date()): boolean {
  if (d.partsStatus.toLowerCase() !== "part ordered") return false;
  const eta = parseEta(d.partEta, now);
  if (!eta) return false;
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return eta.getTime() < today.getTime();
}

/** The title without notes in (round) or [square] brackets. */
const withoutNotes = (title: string) => title.replace(/\([^)]*\)|\[[^\]]*\]/g, " ");

/**
 * The team's title rule: "Repair" in the title (outside the notes) means the
 * repair visit, so the quote was approved. Without it, the visit is the
 * diagnosis. Route anchors and blank titles return "".
 */
export function visitStage(title: string): "repair" | "diagnosis" | "" {
  const main = withoutNotes(title).trim();
  if (!main || /route anchor|internal anchor|home base/i.test(main)) return "";
  return /\brepair(s|ed|ing)?\b/i.test(main) ? "repair" : "diagnosis";
}

/** A job has reached the repair stage once any of its titles says so. */
export function jobStage(titles: string[]): "repair" | "diagnosis" | "" {
  const stages = titles.map(visitStage).filter(Boolean);
  if (stages.includes("repair")) return "repair";
  return stages.length ? "diagnosis" : "";
}
