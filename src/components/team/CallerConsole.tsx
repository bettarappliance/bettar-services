"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { collection, db, limit, onSnapshot, orderBy, query, type User } from "@/lib/firebase";
import type { CallerCall, CallerHistory, CallerJob, LookupResponse } from "@/lib/callerTypes";
import { applianceCode, etaOverdue, parseEta } from "@/lib/jobDetails";
import { PART_STATUS_LABEL, trackingLink, type PartStatus } from "@/lib/parts";

type LiveCall = { id: string; phone: string | null; line: string | null; status: string; ringingAt: string | null; updatedAt: Date | null };

const ET = "America/New_York";
const fmtPhone = (p: string | null | undefined) => {
  const d = String(p ?? "").replace(/\D/g, "").slice(-10);
  return d.length === 10 ? `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}` : p || "Unknown number";
};
const fmtDate = (s: string | null | undefined) =>
  s ? new Date(s).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: ET }) : "";
const fmtDateTime = (s: string | null | undefined) =>
  s ? new Date(s).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZone: ET }) + " ET" : "";
const fmtTime = (d: Date | null) => (d ? d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZone: ET }) + " ET" : "");
const money = (n: number | null | undefined) => (n == null ? "—" : "$" + Math.round(n).toLocaleString("en-US"));
const status = (s: string) => s.replace(/_/g, " ");

const LINES: Record<string, string> = {
  "+13019492500": "Main Line",
  "+13016033012": "CSR & Dispatch",
  "+12403633832": "Repairs & Parts",
};

const STATUS_STYLE: Record<string, string> = {
  ringing: "bg-[#D32F2F] text-white animate-pulse",
  answered: "bg-green-100 text-green-800",
  completed: "bg-gray-100 text-gray-700",
  ended: "bg-gray-100 text-gray-700",
  missed: "bg-amber-100 text-amber-800",
  voicemail: "bg-amber-100 text-amber-800",
  forwarded: "bg-blue-100 text-blue-800",
};

async function apiPost<T>(user: User, path: string, body?: unknown): Promise<T> {
  const token = await user.getIdToken();
  const res = await fetch(path, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((json as { error?: string }).error || `Request failed (${res.status})`);
  return json as T;
}

export default function CallerConsole({ user, isAdmin }: { user: User; isAdmin: boolean }) {
  const [live, setLive] = useState<LiveCall[]>([]);
  const [liveError, setLiveError] = useState("");
  const [autoOpen, setAutoOpen] = useState(true);
  const [search, setSearch] = useState("");
  const [result, setResult] = useState<LookupResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [jobber, setJobber] = useState<"unknown" | "connected" | "missing">("unknown");
  const seen = useRef<Set<string>>(new Set());
  const firstSnapshot = useRef(true);

  const lookup = useCallback(
    async (body: { phone?: string; name?: string; clientId?: string }) => {
      setLoading(true);
      setResult(null);
      try {
        setResult(await apiPost<LookupResponse>(user, "/api/team/lookup", body));
      } catch (e) {
        setResult({ kind: "error", error: e instanceof Error ? e.message : "Lookup failed." });
      } finally {
        setLoading(false);
      }
    },
    [user],
  );

  // Jobber connection status.
  useEffect(() => {
    user
      .getIdToken()
      .then((t) => fetch("/api/jobber/connect", { headers: { Authorization: `Bearer ${t}` } }))
      .then((r) => r.json())
      .then((j: { connected?: boolean }) => setJobber(j.connected ? "connected" : "missing"))
      .catch(() => setJobber("missing"));
  }, [user]);

  // Live incoming calls from the Quo webhook.
  useEffect(() => {
    const q = query(collection(db, "liveCalls"), orderBy("updatedAt", "desc"), limit(15));
    return onSnapshot(
      q,
      (snap) => {
        const cutoff = Date.now() - 3 * 3600_000;
        const rows: LiveCall[] = snap.docs
          .map((d) => {
            const v = d.data();
            return {
              id: d.id,
              phone: v.phone ?? null,
              line: v.line ?? null,
              status: v.status ?? "",
              ringingAt: v.ringingAt ?? null,
              updatedAt: v.updatedAt?.toDate?.() ?? null,
            };
          })
          .filter((c) => !c.updatedAt || c.updatedAt.getTime() >= cutoff);
        setLive(rows);
        setLiveError("");
        // Open the newest call that starts ringing while the page is open.
        const fresh = rows.find((c) => c.status === "ringing" && !seen.current.has(c.id));
        rows.forEach((c) => seen.current.add(c.id));
        if (!firstSnapshot.current && autoOpen && fresh?.phone) lookup({ phone: fresh.phone });
        firstSnapshot.current = false;
      },
      () => setLiveError("Live calls aren't available for this account."),
    );
  }, [autoOpen, lookup]);

  const connectJobber = async () => {
    try {
      const { url } = await apiPost<{ url: string }>(user, "/api/jobber/connect");
      window.location.href = url;
    } catch (e) {
      alert(e instanceof Error ? e.message : "Couldn't start the Jobber connection.");
    }
  };

  const onSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const v = search.trim();
    if (!v) return;
    const digits = v.replace(/\D/g, "");
    lookup(digits.length >= 10 ? { phone: v } : { name: v });
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[340px_minmax(0,1fr)]">
      <aside className="grid gap-4 self-start">
        {jobber === "missing" && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-gray-800">
            <p className="font-semibold">Jobber isn&apos;t connected yet.</p>
            {isAdmin ? (
              <button
                type="button"
                onClick={connectJobber}
                className="mt-2 min-h-[44px] rounded-lg bg-[#002D72] px-4 font-semibold text-white hover:bg-[#002459]"
              >
                Connect Jobber (read-only)
              </button>
            ) : (
              <p className="mt-1">Ask the site admin to connect it.</p>
            )}
          </div>
        )}

        {jobber === "connected" && isAdmin && (
          <p className="text-sm text-gray-600">
            Jobber is connected.{" "}
            <button type="button" onClick={connectJobber} className="font-semibold text-[#002D72] underline">
              Reconnect
            </button>{" "}
            after changing the Jobber app&apos;s permissions.
          </p>
        )}

        <form onSubmit={onSearch} className="grid gap-2 rounded-2xl border border-gray-200 bg-[#F4F7FF] p-4">
          <label htmlFor="caller-search" className="text-sm font-semibold text-gray-900">
            Look up a customer
          </label>
          <div className="flex gap-2">
            <input
              id="caller-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Phone number or name"
              className="min-h-[44px] w-full rounded-lg border border-gray-300 bg-white px-3 text-base text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#002D72]"
            />
            <button type="submit" className="min-h-[44px] rounded-lg bg-[#D32F2F] px-4 font-semibold text-white hover:bg-[#b71c1c]">
              Find
            </button>
          </div>
        </form>

        <section className="rounded-2xl border border-gray-200 bg-white p-4">
          <div className="mb-2 flex items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-gray-900">Incoming calls</h2>
            <label className="flex items-center gap-2 text-xs text-gray-600">
              <input type="checkbox" className="h-4 w-4 accent-[#002D72]" checked={autoOpen} onChange={(e) => setAutoOpen(e.target.checked)} />
              Open when ringing
            </label>
          </div>
          {liveError ? (
            <p className="text-sm text-red-700">{liveError}</p>
          ) : live.length === 0 ? (
            <p className="text-sm text-gray-600">No calls in the last 3 hours. New calls show up here the moment they ring.</p>
          ) : (
            <ul className="grid gap-2">
              {live.map((c) => (
                <li key={c.id}>
                  <button
                    type="button"
                    onClick={() => c.phone && lookup({ phone: c.phone })}
                    disabled={!c.phone}
                    className="flex min-h-[44px] w-full items-center justify-between gap-2 rounded-lg border border-gray-200 px-3 py-2 text-left hover:border-[#002D72] disabled:opacity-60"
                  >
                    <span>
                      <span className="block font-semibold text-gray-900">{fmtPhone(c.phone)}</span>
                      <span className="block text-xs text-gray-500">
                        {(c.line && LINES[c.line]) || fmtPhone(c.line)} · {fmtTime(c.updatedAt)}
                      </span>
                    </span>
                    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_STYLE[c.status] ?? "bg-gray-100 text-gray-700"}`}>{c.status}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <Link href="/team/tech-picker" className="text-sm font-semibold text-[#002D72] underline underline-offset-4">
          Open the tech picker →
        </Link>
      </aside>

      <section aria-live="polite">
        {loading ? (
          <p className="rounded-2xl border border-gray-200 p-6 text-gray-600">Looking up the caller in Jobber and Quo…</p>
        ) : !result ? (
          <div className="rounded-2xl border border-dashed border-gray-300 p-8 text-gray-600">
            <h2 className="text-2xl font-bold text-gray-900">Who&apos;s calling?</h2>
            <p className="mt-2 max-w-prose">
              When a call rings, the caller&apos;s Jobber history opens here automatically: open jobs, upcoming visits, past repairs, quotes, unpaid invoices and recent calls. You can also search by phone number or name.
            </p>
          </div>
        ) : result.kind === "error" ? (
          <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-red-800" role="alert">{result.error}</p>
        ) : result.kind === "history" ? (
          <History h={result.history} phone={result.phone} />
        ) : (
          <NoMatch result={result} onPick={(id) => lookup({ clientId: id, phone: result.phone ?? undefined })} />
        )}
      </section>
    </div>
  );
}

function Warnings({ list }: { list: string[] }) {
  if (!list.length) return null;
  return (
    <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-2 text-sm text-amber-900">
      {list.map((w) => (
        <p key={w}>{w}</p>
      ))}
    </div>
  );
}

function NoMatch({ result, onPick }: { result: Extract<LookupResponse, { kind: "matches" | "none" }>; onPick: (id: string) => void }) {
  return (
    <div className="grid gap-4">
      <Warnings list={result.warnings} />
      {result.kind === "none" ? (
        <div className="rounded-2xl border-2 border-[#002D72] bg-white p-6">
          <p className="text-sm font-semibold uppercase tracking-wide text-[#D32F2F]">New caller</p>
          <h2 className="mt-1 text-3xl font-bold text-gray-900">{fmtPhone(result.phone)}</h2>
          <p className="mt-2 text-gray-700">No Jobber client has this number. Treat them as a new customer, or search by name in case they&apos;re on file with another number.</p>
        </div>
      ) : (
        <div className="rounded-2xl border border-gray-200 bg-white p-6">
          <h2 className="text-2xl font-bold text-gray-900">{result.matches.length} customers match</h2>
          <ul className="mt-3 grid gap-2">
            {result.matches.map((m) => (
              <li key={m.id}>
                <button type="button" onClick={() => onPick(m.id)} className="min-h-[44px] w-full rounded-lg border border-gray-200 px-4 py-2 text-left hover:border-[#002D72]">
                  <span className="block font-semibold text-gray-900">{m.name}</span>
                  <span className="block text-sm text-gray-600">{[fmtPhone(m.phone), m.address].filter(Boolean).join(" · ")}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      <Calls calls={result.calls} />
    </div>
  );
}

function History({ h, phone }: { h: CallerHistory; phone: string | null }) {
  const c = h.client;
  const owed = h.unpaidInvoices.reduce((s, i) => s + i.balance, 0);
  const lastJob = h.recentJobs[0];
  const facts = [
    ["Customer since", fmtDate(c.customerSince) || "—"],
    ["Jobs", String(h.stats.jobs)],
    [h.stats.jobs > h.stats.jobsShown ? `Returns, not fixed first time (last ${h.stats.jobsShown} jobs)` : "Returns, not fixed first time", String(h.stats.returns)],
    ["Balance owed", money(owed)],
  ];
  return (
    <div className="grid gap-4">
      <Warnings list={h.warnings} />
      <div className="overflow-hidden rounded-2xl border-2 border-[#002D72] bg-white">
        <div className="flex flex-wrap items-start justify-between gap-3 p-5">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-[#002D72]">Returning customer</p>
            <h2 className="text-3xl font-bold text-gray-900">{c.name}</h2>
            <p className="mt-1 text-gray-700">{[phone ? fmtPhone(phone) : c.phones[0] && fmtPhone(c.phones[0]), c.address].filter(Boolean).join(" · ")}</p>
            {c.tags.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {c.tags.map((t) => (
                  <span key={t} className="rounded-full bg-[#F4F7FF] px-2.5 py-0.5 text-xs font-semibold text-[#002D72]">{t}</span>
                ))}
              </div>
            )}
          </div>
          {c.url && (
            <a href={c.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[44px] items-center rounded-lg border border-gray-300 px-4 font-semibold text-gray-900 hover:bg-gray-50">
              Open in Jobber
            </a>
          )}
        </div>
        <dl className="grid grid-cols-2 gap-px bg-gray-200 sm:grid-cols-4">
          {facts.map(([k, v]) => (
            <div key={k} className="bg-white px-4 py-3">
              <dt className="text-xs text-gray-500">{k}</dt>
              <dd className="text-xl font-bold text-gray-900">{v}</dd>
            </div>
          ))}
        </dl>
        {lastJob && (
          <p className="border-t border-gray-200 px-5 py-3 text-sm text-gray-700">
            <span className="font-semibold">Last job:</span> #{lastJob.jobNumber} {lastJob.title} · {fmtDate(lastJob.createdAt)}
            {lastJob.techs.length ? ` · ${lastJob.techs.join(", ")}` : ""}
          </p>
        )}
      </div>

      {h.upcomingVisits.length > 0 && (
        <Panel title="Upcoming visits">
          {h.upcomingVisits.map((v) => (
            <Row key={v.id} left={fmtDateTime(v.startAt)} main={`#${v.jobNumber} ${v.title}`} right={v.techs.join(", ") || "Unassigned"} />
          ))}
        </Panel>
      )}

      {h.openJobs.length > 0 && (
        <Panel title="Open jobs">
          {h.openJobs.map((j) => (
            <JobRow key={j.id} j={j} />
          ))}
        </Panel>
      )}

      {(h.openQuotes.length > 0 || h.unpaidInvoices.length > 0) && (
        <Panel title="Quotes and invoices">
          {h.openQuotes.map((q) => (
            <Row key={q.id} left={`Quote #${q.number ?? ""}`} main={q.title || "(untitled)"} right={`${status(q.status)} · ${money(q.total)}`} url={q.url} />
          ))}
          {h.unpaidInvoices.map((i) => (
            <Row key={i.id} left={`Invoice #${i.number}`} main={i.subject || "(no subject)"} right={`${status(i.status)} · ${money(i.balance)} owed`} url={i.url} warn />
          ))}
        </Panel>
      )}

      <Panel title={h.stats.jobs > h.stats.jobsShown ? `Recent jobs (${h.recentJobs.length} of ${h.stats.jobs})` : "Past jobs"}>
        {h.recentJobs.length ? h.recentJobs.map((j) => <JobRow key={j.id} j={j} />) : <p className="text-sm text-gray-600">No jobs on file.</p>}
      </Panel>

      <Calls calls={h.calls} />
    </div>
  );
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-gray-200 bg-white p-5">
      <h3 className="mb-2 text-lg font-bold text-gray-900">{title}</h3>
      <div className="grid divide-y divide-gray-100">{children}</div>
    </section>
  );
}

function Row({ left, main, right, url, warn }: { left: string; main: string; right?: string; url?: string | null; warn?: boolean }) {
  return (
    <div className="grid gap-1 py-2 sm:grid-cols-[150px_minmax(0,1fr)_auto] sm:items-baseline sm:gap-3">
      <span className="text-xs text-gray-500">{left}</span>
      <span className="text-gray-900">
        {url ? (
          <a href={url} target="_blank" rel="noopener noreferrer" className="hover:underline">{main}</a>
        ) : (
          main
        )}
      </span>
      {right && <span className={`text-sm ${warn ? "font-semibold text-[#D32F2F]" : "text-gray-600"}`}>{right}</span>}
    </div>
  );
}

const CLOSED_STATUSES = new Set(["archived", "completed"]);

function fmtEta(text: string) {
  const d = parseEta(text);
  return d ? d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric" }) : text;
}

function JobRow({ j }: { j: CallerJob }) {
  const d = j.details;
  const model = d.model || d.reportModel;
  const facts = [d.appliance ? applianceCode(d.appliance) : "", d.brand, model].filter(Boolean).join(" · ");
  const open = !CLOSED_STATUSES.has(j.status);
  return (
    <div className="grid gap-1 py-2.5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <span className="font-semibold text-gray-900">
          {j.url ? (
            <a href={j.url} target="_blank" rel="noopener noreferrer" className="hover:underline">#{j.jobNumber} {j.title}</a>
          ) : (
            `#${j.jobNumber} ${j.title}`
          )}
        </span>
        <span className="flex gap-1.5">
          {j.stage === "repair" && (
            <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs font-semibold text-green-800">
              {open ? "Repair stage (quote approved)" : "Repaired"}
            </span>
          )}
          {j.stage === "diagnosis" && (
            <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-semibold text-gray-700">
              {open ? "Diagnosis stage" : "Diagnosis only"}
            </span>
          )}
          {j.isReturn && (
            <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-semibold text-[#D32F2F]">RETURN: not fixed after repair</span>
          )}
          {d.partsStatus && (
            <span
              className={`rounded-full px-2 py-0.5 text-xs font-semibold ${j.partsWaiting ? "bg-blue-100 text-[#002D72]" : "bg-gray-100 text-gray-700"}`}
            >
              {d.partsStatus}
            </span>
          )}
          <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-semibold text-gray-700">{status(j.status)}</span>
        </span>
      </div>
      <p className="text-sm text-gray-600">
        {[fmtDate(j.createdAt), j.techs.join(", "), j.address, j.total ? money(j.total) : ""].filter(Boolean).join(" · ")}
      </p>
      {facts && <p className="text-sm font-medium text-gray-800">{facts}</p>}
      {j.nextVisit && <p className="text-sm text-[#002D72]">Next visit: {fmtDateTime(j.nextVisit.startAt)}</p>}
      {j.checkIn && (
        <div className="rounded-lg bg-[#F4F7FF] px-3 py-2 text-sm text-gray-800">
          <span className="font-semibold">Parts check-in:</span>{" "}
          {j.checkIn.parts.map((p, i) => (
            <span key={i}>
              {i > 0 ? " · " : ""}
              {p.name}: {PART_STATUS_LABEL[p.status as PartStatus] ?? p.status}
              {p.status === "waiting" ? (p.eta ? ` (ETA ${p.eta})` : " (no ETA yet)") : ""}
              {p.status === "waiting" && p.tracking ? (
                <>
                  {" "}
                  <a href={trackingLink(p.tracking).url} target="_blank" rel="noopener noreferrer" className="text-[#002D72] underline">
                    {trackingLink(p.tracking).carrier} tracking
                  </a>
                </>
              ) : null}
            </span>
          ))}
          {j.checkIn.note ? ` · Note: ${j.checkIn.note}` : ""}
          <span className="block text-xs text-gray-500">
            Updated {fmtDateTime(j.checkIn.updatedAt)} by {j.checkIn.updatedBy}
          </span>
        </div>
      )}
      {d.partEta && j.partsWaiting && (
        <p className={`text-sm ${etaOverdue(d) ? "font-semibold text-[#D32F2F]" : "text-gray-700"}`}>
          Part ETA: {fmtEta(d.partEta)}
          {etaOverdue(d) ? ". Past due: check with the supplier before promising a date." : ""}
        </p>
      )}
      {open && d.partsStatus.toLowerCase() === "part ordered" && !d.partEta && (
        <p className="text-sm text-amber-800">Part ordered, but no ETA in the title. Add it like [Part ordered ETA 1/12].</p>
      )}
      {open && j.missing.length > 0 && (
        <p className="text-sm text-amber-800">Missing in Jobber: {j.missing.join(", ")}</p>
      )}
      {j.applianceMismatch && (
        <p className="text-sm font-semibold text-[#D32F2F]">
          Booked as {applianceCode(d.appliance)}, but the tech&apos;s report says {d.reportAppliance}. Check the appliance and the tech.
        </p>
      )}
      {j.notes && <p className="line-clamp-2 text-sm text-gray-500">{j.notes}</p>}
    </div>
  );
}

function Calls({ calls }: { calls: CallerCall[] }) {
  if (!calls.length) return null;
  return (
    <Panel title="Recent calls (Quo)">
      {calls.map((c) => (
        <div key={c.id} className="grid gap-1 py-2.5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <span className="font-semibold text-gray-900">{c.title || (c.direction === "incoming" ? "Incoming call" : "Outgoing call")}</span>
            <span className="text-sm text-gray-600">
              {fmtDateTime(c.at)} · {c.status}
              {c.durationSec ? ` · ${Math.max(1, Math.round(c.durationSec / 60))} min` : ""}
            </span>
          </div>
          {c.summary && <p className="text-sm text-gray-700">{c.summary}</p>}
          {c.nextSteps && <p className="text-sm text-[#002D72]">Next: {c.nextSteps}</p>}
          {c.voicemail && <p className="text-sm italic text-gray-600">Voicemail: {c.voicemail}</p>}
        </div>
      ))}
    </Panel>
  );
}
