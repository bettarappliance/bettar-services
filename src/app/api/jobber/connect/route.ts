import { randomBytes } from "node:crypto";
import { adminDb } from "@/lib/server/firebaseAdmin";
import { authorizeUrl, jobberConnected } from "@/lib/server/jobber";
import { errorResponse, requireStaff } from "@/lib/server/staff";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET → { connected } for any team member. */
export async function GET(req: Request) {
  try {
    await requireStaff(req);
    return Response.json({ connected: await jobberConnected() });
  } catch (err) {
    return errorResponse(err);
  }
}

/** POST → { url } to start the Jobber sign-in. Site admin only. */
export async function POST(req: Request) {
  try {
    const { uid } = await requireStaff(req, { adminOnly: true });
    const state = randomBytes(24).toString("hex");
    await adminDb().doc(`secrets/jobberOauthState`).set({ state, uid, expiresAt: Date.now() + 10 * 60_000 });
    return Response.json({ url: authorizeUrl(state) });
  } catch (err) {
    return errorResponse(err);
  }
}
