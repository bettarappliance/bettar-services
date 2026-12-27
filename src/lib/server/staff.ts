import { adminAuth, adminDb } from "./firebaseAdmin";

/** The site admin account (same UID the Firestore rules use). */
export const ADMIN_UID = "oEGMV2QVurfSHEBnr2po3N9H80L2";

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

/**
 * Checks the Firebase ID token in the Authorization header and that the
 * account is on the team list. Throws HttpError(401/403) otherwise.
 */
export async function requireStaff(req: Request, opts: { adminOnly?: boolean } = {}) {
  const header = req.headers.get("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!token) throw new HttpError(401, "Sign in first.");

  let uid: string;
  try {
    uid = (await adminAuth().verifyIdToken(token)).uid;
  } catch {
    throw new HttpError(401, "Your sign-in expired. Sign in again.");
  }

  if (opts.adminOnly && uid !== ADMIN_UID) throw new HttpError(403, "Only the site admin can do this.");
  if (uid !== ADMIN_UID) {
    const staff = await adminDb().doc(`staff/${uid}`).get();
    if (!staff.exists) throw new HttpError(403, "This account isn't on the Bettar team list.");
  }
  return { uid, isAdmin: uid === ADMIN_UID };
}

export function errorResponse(err: unknown) {
  if (err instanceof HttpError) return Response.json({ error: err.message }, { status: err.status });
  console.error(err);
  const message = err instanceof Error ? err.message : "Something went wrong.";
  return Response.json({ error: message }, { status: 500 });
}
