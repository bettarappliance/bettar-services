import { adminDb } from "@/lib/server/firebaseAdmin";
import { exchangeCode } from "@/lib/server/jobber";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Jobber redirects here after the admin clicks Allow Access. */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const back = (status: string) => Response.redirect(new URL(`/team/caller?jobber=${status}`, url.origin), 302);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  if (!code || !state) return back("cancelled");

  try {
    const ref = adminDb().doc("secrets/jobberOauthState");
    const saved = (await ref.get()).data() as { state?: string; expiresAt?: number } | undefined;
    await ref.delete();
    if (!saved || saved.state !== state || (saved.expiresAt ?? 0) < Date.now()) return back("expired");
    await exchangeCode(code);
    return back("connected");
  } catch (err) {
    console.error(err);
    return back("failed");
  }
}
