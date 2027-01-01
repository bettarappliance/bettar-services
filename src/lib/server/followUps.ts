import { followUpKey, type FollowUpItem, type FollowUpNote, type FollowUpOutcome, OUTCOME_LABEL } from "@/lib/followUps";
import { jobStage, parseEta, readPartsFromTitle } from "@/lib/jobDetails";
import { isPartLine, type PartsCheckIn } from "@/lib/parts";
import { adminDb } from "./firebaseAdmin";
import { jobberQuery } from "./jobber";
import {
  ACTION_REQUIRED_JOBS,
  AWAITING_QUOTES,
  AWAITING_QUOTES_BASIC,
  RECENT_QUOTES,
  UNSCHEDULED_JOBS,
  type RawQuote,
  type RawRecentQuote,
  type RawUnscheduledJob,
} from "./jobberQueries";
import { checkInsFor } from "./parts";

const NOTES = "followUps";
const NOTES_MAX = 20;
const isAnchor = (t: string) => /route anchor|internal anchor|home base|office parts pickup|warehouse/i.test(t);
const OUTCOMES = Object.keys(OUTCOME_LABEL) as FollowUpOutcome[];

function overdue(eta: string): boolean {
  const d = parseEta(eta);
  if (!d) return false;
  const now = new Date();
  return d.getTime() < new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
}

type Page<T> = { nodes: T[]; pageInfo: { hasNextPage: boolean; endCursor: string | null } };

async function allPages<T>(query: string, key: string, maxPages: number, vars: Record<string, unknown> = {}): Promise<T[]> {
  const out: T[] = [];
  let after: string | null = null;
  for (let i = 0; i < maxPages; i++) {
    const r: Record<string, Page<T>> = await jobberQuery(query, { ...vars, after });
    out.push(...r[key].nodes);
    if (!r[key].pageInfo.hasNextPage) break;
    after = r[key].pageInfo.endCursor;
  }
  return out;
}

/** Parts info for a job: the check-in wins over the title, since the office updates it when boxes arrive. */
function partsFor(title: string, checkIn?: PartsCheckIn) {
  const open = checkIn?.parts.filter((p) => p.status !== "installed") ?? [];
  if (checkIn && open.length) {
    if (open.some((p) => p.status === "office" || p.status === "truck")) {
      const where = open.some((p) => p.status === "office") ? "Part in office" : "Part in truck";
      const waiting = open.filter((p) => p.status === "waiting");
      return { section: waiting.length ? ("parts" as const) : ("ready" as const), partsStatus: waiting.length ? `${where}, ${waiting.length} still waiting` : where, partEta: waiting[0]?.eta ?? "", source: "check-in" as const };
    }
    const etas = open.map((p) => p.eta).filter(Boolean).sort((a, b) => (parseEta(a)?.getTime() ?? 0) - (parseEta(b)?.getTime() ?? 0));
    const latest = etas[etas.length - 1] ?? "";
    return { section: "parts" as const, partsStatus: "Part ordered", partEta: latest, source: "check-in" as const };
  }
  const t = readPartsFromTitle(title);
  if (t.partsStatus === "Part in office" || t.partsStatus === "Part in truck") return { section: "ready" as const, partsStatus: t.partsStatus, partEta: "", source: "title" as const };
  if (t.partsStatus === "Part ordered") return { section: "parts" as const, partsStatus: t.partsStatus, partEta: t.partEta, source: "title" as const };
  return { section: "other" as const, partsStatus: t.partsStatus, partEta: t.partEta, source: t.partsStatus ? ("title" as const) : undefined };
}

async function notesFor(keys: string[]): Promise<Map<string, FollowUpNote[]>> {
  const out = new Map<string, FollowUpNote[]>();
  if (!keys.length) return out;
  const db = adminDb();
  for (let i = 0; i < keys.length; i += 100) {
    const docs = await db.getAll(...keys.slice(i, i + 100).map((k) => db.collection(NOTES).doc(k)));
    for (const d of docs) if (d.exists) out.set(d.id, (d.data()?.notes ?? []) as FollowUpNote[]);
  }
  return out;
}

const NEEDS_QUOTE_DAYS = 60;
/** Titles that say no repair quote is coming (diagnosis only, declined, replacing, etc.). */
const NO_QUOTE_WANTED = /diagnos(is|tic)\s+only|no\s+repair|declin|not\s+(going\s+to\s+)?repair|replac|buy(ing)?\s+(a\s+)?new|\bsale\b|\bRETURN\b/;
const NO_QUOTE_STATUSES = new Set(["", "Part needed - quoting"]);

/** A job as a follow-up item, plus the facts the needs-a-quote check uses. */
type JobFacts = { item: FollowUpItem; clientId: string; titles: string[]; hasPartLines: boolean };

function toItem(j: RawUnscheduledJob, checkIn: PartsCheckIn | undefined, bucket: "unscheduled" | "action_required"): JobFacts {
  const visits = j.visits?.nodes ?? [];
  const open = visits.find((v) => !v.isComplete);
  const title = (open?.title || j.title || "").trim();
  const names = (vs: typeof visits) => [...new Set(vs.flatMap((v) => (v.assignedUsers?.nodes ?? []).map((u) => u.name?.full ?? "")).filter(Boolean))];
  const completed = visits.filter((v) => v.isComplete);
  const done = names(completed);
  const parts = partsFor(title, checkIn);
  const diagnosedAt = completed.map((v) => v.startAt).filter(Boolean).sort()[0] ?? null;
  const item: FollowUpItem = {
    kind: "job",
    id: j.id,
    number: String(j.jobNumber),
    client: j.client?.name ?? "",
    city: j.property?.address?.city ?? "",
    title,
    techs: done.length ? done : names(visits),
    url: j.jobberWebUri,
    createdAt: j.createdAt,
    section: parts.section,
    partsStatus: parts.partsStatus || undefined,
    partEta: parts.partEta || undefined,
    etaOverdue: parts.section === "parts" && Boolean(parts.partEta) && overdue(parts.partEta),
    partsSource: parts.source,
    diagnosedAt,
    jobBucket: bucket,
    notes: [],
  };
  return {
    item,
    clientId: j.client?.id ?? "",
    titles: [j.title ?? "", ...visits.map((v) => v.title ?? "")],
    hasPartLines: (j.lineItems?.nodes ?? []).some((l) => isPartLine(l.name ?? "")),
  };
}

/**
 * A diagnosed job still waiting on a repair quote: the diagnosis visit is done,
 * nothing says repair, parts or declined, there are no parts on the job, and
 * no quote was made for this customer since the diagnosis.
 */
function needsQuote({ item, clientId, titles, hasPartLines }: JobFacts, quotedSince: Map<string, string[]>): boolean {
  if (!item.diagnosedAt || daysAgo(item.diagnosedAt) > NEEDS_QUOTE_DAYS) return false;
  if (jobStage(titles) === "repair" || titles.some((t) => NO_QUOTE_WANTED.test(t))) return false;
  if (!NO_QUOTE_STATUSES.has(item.partsStatus ?? "") || item.partsSource === "check-in") return false;
  if (hasPartLines || !clientId) return false;
  const floor = Date.parse(item.diagnosedAt) - 86_400_000;
  return !(quotedSince.get(clientId) ?? []).some((q) => Date.parse(q) >= floor);
}

const daysAgo = (iso: string) => (Date.now() - Date.parse(iso)) / 86_400_000;

async function fetchJobs(query: string, maxPages: number) {
  return (await allPages<RawUnscheduledJob>(query, "jobs", maxPages)).filter(
    (j) => !isAnchor(`${j.title ?? ""} ${(j.visits?.nodes ?? []).map((v) => v.title ?? "").join(" ")}`),
  );
}

/** Unscheduled jobs with their parts status (used by the Parts page too). */
export async function unscheduledJobs(): Promise<FollowUpItem[]> {
  const jobs = await fetchJobs(UNSCHEDULED_JOBS, 5);
  const checkIns = await checkInsFor(jobs.map((j) => j.id));
  return jobs.map((j) => toItem(j, checkIns.get(j.id), "unscheduled").item);
}

/** Which customers got a quote when: every quote of the last 90 days, or just the ones awaiting a reply if that fails. */
async function quoteDatesByClient(): Promise<{ byClient: Map<string, string[]>; partial: boolean }> {
  const byClient = new Map<string, string[]>();
  const add = (clientId: string | undefined, at: string) => clientId && byClient.set(clientId, [...(byClient.get(clientId) ?? []), at]);
  try {
    const since = new Date(Date.now() - 90 * 86_400_000).toISOString();
    for (const q of await allPages<RawRecentQuote>(RECENT_QUOTES, "quotes", 5, { since })) add(q.client?.id, q.createdAt);
    return { byClient, partial: false };
  } catch {
    for (const q of await allPages<RawQuote>(AWAITING_QUOTES_BASIC, "quotes", 3)) add(q.client?.id, q.createdAt);
    return { byClient, partial: true };
  }
}

/** Unscheduled jobs, plus diagnosed jobs (unscheduled or "action required") that never got a quote. */
async function jobsWithQuoteCheck(): Promise<{ items: FollowUpItem[]; quoteCheck?: string }> {
  const [unscheduled, actionRequired] = await Promise.all([fetchJobs(UNSCHEDULED_JOBS, 5), fetchJobs(ACTION_REQUIRED_JOBS, 4).catch(() => null)]);
  const all = [...unscheduled, ...(actionRequired ?? [])];
  const checkIns = await checkInsFor(all.map((j) => j.id));
  let quotes: { byClient: Map<string, string[]>; partial: boolean } | null = null;
  let quoteCheck: string | undefined;
  try {
    quotes = await quoteDatesByClient();
    if (quotes.partial) quoteCheck = "Only quotes still waiting for a reply could be checked, so some of these may already have an approved quote.";
  } catch (err) {
    quoteCheck = `Couldn't check quotes, so "Needs a quote" is empty: ${err instanceof Error ? err.message : "Jobber error"}`;
  }
  if (!actionRequired) quoteCheck = [quoteCheck, "Jobs that are done but not closed couldn't be loaded, so only unscheduled jobs were checked for missing quotes."].filter(Boolean).join(" ");

  const items: FollowUpItem[] = [];
  for (const j of unscheduled) {
    const facts = toItem(j, checkIns.get(j.id), "unscheduled");
    if (quotes && facts.item.section === "other" && needsQuote(facts, quotes.byClient)) facts.item.section = "needs_quote";
    items.push(facts.item);
  }
  for (const j of actionRequired ?? []) {
    const facts = toItem(j, checkIns.get(j.id), "action_required");
    if (quotes && needsQuote(facts, quotes.byClient)) items.push({ ...facts.item, section: "needs_quote" });
  }
  return { items, quoteCheck };
}

export async function awaitingQuotes(): Promise<FollowUpItem[]> {
  let quotes: RawQuote[];
  try {
    quotes = await allPages<RawQuote>(AWAITING_QUOTES, "quotes", 3);
  } catch (err) {
    // Older API versions may not have the sent/viewed fields; retry with the basics before giving up.
    if (!/field|doesn't exist|undefined/i.test(err instanceof Error ? err.message : "")) throw err;
    quotes = await allPages<RawQuote>(AWAITING_QUOTES_BASIC, "quotes", 3);
  }
  return quotes.map((q) => ({
    kind: "quote",
    id: q.id,
    number: String(q.quoteNumber),
    client: q.client?.name ?? "",
    city: q.property?.address?.city ?? "",
    title: (q.title ?? "").trim(),
    techs: [],
    url: q.jobberWebUri,
    createdAt: q.createdAt,
    section: "quote",
    sentAt: q.sentAt ?? null,
    viewedAt: q.clientHubViewedAt ?? null,
    total: q.amounts?.total ?? null,
    notes: [],
  }));
}

/** Both lists, with call notes attached. A list that fails comes back as an error message instead. */
export async function followUpList() {
  const [jobs, quotes] = await Promise.allSettled([jobsWithQuoteCheck(), awaitingQuotes()]);
  const items = [...(jobs.status === "fulfilled" ? jobs.value.items : []), ...(quotes.status === "fulfilled" ? quotes.value : [])];
  const notes = await notesFor(items.map((i) => followUpKey(i.kind, i.id)));
  for (const i of items) i.notes = notes.get(followUpKey(i.kind, i.id)) ?? [];
  const msg = (r: PromiseSettledResult<unknown>) => (r.status === "rejected" ? (r.reason instanceof Error ? r.reason.message : "Couldn't load from Jobber.") : undefined);
  return { items, errors: { jobs: msg(jobs), quotes: msg(quotes), needsQuote: jobs.status === "fulfilled" ? jobs.value.quoteCheck : undefined } };
}

export async function addNote(input: { kind?: unknown; id?: unknown; outcome?: unknown; note?: unknown; nextDate?: unknown }, by: string): Promise<FollowUpNote[]> {
  const kind = input.kind === "quote" ? "quote" : input.kind === "job" ? "job" : null;
  const id = typeof input.id === "string" && /^[A-Za-z0-9=_-]{4,200}$/.test(input.id) ? input.id : "";
  if (!kind || !id) throw new Error("Pick a job or quote first.");
  const outcome = OUTCOMES.includes(input.outcome as FollowUpOutcome) ? (input.outcome as FollowUpOutcome) : null;
  if (!outcome) throw new Error("Pick what happened on the call.");
  const nextDate = typeof input.nextDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(input.nextDate) ? input.nextDate : undefined;
  if (outcome === "call_back" && !nextDate) throw new Error("Pick the date to call back.");
  const note: FollowUpNote = { at: new Date().toISOString(), by, outcome, note: String(input.note ?? "").trim().slice(0, 500), ...(nextDate ? { nextDate } : {}) };
  const ref = adminDb().collection(NOTES).doc(followUpKey(kind, id));
  return adminDb().runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    const notes = [...((snap.data()?.notes ?? []) as FollowUpNote[]), note].slice(-NOTES_MAX);
    tx.set(ref, { kind, id, notes, updatedAt: note.at });
    return notes;
  });
}
