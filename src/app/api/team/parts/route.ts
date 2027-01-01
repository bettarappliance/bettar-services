import { changesSince, findJobs, listCheckIns, saveCheckIn, staffInfo } from "@/lib/server/parts";
import { errorResponse, requireStaff } from "@/lib/server/staff";
import { unscheduledJobs } from "@/lib/server/followUps";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * POST { action: "search", term } → jobs from Jobber with their parts
 * POST { action: "list" } → recent check-ins (the parts board), and whether this person can mark arrivals
 * POST { action: "jobber" } → unscheduled Jobber jobs whose title shows parts, not checked in here yet
 * POST { action: "changes", since } → check-ins changed after `since` (notifications)
 * POST { action: "save", checkIn } → save one job's parts check-in
 * Team members only.
 */
export async function POST(req: Request) {
  try {
    const who = await requireStaff(req);
    const body = (await req.json().catch(() => ({}))) as { action?: string; term?: string; since?: string; checkIn?: Record<string, unknown> };
    const headers = { "Cache-Control": "no-store" };
    if (body.action === "search") {
      const term = String(body.term ?? "").trim();
      if (term.length < 2) return Response.json({ error: "Type a job number or customer name." }, { status: 400 });
      return Response.json({ jobs: await findJobs(term) }, { headers });
    }
    if (body.action === "list") {
      const [checkIns, me] = await Promise.all([listCheckIns(), staffInfo(who.uid, who.isAdmin)]);
      return Response.json({ checkIns, canHandle: me.canHandle }, { headers });
    }
    if (body.action === "jobber") {
      const jobs = (await unscheduledJobs()).filter((j) => (j.section === "ready" || j.section === "parts") && j.partsSource === "title");
      return Response.json({ jobs }, { headers });
    }
    if (body.action === "changes") {
      const since = typeof body.since === "string" && !Number.isNaN(Date.parse(body.since)) ? new Date(body.since).toISOString() : new Date().toISOString();
      return Response.json({ checkIns: await changesSince(since), now: new Date().toISOString() }, { headers });
    }
    if (body.action === "save") {
      const me = await staffInfo(who.uid, who.isAdmin);
      return Response.json({ checkIn: await saveCheckIn(body.checkIn ?? {}, me.name, who.uid, me.canHandle) }, { headers });
    }
    return Response.json({ error: "Unknown action." }, { status: 400 });
  } catch (err) {
    return errorResponse(err);
  }
}
