"use client";

import { useEffect, useMemo, useState } from "react";
import type { User } from "@/lib/firebase";
import { DETOUR_MILES, reviewDay } from "@/lib/routeReview";
import { fmtMinutes, nowInNewYork, type DayStop, type PickerData } from "@/lib/techPicker";

const todayInNewYork = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(new Date());

function dayLabel(date: string) {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" });
}

type Load = { status: "loading" | "ready" | "error"; stops: DayStop[]; error?: string; at?: number };

export default function RoutesReview({ data, user }: { data: PickerData; user: User }) {
  const [date, setDate] = useState(todayInNewYork);
  const [tick, setTick] = useState(0);
  const [load, setLoad] = useState<Load>({ status: "loading", stops: [] });
  const [now, setNow] = useState(() => nowInNewYork());

  useEffect(() => {
    const id = setInterval(() => setNow(nowInNewYork()), 30_000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoad((prev) => (tick > 0 && prev.status === "ready" ? prev : { status: "loading", stops: [] }));
    user
      .getIdToken()
      .then((token) =>
        fetch("/api/team/schedule", {
          method: "POST",
          headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
          body: JSON.stringify({ date }),
        }),
      )
      .then(async (res) => {
        const body = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(body.error ?? `Schedule request failed (${res.status})`);
        if (!cancelled) setLoad({ status: "ready", stops: body.stops ?? [], at: nowInNewYork() });
      })
      .catch((e) => {
        if (!cancelled) setLoad({ status: "error", stops: [], error: e instanceof Error ? e.message : "Couldn't load the schedule." });
      });
    return () => {
      cancelled = true;
    };
  }, [date, user, tick]);

  const isToday = date === todayInNewYork();
  const notBefore = isToday ? now + 30 : 0;
  const review = useMemo(() => (load.status === "ready" ? reviewDay(data, load.stops, notBefore) : null), [data, load, notBefore]);

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-end gap-3">
        <label className="grid gap-1.5 text-sm font-semibold text-gray-900">
          Day
          <input
            type="date"
            value={date}
            onChange={(e) => e.target.value && setDate(e.target.value)}
            className="min-h-[44px] rounded-lg border border-gray-300 bg-white px-3 text-base text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#002D72]"
          />
        </label>
        <button
          type="button"
          onClick={() => setDate(todayInNewYork())}
          className="min-h-[44px] rounded-lg border border-gray-300 bg-white px-4 text-sm font-semibold text-gray-900 hover:bg-gray-50"
        >
          Today
        </button>
        <button
          type="button"
          onClick={() => setTick((n) => n + 1)}
          className="min-h-[44px] rounded-lg border border-gray-300 bg-white px-4 text-sm font-semibold text-gray-900 hover:bg-gray-50"
        >
          Refresh from Jobber
        </button>
        <p className="text-sm text-gray-600">
          {dayLabel(date)}
          {isToday ? ` · now ${fmtMinutes(now)} in Maryland` : ""}
          {load.at != null ? ` · loaded at ${fmtMinutes(load.at)}` : ""}
        </p>
      </div>

      {load.status === "loading" && <p className="text-gray-600">Loading the day from Jobber…</p>}
      {load.status === "error" && (
        <p className="rounded-lg border border-red-200 bg-red-50 p-4 text-red-800" role="alert">
          Couldn&apos;t load the schedule ({load.error}).
        </p>
      )}

      {review && (
        <>
          <section className="rounded-2xl border-2 border-[#002D72] bg-white px-5 py-4">
            <h2 className="text-xl font-bold text-gray-900">Suggested moves</h2>
            {review.moves.length === 0 ? (
              <p className="mt-1 text-sm text-gray-700">No move would save at least 8 miles{isToday ? " for the rest of today" : ""}. The routes look reasonable.</p>
            ) : (
              <>
                <p className="mt-1 text-sm text-gray-600">
                  Each move keeps the stop within 30 minutes before to 90 minutes after its booked time and checks skills and brand tier. Make the change in
                  Jobber, then click Refresh.
                </p>
                <ul className="mt-3 grid gap-2">
                  {review.moves.map((m) => (
                    <li key={`${m.stop.jobNumber}-${m.stop.label}`} className="rounded-lg border border-gray-200 bg-[#F4F7FF] px-4 py-3 text-sm text-gray-900">
                      <span className="font-semibold">
                        Move {m.stop.jobNumber ? `#${m.stop.jobNumber} ` : ""}
                        {m.stop.label} from {m.from.name} to {m.to.name}
                      </span>
                      : saves ≈ {Math.round(m.saves)} mi. {m.to.name} would arrive around {fmtMinutes(m.arrive)}
                      {m.after ? `, after ${m.after}` : ", as his first stop"}.
                      {m.stop.title ? <span className="text-gray-600"> ({m.stop.title})</span> : null}
                      {m.checkSkills && (
                        <span className="block text-amber-800">The title doesn&apos;t name the appliance or brand. Check {m.to.name} can do it.</span>
                      )}
                      {Math.abs(m.arrive - (m.stop.start ?? m.arrive)) >= 30 && (
                        <span className="block text-amber-800">Arrival changes by 30+ minutes. Call the customer before moving it.</span>
                      )}
                    </li>
                  ))}
                </ul>
              </>
            )}
            {review.unmatched.length > 0 && (
              <p className="mt-2 text-sm text-gray-600">Not reviewed (not in the tech list): {review.unmatched.join(", ")}.</p>
            )}
          </section>

          <div className="grid gap-4 md:grid-cols-2">
            {review.routes
              .filter((r) => r.stops.length > 0)
              .map((r) => (
                <section key={r.tech.id} className="rounded-2xl border border-gray-200 bg-white px-5 py-4">
                  <h3 className="flex items-center gap-2 text-lg font-bold text-gray-900">
                    <span aria-hidden="true" className="inline-block h-3 w-3 rounded-full" style={{ background: r.tech.color }} />
                    {r.tech.name}
                    <span className="text-sm font-normal text-gray-600">
                      · {r.stops.length} stops · ≈ {Math.round(r.miles)} mi{r.tech.home?.label ? ` from and back to ${r.tech.home.label}` : ""}
                    </span>
                  </h3>
                  <ol className="mt-2 grid gap-1.5">
                    {r.stops.map((s, i) => (
                      <li key={i} className={`text-sm ${s.isComplete ? "text-gray-400 line-through" : "text-gray-900"}`}>
                        <span className="font-semibold">{s.label}</span>
                        {s.jobNumber ? ` · #${s.jobNumber}` : ""}
                        {s.title ? ` · ${s.title}` : ""}
                        {!s.isComplete && s.detour >= DETOUR_MILES && (
                          <span className="block text-amber-800">Detour: adds ≈ {Math.round(s.detour)} mi to his route.</span>
                        )}
                        {!s.point && <span className="block text-gray-500">Area not on the list, so not in the miles estimate.</span>}
                      </li>
                    ))}
                  </ol>
                  {r.unplaced > 0 && <p className="mt-1 text-sm text-gray-500">{r.unplaced} stop(s) without a time or known area.</p>}
                </section>
              ))}
          </div>
          <p className="text-sm text-gray-500">
            Miles are straight-line estimates between areas, not drive times. Completed stops are crossed out. Suggestions only: nothing changes in Jobber
            until someone moves the visit there.
          </p>
        </>
      )}
    </div>
  );
}
