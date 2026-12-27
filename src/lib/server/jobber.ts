import { adminDb } from "./firebaseAdmin";

/**
 * Jobber GraphQL API, read-only use. The app is created in the Jobber
 * Developer Center with read scopes only. Tokens live in Firestore at
 * secrets/jobber, which client code can never read (rules deny it; only the
 * Admin SDK on the server bypasses rules).
 *
 * Env: JOBBER_CLIENT_ID, JOBBER_CLIENT_SECRET, JOBBER_REDIRECT_URI,
 *      JOBBER_API_VERSION (optional).
 */
const OAUTH_AUTHORIZE = "https://api.getjobber.com/api/oauth/authorize";
const OAUTH_TOKEN = "https://api.getjobber.com/api/oauth/token";
const GRAPHQL = "https://api.getjobber.com/api/graphql";
const TOKEN_DOC = "secrets/jobber";

type Tokens = { accessToken: string; refreshToken: string; expiresAt: number };

function env(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`${name} is not set`);
  return v;
}

/** Expiry (ms) from the JWT access token, or one hour from now if it can't be read. */
function expiryOf(accessToken: string): number {
  try {
    const payload = JSON.parse(Buffer.from(accessToken.split(".")[1], "base64url").toString("utf8"));
    if (typeof payload.exp === "number") return payload.exp * 1000;
  } catch {
    // not a JWT; fall through
  }
  return Date.now() + 55 * 60 * 1000;
}

export function authorizeUrl(state: string): string {
  const u = new URL(OAUTH_AUTHORIZE);
  u.searchParams.set("response_type", "code");
  u.searchParams.set("client_id", env("JOBBER_CLIENT_ID"));
  u.searchParams.set("redirect_uri", env("JOBBER_REDIRECT_URI"));
  u.searchParams.set("state", state);
  return u.toString();
}

async function tokenRequest(body: Record<string, string>): Promise<Tokens> {
  const res = await fetch(OAUTH_TOKEN, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: env("JOBBER_CLIENT_ID"),
      client_secret: env("JOBBER_CLIENT_SECRET"),
      ...body,
    }),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Jobber sign-in failed (${res.status})`);
  const j = (await res.json()) as { access_token: string; refresh_token: string };
  const tokens = { accessToken: j.access_token, refreshToken: j.refresh_token, expiresAt: expiryOf(j.access_token) };
  await adminDb().doc(TOKEN_DOC).set({ ...tokens, updatedAt: new Date().toISOString() });
  return tokens;
}

export function exchangeCode(code: string) {
  return tokenRequest({ grant_type: "authorization_code", code, redirect_uri: env("JOBBER_REDIRECT_URI") });
}

export async function jobberConnected(): Promise<boolean> {
  return (await adminDb().doc(TOKEN_DOC).get()).exists;
}

async function currentToken(forceRefresh = false): Promise<string> {
  const snap = await adminDb().doc(TOKEN_DOC).get();
  if (!snap.exists) throw new Error("Jobber isn't connected yet. The site admin needs to connect it.");
  const t = snap.data() as Tokens;
  if (!forceRefresh && t.expiresAt - Date.now() > 60_000) return t.accessToken;
  return (await tokenRequest({ grant_type: "refresh_token", refresh_token: t.refreshToken })).accessToken;
}

export async function jobberQuery<T>(query: string, variables: Record<string, unknown> = {}): Promise<T> {
  const run = async (token: string) =>
    fetch(GRAPHQL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        "X-JOBBER-GRAPHQL-VERSION": process.env.JOBBER_API_VERSION || "2025-04-16",
      },
      body: JSON.stringify({ query, variables }),
      cache: "no-store",
    });

  let res = await run(await currentToken());
  if (res.status === 401) res = await run(await currentToken(true));
  if (!res.ok) throw new Error(`Jobber answered ${res.status}`);
  type Body = {
    data?: T;
    errors?: { message: string }[];
    extensions?: { cost?: { requestedQueryCost?: number; throttleStatus?: { currentlyAvailable?: number; restoreRate?: number } } };
  };
  let body = (await res.json()) as Body;
  // Jobber refuses a query when its points budget is low; wait for it to refill and try once more.
  if (body.errors?.some((e) => /throttled/i.test(e.message))) {
    const cost = body.extensions?.cost;
    const need = (cost?.requestedQueryCost ?? 1000) - (cost?.throttleStatus?.currentlyAvailable ?? 0);
    const waitMs = Math.min(5000, Math.max(500, (need / (cost?.throttleStatus?.restoreRate ?? 500)) * 1000));
    await new Promise((r) => setTimeout(r, waitMs));
    res = await run(await currentToken());
    body = (await res.json()) as Body;
  }
  if (body.errors?.length) {
    const cost = body.extensions?.cost?.requestedQueryCost;
    throw new Error(`Jobber: ${body.errors.map((e) => e.message).join("; ")}${cost ? ` (query cost ${cost})` : ""}`);
  }
  return body.data as T;
}
