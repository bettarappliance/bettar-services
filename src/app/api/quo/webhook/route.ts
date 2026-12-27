import { createHmac, timingSafeEqual } from "node:crypto";
import { FieldValue } from "firebase-admin/firestore";
import { adminDb } from "@/lib/server/firebaseAdmin";
import { toE164 } from "@/lib/server/phone";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Quo call webhook. Verifies Quo's signature, then keeps a short-lived
 * "live calls" record (number, line, status, time) so the team caller page
 * updates the moment a call rings. No transcripts or customer details are
 * stored here; the page looks those up from Jobber and Quo on demand.
 *
 * Env: QUO_WEBHOOK_SECRET (the whsec_... key Quo shows when the webhook is created).
 */
function verify(raw: string, headers: Headers): boolean {
  const id = headers.get("webhook-id");
  const ts = headers.get("webhook-timestamp");
  const sigs = headers.get("webhook-signature");
  const secret = process.env.QUO_WEBHOOK_SECRET;
  if (!id || !ts || !sigs || !secret) return false;
  if (Math.abs(Date.now() / 1000 - Number(ts)) > 5 * 60) return false;

  const key = Buffer.from(secret.replace(/^whsec_/, ""), "base64");
  const expected = createHmac("sha256", key).update(`${id}.${ts}.${raw}`).digest();
  return sigs.split(" ").some((entry) => {
    const [version, sig] = entry.split(",");
    if (version !== "v1" || !sig) return false;
    const got = Buffer.from(sig, "base64");
    return got.length === expected.length && timingSafeEqual(got, expected);
  });
}

type QuoEvent = {
  type?: string;
  data?: {
    resource?: { id?: string; direction?: string; createdAt?: string };
    context?: { phoneNumberId?: string | null; participants?: { external?: string[]; workspace?: string[] } };
  };
};

const STATUS: Record<string, string> = {
  "call.ringing": "ringing",
  "call.answered": "answered",
  "call.missed": "missed",
  "call.completed": "completed",
  "call.ended": "ended",
  "call.voicemail.completed": "voicemail",
  "call.forwarded": "forwarded",
};

export async function POST(req: Request) {
  const raw = await req.text();
  if (!verify(raw, req.headers)) return new Response("invalid signature", { status: 401 });

  let event: QuoEvent;
  try {
    event = JSON.parse(raw) as QuoEvent;
  } catch {
    return new Response("bad json", { status: 400 });
  }

  const status = STATUS[event.type ?? ""];
  const call = event.data?.resource;
  // Only incoming calls matter for "who's calling".
  if (!status || !call?.id || call.direction !== "incoming") return new Response("ignored", { status: 200 });

  const external = event.data?.context?.participants?.external ?? [];
  const line = event.data?.context?.participants?.workspace?.[0] ?? null;
  const ref = adminDb().doc(`liveCalls/${call.id}`);
  const update: Record<string, unknown> = {
    status,
    phone: toE164(external[0]) ?? null,
    line: toE164(line),
    updatedAt: FieldValue.serverTimestamp(),
    expireAt: new Date(Date.now() + 24 * 3600_000),
  };
  if (status === "ringing") update.ringingAt = call.createdAt ?? new Date().toISOString();

  // A later event (e.g. "completed") must not be overwritten by a late "ringing".
  await adminDb().runTransaction(async (tx) => {
    const cur = await tx.get(ref);
    const order = ["ringing", "forwarded", "answered", "missed", "voicemail", "completed", "ended"];
    const prev = cur.exists ? String(cur.get("status")) : null;
    if (prev && order.indexOf(prev) > order.indexOf(status)) {
      delete update.status;
    }
    tx.set(ref, update, { merge: true });
  });

  return new Response("ok", { status: 200 });
}
