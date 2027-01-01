"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { User } from "@/lib/firebase";
import { parseEta } from "@/lib/jobDetails";
import {
  daysSince,
  followUpState,
  OUTCOME_LABEL,
  SECTION_INFO,
  todayInNewYork,
  type FollowUpItem,
  type FollowUpNote,
  type FollowUpOutcome,
  type FollowUpSection,
} from "@/lib/followUps";

async function api<T>(user: User, body: unknown): Promise<T> {
  const token = await user.getIdToken();
  const res = await fetch("/api/team/follow-ups", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? `Request failed (${res.status})`);
  return data as T;
}

const SECTIONS: FollowUpSection[] = ["ready", "needs_quote", "quote", "parts", "other"];
const QUOTE_FOLLOW_UP_DAYS = 3;
const inputClass =
  "min-h-[44px] w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-base text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#002D72]";

const when = (iso: string) =>
  new Date(iso).toLocaleString("en-US", { timeZone: "America/New_York", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
const dayLabel = (ymd: string) => new Date(`${ymd}T12:00:00`).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
const ago = (iso: string | null | undefined) => {
  const d = daysSince(iso);
  return d === 0 ? "today" : d === 1 ? "1 day ago" : `${d} days ago`;
};
const money = (n: number | null | undefined) => (typeof n === "number" ? n.toLocaleString("en-US", { style: "currency", currency: "USD" }) : "");

function sortItems(section: FollowUpSection, items: FollowUpItem[]) {
  const t = (iso: string | null | undefined) => (iso ? Date.parse(iso) : 0);
  if (section === "needs_quote") return [...items].sort((a, b) => t(a.diagnosedAt) - t(b.diagnosedAt));
  if (section === "quote") return [...items].sort((a, b) => t(a.sentAt ?? a.createdAt) - t(b.sentAt ?? b.createdAt));
  if (section === "parts")
    return [...items].sort(
      (a, b) => Number(Boolean(b.etaOverdue)) - Number(Boolean(a.etaOverdue)) || (parseEta(a.partEta ?? "")?.getTime() ?? Infinity) - (parseEta(b.partEta ?? "")?.getTime() ?? Infinity),
    );
  return [...items].sort((a, b) => t(a.createdAt) - t(b.createdAt));
}

/** One filter for every column. Each column filters on its own key date (see keyDate). Maryland dates. */
type DateFilter = "all" | "today" | "1-2" | "3-7" | "8+" | "range";
const DATE_FILTERS: [DateFilter, string][] = [
  ["all", "Any date"],
  ["today", "Today"],
  ["1-2", "1–2 days ago"],
  ["3-7", "3–7 days ago"],
  ["8+", "Over a week"],
  ["range", "Pick dates"],
];
const nyDate = (iso: string) => new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(new Date(iso));

/** The date each column is about: quote sent, diagnosis visit, or job created. */
function keyDate(item: FollowUpItem): string {
  if (item.section === "quote") return item.sentAt ?? item.createdAt;
  if (item.section === "needs_quote") return item.diagnosedAt ?? item.createdAt;
  return item.createdAt;
}

function dateMatches(item: FollowUpItem, filter: DateFilter, from: string, to: string) {
  const at = keyDate(item);
  const d = daysSince(at);
  switch (filter) {
    case "today":
      return nyDate(at) === todayInNewYork();
    case "1-2":
      return d >= 1 && d <= 2;
    case "3-7":
      return d >= 3 && d <= 7;
    case "8+":
      return d >= 8;
    case "range": {
      const day = nyDate(at);
      return (!from || day >= from) && (!to || day <= to);
    }
    default:
      return true;
  }
}

/** Customer, job/quote number, title, city or tech contains the search text. */
function textMatches(item: FollowUpItem, q: string) {
  const needle = q.trim().toLowerCase().replace(/^#/, "");
  if (!needle) return true;
  return [item.client, item.number, item.title, item.city, ...item.techs].some((x) => x.toLowerCase().includes(needle));
}

function noteLine(n: FollowUpNote) {
  return `${OUTCOME_LABEL[n.outcome]}${n.nextDate ? ` (${dayLabel(n.nextDate)})` : ""}${n.note ? `: ${n.note}` : ""} · ${when(n.at)} · ${n.by}`;
}

function LogCall({ item, user, onSaved }: { item: FollowUpItem; user: User; onSaved: (notes: FollowUpNote[]) => void }) {
  const [open, setOpen] = useState(false);
  const [outcome, setOutcome] = useState<FollowUpOutcome | "">("");
  const [note, setNote] = useState("");
  const [nextDate, setNextDate] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  if (!open)
    return (
      <button type="button" onClick={() => setOpen(true)} className="min-h-[40px] rounded-lg border border-gray-300 bg-white px-3 text-sm font-semibold text-gray-900 hover:bg-gray-50">
        Log a call
      </button>
    );

  const save = async () => {
    if (!outcome) return;
    setSaving(true);
    setError("");
    try {
      const r = await api<{ notes: FollowUpNote[] }>(user, { action: "note", kind: item.kind, id: item.id, outcome, note, nextDate: outcome === "call_back" ? nextDate : undefined });
      onSaved(r.notes);
      setOpen(false);
      setOutcome("");
      setNote("");
      setNextDate("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't save.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid gap-2 rounded-lg border border-gray-200 bg-white p-3">
      <p className="text-sm font-semibold text-gray-900">What happened?</p>
      <div className="flex flex-wrap gap-2">
        {(Object.keys(OUTCOME_LABEL) as FollowUpOutcome[]).map((o) => (
          <button
            key={o}
            type="button"
            aria-pressed={outcome === o}
            onClick={() => setOutcome(o)}
            className={`min-h-[40px] rounded-full px-3 text-sm font-semibold ${outcome === o ? "bg-[#002D72] text-white" : "border border-gray-300 bg-white text-gray-900 hover:bg-gray-50"}`}
          >
            {OUTCOME_LABEL[o]}
          </button>
        ))}
      </div>
      {outcome === "call_back" && (
        <label className="grid gap-1 text-sm text-gray-900">
          Call back on
          <input type="date" min={todayInNewYork()} value={nextDate} onChange={(e) => setNextDate(e.target.value)} className={inputClass} />
        </label>
      )}
      <label className="grid gap-1 text-sm text-gray-900">
        Note (optional)
        <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. wants to talk to her husband first" className={inputClass} />
      </label>
      {error && (
        <p className="text-sm text-red-800" role="alert">
          {error}
        </p>
      )}
      <div className="flex gap-2">
        <button
          type="button"
          onClick={save}
          disabled={saving || !outcome || (outcome === "call_back" && !nextDate)}
          className="min-h-[40px] rounded-lg bg-[#002D72] px-4 text-sm font-semibold text-white hover:bg-[#002459] disabled:opacity-60"
        >
          {saving ? "Saving…" : "Save"}
        </button>
        <button type="button" onClick={() => setOpen(false)} className="min-h-[40px] px-3 text-sm text-gray-600 underline">
          Cancel
        </button>
      </div>
    </div>
  );
}

function Card({ item, user, onNotes }: { item: FollowUpItem; user: User; onNotes: (notes: FollowUpNote[]) => void }) {
  const st = followUpState(item);
  const last = item.notes[item.notes.length - 1];
  const quoteStale = item.kind === "quote" && daysSince(item.sentAt ?? item.createdAt) >= QUOTE_FOLLOW_UP_DAYS && st.state === "todo";
  return (
    <li className={`grid gap-2 rounded-xl border px-4 py-3 text-sm ${st.state === "todo" ? "border-gray-200 bg-white" : "border-gray-100 bg-gray-50 opacity-70"}`}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="font-semibold text-gray-900">
            {item.kind === "quote" ? "Quote" : "Job"} #{item.number} {item.client}
            {item.city && <span className="font-normal text-gray-600"> · {item.city}</span>}
          </p>
          <p className="text-gray-700">{item.title}</p>
        </div>
        {item.url && (
          <a href={item.url} target="_blank" rel="noopener noreferrer" className="shrink-0 text-sm font-semibold text-[#002D72] underline">
            Open in Jobber
          </a>
        )}
      </div>

      <div className="flex flex-wrap gap-x-3 gap-y-1 text-gray-700">
        {item.kind === "job" && item.techs.length > 0 && (
          <span>
            {item.section === "ready" ? "Book with " : item.section === "needs_quote" ? "Diagnosed by " : "Tech: "}
            {item.techs.join(", ")}
          </span>
        )}
        {item.section === "needs_quote" ? (
          <span className={daysSince(item.diagnosedAt) >= 2 ? "font-semibold text-[#D32F2F]" : ""}>
            Diagnosed {ago(item.diagnosedAt)}
            {item.jobBucket === "action_required" ? " · visit done, job not closed" : ""}
          </span>
        ) : (
          item.kind === "job" && <span>Created {ago(item.createdAt)}</span>
        )}
        {item.partsStatus && (
          <span className={item.etaOverdue ? "font-semibold text-[#D32F2F]" : ""}>
            {item.partsStatus}
            {item.partEta ? ` · ETA ${item.partEta}${item.etaOverdue ? " (past due)" : ""}` : item.section === "parts" ? " · no ETA" : ""}
            {item.partsSource === "title" ? " (from title)" : ""}
          </span>
        )}
        {item.kind === "quote" && (
          <>
            {item.total != null && <span>{money(item.total)}</span>}
            <span className={quoteStale ? "font-semibold text-[#D32F2F]" : ""}>Sent {ago(item.sentAt ?? item.createdAt)}</span>
            {item.viewedAt !== undefined && <span>{item.viewedAt ? `Customer viewed it ${ago(item.viewedAt)}` : "Not viewed yet"}</span>}
          </>
        )}
      </div>

      {st.state === "snoozed" && <p className="font-semibold text-gray-700">Call back {dayLabel(st.until!)}</p>}
      {last && <p className="text-gray-600">Last: {noteLine(last)}</p>}
      {item.notes.length > 1 && (
        <details className="text-xs text-gray-600">
          <summary className="cursor-pointer select-none">All calls ({item.notes.length})</summary>
          <ol className="mt-1 grid gap-0.5 pl-4">
            {[...item.notes].reverse().map((n, i) => (
              <li key={i}>{noteLine(n)}</li>
            ))}
          </ol>
        </details>
      )}
      <LogCall item={item} user={user} onSaved={onNotes} />
    </li>
  );
}

export default function FollowUps({ user }: { user: User }) {
  const [items, setItems] = useState<FollowUpItem[] | null>(null);
  const [errors, setErrors] = useState<{ jobs?: string; quotes?: string; needsQuote?: string }>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showAll, setShowAll] = useState(false);
  const [loadedAt, setLoadedAt] = useState("");
  const [dateFilter, setDateFilter] = useState<DateFilter>("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [newestFirst, setNewestFirst] = useState(false);
  const [search, setSearch] = useState("");
  const [tech, setTech] = useState("");

  const load = useCallback(() => {
    setLoading(true);
    setError("");
    api<{ items: FollowUpItem[]; errors: { jobs?: string; quotes?: string; needsQuote?: string } }>(user, { action: "list" })
      .then((r) => {
        setItems(r.items);
        setErrors(r.errors ?? {});
        setLoadedAt(new Date().toISOString());
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Couldn't load follow-ups."))
      .finally(() => setLoading(false));
  }, [user]);

  useEffect(() => {
    load();
  }, [load]);

  const bySection = useMemo(() => {
    const out = {} as Record<FollowUpSection, FollowUpItem[]>;
    for (const s of SECTIONS) {
      const list = (items ?? []).filter(
        (i) => i.section === s && dateMatches(i, dateFilter, from, to) && textMatches(i, search) && (!tech || i.techs.includes(tech)),
      );
      const order = (l: FollowUpItem[]) => {
        const sorted = sortItems(s, l);
        // Waiting on parts stays overdue-first: that order matters more than age.
        return newestFirst && s !== "parts" ? sorted.reverse() : sorted;
      };
      const todo = order(list.filter((i) => followUpState(i).state === "todo"));
      const rest = order(list.filter((i) => followUpState(i).state !== "todo"));
      out[s] = showAll ? [...todo, ...rest] : todo;
    }
    return out;
  }, [items, showAll, dateFilter, from, to, newestFirst, search, tech]);

  const techs = useMemo(() => [...new Set((items ?? []).flatMap((i) => i.techs))].sort(), [items]);
  const filtering = dateFilter !== "all" || Boolean(search.trim()) || Boolean(tech);

  const hidden = (items ?? []).filter((i) => followUpState(i).state !== "todo").length;
  const setNotes = (item: FollowUpItem, notes: FollowUpNote[]) =>
    setItems((list) => (list ?? []).map((i) => (i.kind === item.kind && i.id === item.id ? { ...i, notes } : i)));

  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <button type="button" onClick={load} disabled={loading} className="min-h-[44px] rounded-lg bg-[#002D72] px-4 font-semibold text-white hover:bg-[#002459] disabled:opacity-60">
          {loading ? "Loading from Jobber…" : "Refresh from Jobber"}
        </button>
        {loadedAt && <span className="text-gray-600">Loaded {when(loadedAt)}</span>}
        {hidden > 0 && (
          <label className="flex items-center gap-2 text-gray-900">
            <input type="checkbox" checked={showAll} onChange={(e) => setShowAll(e.target.checked)} className="h-4 w-4" />
            Show {hidden} snoozed or done
          </label>
        )}
      </div>

      <div className="grid gap-3 rounded-2xl border border-gray-200 bg-white p-4">
        <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_220px]">
          <label className="grid gap-1 text-sm font-semibold text-gray-900">
            Search
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Customer, job or quote #, appliance, city" className={inputClass} />
          </label>
          <label className="grid gap-1 text-sm font-semibold text-gray-900">
            Tech
            <select value={tech} onChange={(e) => setTech(e.target.value)} className={inputClass}>
              <option value="">All techs</option>
              {techs.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="grid gap-2">
          <p className="text-sm font-semibold text-gray-900">
            Date <span className="font-normal text-gray-600">(quotes: when sent · needs a quote: when diagnosed · jobs: when created)</span>
          </p>
          <div role="group" aria-label="Filter by date" className="flex flex-wrap gap-2">
            {DATE_FILTERS.map(([f, label]) => (
              <button
                key={f}
                type="button"
                aria-pressed={dateFilter === f}
                onClick={() => setDateFilter(f)}
                className={`min-h-[40px] rounded-full px-3 text-sm font-semibold ${
                  dateFilter === f ? "bg-[#002D72] text-white" : "border border-gray-300 bg-white text-gray-900 hover:bg-gray-50"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          {dateFilter === "range" && (
            <div className="grid max-w-md grid-cols-2 gap-2">
              <label className="grid gap-1 text-sm text-gray-900">
                From
                <input type="date" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} className={inputClass} />
              </label>
              <label className="grid gap-1 text-sm text-gray-900">
                To
                <input type="date" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} className={inputClass} />
              </label>
            </div>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-4 text-sm">
          <label className="flex items-center gap-2 text-gray-900">
            <input type="checkbox" checked={newestFirst} onChange={(e) => setNewestFirst(e.target.checked)} className="h-4 w-4" />
            Newest first
          </label>
          {filtering && (
            <button
              type="button"
              onClick={() => {
                setDateFilter("all");
                setFrom("");
                setTo("");
                setSearch("");
                setTech("");
              }}
              className="font-semibold text-[#002D72] underline"
            >
              Clear filters
            </button>
          )}
        </div>
      </div>

      {error && (
        <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800" role="alert">
          {error}
        </p>
      )}
      {errors.jobs && <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">Couldn&apos;t load unscheduled jobs: {errors.jobs}</p>}
      {errors.needsQuote && <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">{errors.needsQuote}</p>}
      {errors.quotes && (
        <p className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          Couldn&apos;t load quotes: {errors.quotes}
          {/access|denied|scope|permission|unauthori[sz]ed/i.test(errors.quotes)
            ? " The Jobber app may not have permission to read quotes. The admin can tick “Read quotes” in the Jobber Developer Center, save, then reconnect on the Caller page."
            : ""}
        </p>
      )}

      {items && (
        // Side-by-side columns on wide screens, each scrolling on its own, so a long list doesn't push the others down.
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-5">
          {SECTIONS.map((s) => (
          <section key={s} aria-labelledby={`fu-${s}`} className="flex flex-col rounded-2xl border border-gray-200 bg-[#F4F7FF] xl:max-h-[calc(100vh-12rem)]">
            <div className="border-b border-gray-200 px-4 py-3">
              <h2 id={`fu-${s}`} className="text-lg font-bold text-gray-900">
                {SECTION_INFO[s].title} <span className="font-normal text-gray-500">({bySection[s].length})</span>
              </h2>
              <p className="text-sm text-gray-600">{SECTION_INFO[s].hint}</p>
            </div>
            {bySection[s].length === 0 ? (
              <p className="px-4 py-3 text-sm text-gray-500">{filtering ? "Nothing matches the filters." : "Nothing to follow up here."}</p>
            ) : (
              <ul tabIndex={0} aria-label={SECTION_INFO[s].title} className="grid gap-3 overflow-y-auto px-3 py-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#002D72]">
                {bySection[s].map((i) => (
                  <Card key={`${i.kind}-${i.id}`} item={i} user={user} onNotes={(n) => setNotes(i, n)} />
                ))}
              </ul>
            )}
          </section>
          ))}
        </div>
      )}
    </div>
  );
}
