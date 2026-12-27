/**
 * Reads the job details the office fills in Jobber: the Appliance, Brand,
 * Model number and Parts status custom fields, plus the tech's notes in the
 * Diagnostic Fee line item ("Appliance:", "Model/Serial:").
 */

export type RawCustomField = { __typename?: string; label?: string; valueDropdown?: string; valueText?: string };
export type RawLineItem = { name?: string | null; description?: string | null };

export type JobDetails = {
  appliance: string;
  brand: string;
  model: string;
  partsStatus: string;
  /** Part ETA as typed (month/day/year). */
  partEta: string;
  /** What the tech wrote in the line item description. */
  reportAppliance: string;
  reportModel: string;
};

export const FIELD_LABELS = {
  appliance: "Appliance",
  brand: "Brand",
  model: "Model number",
  partsStatus: "Parts status",
  partEta: "Part ETA",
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

export function readJobDetails(fields: RawCustomField[] | null | undefined, lineItems: RawLineItem[] | null | undefined): JobDetails {
  const f = fields ?? [];
  const notes = (lineItems ?? []).map((l) => l.description ?? "").join("\n");
  return {
    appliance: fieldValue(f, FIELD_LABELS.appliance),
    brand: fieldValue(f, FIELD_LABELS.brand),
    model: fieldValue(f, FIELD_LABELS.model),
    partsStatus: fieldValue(f, FIELD_LABELS.partsStatus),
    partEta: fieldValue(f, FIELD_LABELS.partEta),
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
