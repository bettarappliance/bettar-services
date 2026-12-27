/**
 * Quo (formerly OpenPhone) REST API, read-only use.
 * Needs QUO_API_KEY (Quo > Settings > API). Docs: https://www.quo.com/docs
 */
const QUO_BASE = "https://api.quo.com";
const QUO_VERSION = "2026-03-30";

export type QuoCall = {
  id: string;
  direction: "incoming" | "outgoing";
  status: string;
  createdAt: string;
  answeredAt: string | null;
  completedAt: string | null;
  duration: number | null;
  phoneNumberId: string;
  summary?: { status?: string; title?: string; summary?: string | string[]; nextSteps?: string | string[] } | null;
  voicemail?: { transcript?: string | null } | null;
};

async function quoGet<T>(path: string, params: Record<string, string>): Promise<T> {
  const key = process.env.QUO_API_KEY;
  if (!key) throw new Error("QUO_API_KEY is not set");
  const url = new URL(path, QUO_BASE);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  const res = await fetch(url, {
    headers: { Authorization: key, "Quo-Api-Version": QUO_VERSION },
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Quo answered ${res.status}`);
  return (await res.json()) as T;
}

/** Most recent calls with one customer number, newest first, with Quo's call summary when there is one. */
export async function recentCallsWith(e164: string, limit = 10): Promise<QuoCall[]> {
  const r = await quoGet<{ data: QuoCall[] }>("/calls", {
    participant: e164,
    limit: String(limit),
    include: "summary,voicemail",
  });
  return (r.data ?? []).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
