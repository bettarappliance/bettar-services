"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { User } from "@/lib/firebase";
import type { FollowUpItem } from "@/lib/followUps";
import { parseEta } from "@/lib/jobDetails";
import {
  cleanTracking,
  ETA_FORMAT,
  HANDLER_ONLY,
  handlerLocked,
  lastEvent,
  PART_STATUS_LABEL,
  titleWithParts,
  trackingLink,
  trackingNumbersIn,
  TRACKING_FORMAT,
  type PartLine,
  type PartsCheckIn,
  type PartsJob,
  type PartStatus,
} from "@/lib/parts";

async function api<T>(user: User, body: unknown): Promise<T> {
  const token = await user.getIdToken();
  const res = await fetch("/api/team/parts", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? `Request failed (${res.status})`);
  return data as T;
}

const inputClass =
  "min-h-[44px] w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-base text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#002D72]";
const STATUSES: PartStatus[] = ["waiting", "office", "truck", "installed"];

function when(iso: string) {
  return new Date(iso).toLocaleString("en-US", {
    timeZone: "America/New_York",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

/** "In office since Jan 1, 9:14 AM · Mernielyn" for the part's current status. */
function sinceLine(p: PartLine) {
  const last = lastEvent(p);
  return last
    ? `${PART_STATUS_LABEL[last.status]} since ${when(last.at)} · ${last.by}`
    : "";
}

function PartLog({ part }: { part: PartLine }) {
  const history = part.history ?? [];
  if (!history.length) return null;
  return (
    <details className="text-xs text-gray-600">
      <summary className="cursor-pointer select-none">
        Log ({history.length})
      </summary>
      <ol className="mt-1 grid gap-0.5 pl-4">
        {[...history].reverse().map((e, i) => (
          <li key={i}>
            {when(e.at)}: {PART_STATUS_LABEL[e.status]} · {e.by}
          </li>
        ))}
      </ol>
    </details>
  );
}

function overdue(p: PartLine) {
  if (p.status !== "waiting" || !p.eta) return false;
  const d = parseEta(p.eta);
  if (!d) return false;
  const today = new Date();
  return (
    d.getTime() <
    new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime()
  );
}

export default function PartsCheckIn({ user }: { user: User }) {
  const [term, setTerm] = useState("");
  const [results, setResults] = useState<PartsJob[] | null>(null);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState("");
  const [job, setJob] = useState<PartsJob | null>(null);
  const [parts, setParts] = useState<PartLine[]>([]);
  const [note, setNote] = useState("");
  const [extra, setExtra] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState<PartsCheckIn | null>(null);
  const [copied, setCopied] = useState(false);
  const [board, setBoard] = useState<PartsCheckIn[]>([]);
  const [boardError, setBoardError] = useState("");
  const [canHandle, setCanHandle] = useState(false);
  const [fromJobber, setFromJobber] = useState<FollowUpItem[]>([]);
  const [jobberError, setJobberError] = useState("");

  const loadBoard = useCallback(() => {
    api<{ checkIns: PartsCheckIn[]; canHandle?: boolean }>(user, {
      action: "list",
    })
      .then((r) => {
        setBoard(r.checkIns);
        setCanHandle(Boolean(r.canHandle));
        setBoardError("");
      })
      .catch((e) =>
        setBoardError(
          e instanceof Error ? e.message : "Couldn't load the parts board.",
        ),
      );
  }, [user]);

  // Jobs whose Jobber title shows parts but that nobody has checked in here yet. Slower refresh: it's a bigger Jobber read.
  const loadJobber = useCallback(() => {
    api<{ jobs: FollowUpItem[] }>(user, { action: "jobber" })
      .then((r) => {
        setFromJobber(r.jobs);
        setJobberError("");
      })
      .catch((e) =>
        setJobberError(
          e instanceof Error ? e.message : "Couldn't load jobs from Jobber.",
        ),
      );
  }, [user]);

  useEffect(() => {
    loadBoard();
    const id = setInterval(loadBoard, 2 * 60_000);
    return () => clearInterval(id);
  }, [loadBoard]);

  useEffect(() => {
    loadJobber();
    const id = setInterval(loadJobber, 10 * 60_000);
    return () => clearInterval(id);
  }, [loadJobber]);

  const search = async (e: React.FormEvent) => {
    e.preventDefault();
    await runSearch(term);
  };

  const runSearch = async (term: string) => {
    if (term.trim().length < 2) return;
    setSearching(true);
    setError("");
    setResults(null);
    setJob(null);
    try {
      const r = await api<{ jobs: PartsJob[] }>(user, {
        action: "search",
        term,
      });
      // An exact job number opens that job straight away; other matches (an address or phone containing the digits) are dropped.
      const n = Number(term.replace(/^#/, "").trim());
      const exact =
        Number.isInteger(n) && n > 0
          ? r.jobs.find((j) => j.jobNumber === n)
          : undefined;
      if (exact) {
        setResults([exact]);
        choose(exact);
      } else {
        setResults(r.jobs);
        if (r.jobs.length === 1) choose(r.jobs[0]);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Search failed.");
    } finally {
      setSearching(false);
    }
  };

  const choose = (j: PartsJob) => {
    setJob(j);
    setSaved(null);
    setCopied(false);
    const previous = board.find((b) => b.jobId === j.jobId);
    if (previous) {
      setParts(previous.parts);
      setNote(previous.note);
    } else {
      setParts(
        j.parts.map((name) => ({
          name,
          status: canHandle ? "office" : "waiting",
          eta: "",
        })),
      );
      setNote("");
    }
  };

  const setPart = (i: number, patch: Partial<PartLine>) =>
    setParts((ps) => ps.map((p, k) => (k === i ? { ...p, ...patch } : p)));

  const save = async () => {
    if (!job) return;
    setSaving(true);
    setError("");
    try {
      const r = await api<{ checkIn: PartsCheckIn }>(user, {
        action: "save",
        checkIn: {
          jobId: job.jobId,
          jobNumber: job.jobNumber,
          client: job.client,
          city: job.city,
          title: job.title,
          techs: job.techs,
          parts,
          note,
        },
      });
      setSaved(r.checkIn);
      setCopied(false);
      loadBoard();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't save.");
    } finally {
      setSaving(false);
    }
  };

  const newTitle = saved ? titleWithParts(saved.title, saved.parts) : "";
  const badEta = parts.some(
    (p) => p.status === "waiting" && p.eta && !ETA_FORMAT.test(p.eta),
  );
  const badTracking = parts.some(
    (p) =>
      p.status === "waiting" && p.tracking && !TRACKING_FORMAT.test(p.tracking),
  );

  const columns = useMemo(() => {
    const open = board.filter((b) =>
      b.parts.some((p) => p.status !== "installed"),
    );
    const onBoard = new Set(board.map((b) => b.jobId));
    const extra = fromJobber.filter((j) => !onBoard.has(j.id));
    return {
      office: open.filter((b) => b.parts.some((p) => p.status === "office")),
      truck: open.filter((b) => b.parts.some((p) => p.status === "truck")),
      waiting: open
        .filter((b) => b.parts.some((p) => p.status === "waiting"))
        .sort(
          (a, b) =>
            Number(b.parts.some(overdue)) - Number(a.parts.some(overdue)),
        ),
      jobber: {
        office: extra.filter((j) => j.partsStatus === "Part in office"),
        truck: extra.filter((j) => j.partsStatus === "Part in truck"),
        waiting: extra
          .filter((j) => j.section === "parts")
          .sort(
            (a, b) =>
              Number(Boolean(b.etaOverdue)) - Number(Boolean(a.etaOverdue)),
          ),
      },
    };
  }, [board, fromJobber]);

  return (
    <div className="grid gap-8 xl:grid-cols-[400px_minmax(0,1fr)]">
      <section className="grid gap-4 self-start rounded-2xl border border-gray-200 bg-[#F4F7FF] p-5">
        <h2 className="text-xl font-bold text-gray-900">Check in parts</h2>
        <form onSubmit={search} className="grid gap-2">
          <label
            htmlFor="parts-search"
            className="text-sm font-semibold text-gray-900"
          >
            Job number or customer name
          </label>
          <div className="flex gap-2">
            <input
              id="parts-search"
              value={term}
              onChange={(e) => setTerm(e.target.value)}
              placeholder="4430 or Zambotty"
              className={inputClass}
            />
            <button
              type="submit"
              disabled={searching}
              className="min-h-[44px] rounded-lg bg-[#D32F2F] px-4 font-semibold text-white hover:bg-[#b71c1c] disabled:opacity-60"
            >
              {searching ? "…" : "Find"}
            </button>
          </div>
        </form>
        {error && (
          <p
            className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800"
            role="alert"
          >
            {error}
          </p>
        )}
        {results && results.length === 0 && (
          <p className="text-sm text-gray-600">
            No job found. Check the number in Jobber.
          </p>
        )}
        {results && results.length > 1 && !job && (
          <ul className="grid gap-2">
            {results.map((j) => (
              <li key={j.jobId}>
                <button
                  type="button"
                  onClick={() => choose(j)}
                  className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-left text-sm hover:border-[#002D72]"
                >
                  <span className="font-semibold">#{j.jobNumber}</span>{" "}
                  {j.client} · {j.title}
                </button>
              </li>
            ))}
          </ul>
        )}

        {job && (
          <div className="grid gap-3 rounded-xl border border-gray-200 bg-white p-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-semibold text-gray-900">
                  #{job.jobNumber} {job.client}
                </p>
                <p className="text-sm text-gray-600">
                  {[job.title, job.city, job.techs.join(", ")]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setJob(null);
                  setSaved(null);
                  setResults(null);
                }}
                className="text-sm font-semibold text-[#002D72] underline"
              >
                Change
              </button>
            </div>

            {!canHandle && (
              <p className="text-sm text-gray-600">
                You can add parts, ETAs and tracking. Only parts handlers
                (Mernielyn, Jessica) can mark a part in office, in truck or
                installed.
              </p>
            )}
            {parts.length === 0 && (
              <p className="text-sm text-amber-800">
                No parts on this job in Jobber yet. Add them below.
              </p>
            )}
            {parts.map((p, i) => (
              <fieldset
                key={i}
                className="grid gap-2 rounded-lg border border-gray-200 p-3"
              >
                <legend className="px-1 text-sm font-semibold text-gray-900">
                  {p.name}
                </legend>
                <div className="flex flex-wrap gap-2">
                  {STATUSES.map((s) => (
                    <button
                      key={s}
                      type="button"
                      aria-pressed={p.status === s}
                      disabled={
                        !canHandle &&
                        p.status !== s &&
                        (HANDLER_ONLY.includes(s) || handlerLocked(p))
                      }
                      title={
                        !canHandle && HANDLER_ONLY.includes(s)
                          ? "Only parts handlers can set this"
                          : undefined
                      }
                      onClick={() => setPart(i, { status: s })}
                      className={`min-h-[40px] rounded-full px-3 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-40 ${
                        p.status === s
                          ? "bg-[#002D72] text-white"
                          : "border border-gray-300 bg-white text-gray-900 hover:bg-gray-50"
                      }`}
                    >
                      {PART_STATUS_LABEL[s]}
                    </button>
                  ))}
                </div>
                {p.status === "waiting" && (
                  <div className="grid gap-2 sm:grid-cols-2">
                    <label className="grid gap-1 text-sm text-gray-900">
                      ETA (month/day)
                      <input
                        value={p.eta}
                        onChange={(e) =>
                          setPart(i, { eta: e.target.value.trim() })
                        }
                        placeholder="1/4 or leave blank"
                        className={inputClass}
                      />
                    </label>
                    <label className="grid gap-1 text-sm text-gray-900">
                      Tracking #
                      <input
                        value={p.tracking ?? ""}
                        onChange={(e) =>
                          setPart(i, {
                            tracking:
                              trackingNumbersIn(e.target.value)[0] ??
                              cleanTracking(e.target.value),
                          })
                        }
                        placeholder="Paste number or FedEx link"
                        className={inputClass}
                      />
                    </label>
                  </div>
                )}
                {lastEvent(p) && (
                  <p className="text-xs text-gray-600">{sinceLine(p)}</p>
                )}
                <PartLog part={p} />
                {(canHandle || !handlerLocked(p)) && (
                  <button
                    type="button"
                    onClick={() =>
                      setParts((ps) => ps.filter((_, k) => k !== i))
                    }
                    className="justify-self-start text-sm text-gray-600 underline"
                  >
                    Remove this part
                  </button>
                )}
              </fieldset>
            ))}
            <div className="flex gap-2">
              <input
                value={extra}
                onChange={(e) => setExtra(e.target.value)}
                placeholder="Add a part (name and part #)"
                className={inputClass}
              />
              <button
                type="button"
                onClick={() => {
                  if (!extra.trim()) return;
                  setParts((ps) => [
                    ...ps,
                    {
                      name: extra.trim(),
                      status: canHandle ? "office" : "waiting",
                      eta: "",
                    },
                  ]);
                  setExtra("");
                }}
                className="min-h-[44px] shrink-0 rounded-lg border border-gray-300 bg-white px-3 text-sm font-semibold text-gray-900 hover:bg-gray-50"
              >
                Add
              </button>
            </div>
            <label className="grid gap-1 text-sm font-semibold text-gray-900">
              Note (optional)
              <input
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="e.g. box damaged, wrong part, labeled shelf B"
                className={inputClass}
              />
            </label>
            {badEta && (
              <p className="text-sm text-amber-800">
                ETA should look like 1/4 or 1/4/2027.
              </p>
            )}
            {badTracking && (
              <p className="text-sm text-amber-800">
                That tracking number doesn&apos;t look right (letters and digits
                only).
              </p>
            )}
            <button
              type="button"
              onClick={save}
              disabled={saving || !parts.length || badEta || badTracking}
              className="min-h-[44px] rounded-lg bg-[#002D72] font-semibold text-white hover:bg-[#002459] disabled:opacity-60"
            >
              {saving ? "Saving…" : "Save check-in"}
            </button>

            {saved && (
              <div className="grid gap-2 rounded-lg border-2 border-green-600 bg-green-50 p-3">
                <p className="text-sm font-semibold text-green-800">
                  Saved. Now paste this as the visit title in Jobber:
                </p>
                <p className="rounded border border-gray-200 bg-white p-2 font-mono text-sm text-gray-900">
                  {newTitle}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    void navigator.clipboard
                      .writeText(newTitle)
                      .then(() => setCopied(true));
                  }}
                  className="min-h-[40px] justify-self-start rounded-lg bg-green-700 px-4 text-sm font-semibold text-white hover:bg-green-800"
                >
                  {copied ? "Copied" : "Copy title"}
                </button>
                {job.url && (
                  <a
                    href={job.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm font-semibold text-[#002D72] underline"
                  >
                    Open the job in Jobber
                  </a>
                )}
              </div>
            )}
          </div>
        )}
      </section>

      <section aria-live="polite" className="grid content-start gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-bold text-gray-900">Parts board</h2>
          <button
            type="button"
            onClick={() => {
              loadBoard();
              loadJobber();
            }}
            className="text-sm font-semibold text-[#002D72] underline"
          >
            Refresh
          </button>
        </div>
        {boardError && <p className="text-sm text-red-800">{boardError}</p>}
        {jobberError && (
          <p className="text-sm text-amber-800">
            Couldn&apos;t load parts from Jobber titles: {jobberError}
          </p>
        )}
        {/* Side-by-side columns on wide screens, each scrolling on its own. */}
        <div className="grid gap-4 md:grid-cols-3">
          {(
            [
              [
                "office",
                "Arrived, in office",
                "Call the customer and book the repair with the tech who diagnosed it.",
              ],
              ["truck", "In a tech's truck", "Keep these jobs with that tech."],
              [
                "waiting",
                "Still waiting",
                "Overdue ETAs first: check with the supplier.",
              ],
            ] as const
          ).map(([key, title, hint]) => (
            <div
              key={key}
              className="flex flex-col rounded-2xl border border-gray-200 bg-white md:max-h-[calc(100vh-12rem)]"
            >
              <div className="border-b border-gray-200 px-4 py-3">
                <h3
                  id={`parts-col-${key}`}
                  className="text-base font-bold text-gray-900"
                >
                  {title}{" "}
                  <span className="font-normal text-gray-500">
                    ({columns[key].length + columns.jobber[key].length})
                  </span>
                </h3>
                <p className="text-sm text-gray-600">{hint}</p>
              </div>
              <div
                tabIndex={0}
                aria-labelledby={`parts-col-${key}`}
                className="overflow-y-auto px-3 py-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#002D72]"
              >
                {columns[key].length === 0 &&
                columns.jobber[key].length === 0 ? (
                  <p className="text-sm text-gray-500">Nothing here.</p>
                ) : columns[key].length === 0 ? (
                  <></>
                ) : (
                  <ul className="grid gap-2">
                    {columns[key].map((b) => (
                      <li
                        key={b.jobId}
                        className="rounded-lg border border-gray-100 bg-[#F4F7FF] px-3 py-2 text-sm"
                      >
                        <button
                          type="button"
                          onClick={() =>
                            choose({
                              jobId: b.jobId,
                              jobNumber: b.jobNumber,
                              client: b.client,
                              city: b.city,
                              title: b.title,
                              techs: b.techs,
                              parts: [],
                              url: null,
                            })
                          }
                          className="text-left"
                        >
                          <span className="font-semibold text-gray-900">
                            #{b.jobNumber} {b.client}
                          </span>
                          <span className="text-gray-600">
                            {" "}
                            ·{" "}
                            {[b.city, b.techs.join(", ")]
                              .filter(Boolean)
                              .join(" · ")}
                          </span>
                        </button>
                        <ul className="mt-1">
                          {b.parts
                            .filter((p) => p.status === key)
                            .map((p, i) => (
                              <li
                                key={i}
                                className={
                                  overdue(p)
                                    ? "font-semibold text-[#D32F2F]"
                                    : "text-gray-800"
                                }
                              >
                                {p.name}
                                {p.status === "waiting"
                                  ? p.eta
                                    ? ` · ETA ${p.eta}${overdue(p) ? " (past due)" : ""}`
                                    : " · no ETA yet"
                                  : ""}
                                {p.status === "waiting" && p.tracking ? (
                                  <>
                                    {" · "}
                                    <a
                                      href={trackingLink(p.tracking).url}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="font-normal text-[#002D72] underline"
                                    >
                                      {trackingLink(p.tracking).carrier}{" "}
                                      {p.tracking}
                                    </a>
                                  </>
                                ) : null}
                                {p.status !== "waiting" && lastEvent(p) ? (
                                  <span className="block text-xs font-normal text-gray-600">
                                    {sinceLine(p)}
                                  </span>
                                ) : null}
                              </li>
                            ))}
                        </ul>
                        {b.note && (
                          <p className="text-gray-600">Note: {b.note}</p>
                        )}
                        <p className="text-xs text-gray-500">
                          Updated {when(b.updatedAt)} by {b.updatedBy}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
                {columns.jobber[key].length > 0 && (
                  <div className="mt-3">
                    <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                      From Jobber titles, not checked in here yet
                    </p>
                    <ul className="mt-1 grid gap-2">
                      {columns.jobber[key].map((j) => (
                        <li
                          key={j.id}
                          className="flex flex-wrap items-start justify-between gap-2 rounded-lg border border-dashed border-gray-300 px-3 py-2 text-sm"
                        >
                          <div>
                            <span className="font-semibold text-gray-900">
                              #{j.number} {j.client}
                            </span>
                            <span className="text-gray-600">
                              {" "}
                              ·{" "}
                              {[j.city, j.techs.join(", ")]
                                .filter(Boolean)
                                .join(" · ")}
                            </span>
                            <p className="text-gray-700">{j.title}</p>
                            {key === "waiting" && (
                              <p
                                className={
                                  j.etaOverdue
                                    ? "font-semibold text-[#D32F2F]"
                                    : "text-gray-800"
                                }
                              >
                                {j.partEta
                                  ? `ETA ${j.partEta}${j.etaOverdue ? " (past due)" : ""}`
                                  : "No ETA in the title"}
                              </p>
                            )}
                          </div>
                          <div className="flex shrink-0 gap-3">
                            <button
                              type="button"
                              onClick={() => void runSearch(j.number)}
                              className="text-sm font-semibold text-[#002D72] underline"
                            >
                              Check in
                            </button>
                            {j.url && (
                              <a
                                href={j.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-sm text-gray-600 underline"
                              >
                                Jobber
                              </a>
                            )}
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
