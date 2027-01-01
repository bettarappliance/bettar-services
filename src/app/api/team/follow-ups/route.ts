import { addNote, followUpList } from "@/lib/server/followUps";
import { staffInfo } from "@/lib/server/parts";
import { errorResponse, requireStaff } from "@/lib/server/staff";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * POST { action: "list" } → unscheduled jobs and quotes awaiting approval, with call notes
 * POST { action: "note", kind, id, outcome, note?, nextDate? } → log a follow-up call
 * Team members only.
 */
export async function POST(req: Request) {
  try {
    const who = await requireStaff(req);
    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const headers = { "Cache-Control": "no-store" };
    if (body.action === "list") return Response.json(await followUpList(), { headers });
    if (body.action === "note") {
      const me = await staffInfo(who.uid, who.isAdmin);
      return Response.json({ notes: await addNote(body, me.name) }, { headers });
    }
    return Response.json({ error: "Unknown action." }, { status: 400 });
  } catch (err) {
    return errorResponse(err);
  }
}
