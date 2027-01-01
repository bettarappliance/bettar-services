import { cleanTracking, HANDLER_ONLY, isPartLine, TRACKING_FORMAT, type PartEvent, type PartLine, type PartsCheckIn, type PartsJob, type PartStatus, ETA_FORMAT } from "@/lib/parts";
import { adminDb } from "./firebaseAdmin";
import { jobberQuery } from "./jobber";
import { FIND_JOBS, type RawPartsJob } from "./jobberQueries";
import { HttpError } from "./staff";

const COLLECTION = "partsCheckIns";
const STATUSES: PartStatus[] = ["waiting", "office", "truck", "installed"];

function toJob(j: RawPartsJob): PartsJob {
  const visits = j.visits?.nodes ?? [];
  const open = visits.find((v) => !v.isComplete && v.title);
  return {
    jobId: j.id,
    jobNumber: j.jobNumber,
    client: j.client?.name ?? "",
    city: j.property?.address?.city ?? "",
    title: (open?.title || j.title || "").trim(),
    techs: [...new Set(visits.flatMap((v) => (v.assignedUsers?.nodes ?? []).map((u) => u.name?.full ?? "")).filter(Boolean))],
    parts: (j.lineItems?.nodes ?? []).map((l) => l.name ?? "").filter(isPartLine),
    url: j.jobberWebUri,
  };
}

/** Jobs matching a job number or customer name; an exact job number comes first. */
export async function findJobs(term: string): Promise<PartsJob[]> {
  const clean = term.replace(/^#/, "").trim();
  const r = await jobberQuery<{ jobs: { nodes: RawPartsJob[] } }>(FIND_JOBS, { term: clean });
  const jobs = (r.jobs?.nodes ?? []).map(toJob);
  const n = Number(clean);
  return Number.isInteger(n) && n > 0 ? [...jobs.filter((j) => j.jobNumber === n), ...jobs.filter((j) => j.jobNumber !== n)] : jobs;
}

function cleanParts(parts: unknown): PartLine[] {
  if (!Array.isArray(parts)) return [];
  return parts
    .map((p) => ({
      name: String(p?.name ?? "").trim().slice(0, 200),
      status: (STATUSES.includes(p?.status) ? p.status : "waiting") as PartStatus,
      eta: ETA_FORMAT.test(String(p?.eta ?? "").trim()) ? String(p.eta).trim() : "",
      tracking: TRACKING_FORMAT.test(cleanTracking(String(p?.tracking ?? ""))) ? cleanTracking(String(p.tracking)) : "",
    }))
    .filter((p) => p.name)
    .slice(0, 20);
}

const HISTORY_MAX = 30;
const key = (name: string) => name.trim().toLowerCase();

/**
 * Carries each part's history over from the saved check-in (matched by name)
 * and logs a new entry when its status changed. Throws if someone who isn't a
 * parts handler sets or changes an "in office / in truck / installed" status.
 */
function withHistory(next: PartLine[], prev: PartLine[], by: string, at: string, canHandle: boolean): PartLine[] {
  const pool = new Map<string, PartLine[]>();
  for (const p of prev) pool.set(key(p.name), [...(pool.get(key(p.name)) ?? []), p]);
  const used = new Set<PartLine>();
  const out = next.map((p) => {
    const match = pool.get(key(p.name))?.shift();
    if (match) used.add(match);
    const before = match?.status;
    const changed = before !== p.status;
    if (!canHandle && changed && (HANDLER_ONLY.includes(p.status) || (before && HANDLER_ONLY.includes(before)))) {
      throw new HttpError(403, `Only parts handlers can mark "${p.name}" as arrived, in a truck or installed. Ask Mernielyn or Jessica.`);
    }
    const history: PartEvent[] = [...(match?.history ?? [])];
    if (changed) history.push({ status: p.status, at, by });
    return { ...p, history: history.slice(-HISTORY_MAX) };
  });
  if (!canHandle) {
    const removed = prev.filter((p) => !used.has(p) && HANDLER_ONLY.includes(p.status));
    if (removed.length) throw new HttpError(403, `Only parts handlers can remove "${removed[0].name}", since it's already arrived.`);
  }
  return out;
}

export async function saveCheckIn(input: Partial<PartsCheckIn>, by: string, byUid: string, canHandle: boolean): Promise<PartsCheckIn> {
  if (!input.jobId || !input.jobNumber) throw new Error("Pick a job first.");
  const ref = adminDb().collection(COLLECTION).doc(String(input.jobId));
  const at = new Date().toISOString();
  return adminDb().runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    const prev = snap.exists ? ((snap.data() as PartsCheckIn).parts ?? []) : [];
    const entry: PartsCheckIn = {
      jobId: String(input.jobId),
      jobNumber: Number(input.jobNumber),
      client: String(input.client ?? "").slice(0, 120),
      city: String(input.city ?? "").slice(0, 80),
      title: String(input.title ?? "").slice(0, 300),
      techs: Array.isArray(input.techs) ? input.techs.map(String).slice(0, 5) : [],
      parts: withHistory(cleanParts(input.parts), prev, by, at, canHandle),
      note: String(input.note ?? "").slice(0, 500),
      updatedAt: at,
      updatedBy: by,
      updatedByUid: byUid,
    };
    if (!entry.parts.length) throw new Error("Add at least one part.");
    tx.set(ref, entry);
    return entry;
  });
}

/** Check-ins from the last 45 days, newest first. */
export async function listCheckIns(): Promise<PartsCheckIn[]> {
  const since = new Date(Date.now() - 45 * 86_400_000).toISOString();
  const snap = await adminDb().collection(COLLECTION).where("updatedAt", ">=", since).orderBy("updatedAt", "desc").limit(200).get();
  return snap.docs.map((d) => d.data() as PartsCheckIn);
}

/** Check-ins changed after a time (for notifications); small and cheap to poll. */
export async function changesSince(since: string): Promise<PartsCheckIn[]> {
  const floor = new Date(Date.now() - 2 * 86_400_000).toISOString();
  const from = since > floor ? since : floor;
  const snap = await adminDb().collection(COLLECTION).where("updatedAt", ">", from).orderBy("updatedAt", "desc").limit(20).get();
  return snap.docs.map((d) => d.data() as PartsCheckIn);
}

/** Latest check-ins for a set of Jobber job ids (for the caller page). */
export async function checkInsFor(jobIds: string[]): Promise<Map<string, PartsCheckIn>> {
  const out = new Map<string, PartsCheckIn>();
  const ids = [...new Set(jobIds)].slice(0, 30);
  if (!ids.length) return out;
  const refs = ids.map((id) => adminDb().collection(COLLECTION).doc(id));
  const docs = await adminDb().getAll(...refs);
  for (const d of docs) if (d.exists) out.set(d.id, d.data() as PartsCheckIn);
  return out;
}

/**
 * The team member's name for "updated by", and whether they can mark parts as
 * arrived (the `partsHandler` flag on their staff record; the admin always can).
 */
export async function staffInfo(uid: string, isAdmin: boolean): Promise<{ name: string; canHandle: boolean }> {
  const doc = await adminDb().doc(`staff/${uid}`).get();
  const data = doc.exists ? doc.data() : undefined;
  const name = String(data?.name ?? "") || (isAdmin ? "Admin" : "Team");
  return { name, canHandle: isAdmin || data?.partsHandler === true };
}
