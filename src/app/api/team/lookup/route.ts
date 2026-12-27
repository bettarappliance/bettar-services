import { lookupCaller } from "@/lib/server/callerLookup";
import { errorResponse, requireStaff } from "@/lib/server/staff";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** POST { phone?, name?, clientId? } → the caller's history. Team members only. */
export async function POST(req: Request) {
  try {
    await requireStaff(req);
    const body = (await req.json().catch(() => ({}))) as { phone?: string; name?: string; clientId?: string };
    if (!body.phone && !body.name && !body.clientId) {
      return Response.json({ kind: "error", error: "Enter a phone number or name." }, { status: 400 });
    }
    const result = await lookupCaller(body);
    return Response.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    return errorResponse(err);
  }
}
