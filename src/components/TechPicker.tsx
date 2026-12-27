"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { User } from "@/lib/firebase";
import {
  bookingAdvice,
  exactTimeReply,
  fmtMinutes,
  twoHourWindow,
  rankTechs,
  summarizeDay,
  type CustomerWindow,
  type DayStop,
  type PickerData,
  type PickerInput,
} from "@/lib/techPicker";

const selectClass =
  "w-full min-h-[44px] rounded-lg border border-gray-300 bg-white px-3 py-2 text-base text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#002D72]";

/** Today's date in New York as YYYY-MM-DD. */
function todayInNewYork() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(new Date());
}

/** "Sun, Dec 27" for a YYYY-MM-DD date. */
function dayLabel(date: string) {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
}

function isWeekend(date: string) {
  const [y, m, d] = date.split("-").map(Number);
  const day = new Date(y, m - 1, d).getDay();
  return day === 0 || day === 6;
}

/** The next `count` weekdays after a YYYY-MM-DD date. */
function nextWorkdays(date: string, count: number): string[] {
  const [y, m, d] = date.split("-").map(Number);
  const cur = new Date(Date.UTC(y, m - 1, d));
  const out: string[] = [];
  while (out.length < count) {
    cur.setUTCDate(cur.getUTCDate() + 1);
    const wd = cur.getUTCDay();
    if (wd !== 0 && wd !== 6) out.push(cur.toISOString().slice(0, 10));
  }
  return out;
}

type OpenDay = { date: string; tech: string; arrive: number; after: string | null; extraMiles: number; located: boolean };
type NextDays = { status: "idle" | "loading" | "ready" | "error"; key: string; days: OpenDay[]; error?: string };

type Schedule = { status: "idle" | "loading" | "ready" | "error"; stops: DayStop[]; error?: string };

export default function TechPicker({ data, user }: { data: PickerData; user: User }) {
  const firstAppliance = data.appliances[0]?.options[0]?.value ?? "";
  const firstBrand = useMemo(() => {
    const tiers = Object.entries(data.tiers);
    const common = tiers.find(([, t]) => t.brands.includes("Whirlpool"));
    if (common) return `${common[0]}|Whirlpool`;
    const [tierId, tier] = tiers[0] ?? [];
    return tierId && tier ? `${tierId}|${tier.brands[0]}` : "unknown|Other / not sure";
  }, [data.tiers]);
  const exclusiveTypes = Object.keys(data.exclusiveNotes ?? {});

  const [appliance, setAppliance] = useState(firstAppliance);
  const [brandValue, setBrandValue] = useState(firstBrand);
  const [area, setArea] = useState(data.areas[0]?.name ?? "");
  const [slot, setSlot] = useState<PickerInput["slot"]>("first");
  const [parts, setParts] = useState(false);
  const [helper, setHelper] = useState(false);
  const [exclusive, setExclusive] = useState<string | null>(null);
  const [overrides, setOverrides] = useState<Record<string, boolean>>({});
  const [date, setDate] = useState(todayInNewYork);
  const [schedule, setSchedule] = useState<Schedule>({ status: "idle", stops: [] });

  useEffect(() => {
    let cancelled = false;
    setSchedule({ status: "loading", stops: [] });
    setOverrides({});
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
        if (!cancelled) setSchedule({ status: "ready", stops: body.stops ?? [] });
      })
      .catch((e) => {
        if (!cancelled) setSchedule({ status: "error", stops: [], error: e instanceof Error ? e.message : "Couldn't load the schedule." });
      });
    return () => {
      cancelled = true;
    };
  }, [date, user]);

  const daySummary = useMemo(
    () => (schedule.status === "ready" ? summarizeDay(data, schedule.stops, area) : null),
    [data, schedule, area],
  );
  const nearby = useMemo(
    () =>
      data.techs
        .filter((t) => overrides[t.id] ?? daySummary?.nearby.includes(t.id) ?? false)
        .map((t) => t.id),
    [data.techs, overrides, daySummary],
  );
  const [customerWindow, setCustomerWindow] = useState<CustomerWindow>("am");

  const [tier, brand] = brandValue.split("|");
  const isHandyman = data.techs.some((t) => t.handyman && t.skills.includes(appliance.split("|")[0]));
  const result = useMemo(
    () =>
      rankTechs(data, {
        appliance,
        tier,
        brand,
        area,
        slot,
        parts,
        helper,
        exclusive,
        nearby,
        day: daySummary?.day,
        window: customerWindow,
      }),
    [data, appliance, tier, brand, area, slot, parts, helper, exclusive, nearby, daySummary, customerWindow]
  );
  const booking = bookingAdvice(customerWindow);
  const routeTechs = data.techs.filter((t) => Boolean(t.handyman) === isHandyman);
  const toggleNearby = (id: string, on: boolean) => setOverrides((prev) => ({ ...prev, [id]: on }));
  const good = result.ranked.filter((r) => r.ok);

  // When nobody has room on the chosen day, look ahead for open slots.
  const [nextDays, setNextDays] = useState<NextDays>({ status: "idle", key: "", days: [] });
  const jobPlaced = data.areas.some((a) => a.name === area && a.lat != null);
  const weekend = isWeekend(date);
  const dayIsFull = schedule.status === "ready" && jobPlaced && good.length > 0 && (weekend || !good.some((r) => r.plan));
  const searchKey = [date, area, appliance, brandValue, customerWindow, parts, exclusive ?? ""].join("|");

  const findNextDays = useCallback(async () => {
    const key = searchKey;
    setNextDays({ status: "loading", key, days: [] });
    try {
      const token = await user.getIdToken();
      const res = await fetch("/api/team/schedule", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ dates: nextWorkdays(date, 5) }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error ?? `Schedule request failed (${res.status})`);
      const days: OpenDay[] = [];
      for (const d of body.days as { date: string; stops: DayStop[] }[]) {
        const sum = summarizeDay(data, d.stops, area);
        const r = rankTechs(data, {
          appliance,
          tier,
          brand,
          area,
          slot,
          parts,
          helper,
          exclusive,
          nearby: sum.nearby,
          day: sum.day,
          window: customerWindow,
        });
        const best = r.ranked.find((x) => x.ok && x.plan);
        if (best?.plan)
          days.push({ date: d.date, tech: best.tech.name, arrive: best.plan.arrive, after: best.plan.after, extraMiles: best.plan.extraMiles, located: best.plan.located });
      }
      setNextDays({ status: "ready", key, days });
    } catch (e) {
      setNextDays({ status: "error", key, days: [], error: e instanceof Error ? e.message : "Couldn't check other days." });
    }
  }, [searchKey, user, date, data, area, appliance, tier, brand, slot, parts, helper, exclusive, customerWindow]);

  useEffect(() => {
    if (dayIsFull && nextDays.key !== searchKey && nextDays.status !== "loading") void findNextDays();
  }, [dayIsFull, searchKey, nextDays.key, nextDays.status, findNextDays]);

  const windowName = customerWindow === "am" ? "morning" : customerWindow === "pm" ? "afternoon" : "day";
  const showNext = nextDays.key === searchKey && nextDays.status !== "idle";
  const applianceLabel =
    data.appliances.flatMap((g) => g.options).find((o) => o.value === appliance)?.label.split(" · ").pop() ?? "";

  const reset = () => {
    setAppliance(firstAppliance);
    setBrandValue(firstBrand);
    setArea(data.areas[0]?.name ?? "");
    setSlot("first");
    setParts(false);
    setHelper(false);
    setExclusive(null);
    setOverrides({});
    setCustomerWindow("am");
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[360px_minmax(0,1fr)]">
      <form
        className="grid gap-4 self-start rounded-2xl border border-gray-200 bg-[#F4F7FF] p-5"
        onSubmit={(e) => e.preventDefault()}
      >
        <label className="grid gap-1.5 text-sm font-semibold text-gray-900">
          Appliance
          <select className={selectClass} value={appliance} onChange={(e) => setAppliance(e.target.value)}>
            {data.appliances.map((g) => (
              <optgroup key={g.group} label={g.group}>
                {g.options.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>

        <label className="grid gap-1.5 text-sm font-semibold text-gray-900">
          Brand
          <select
            className={selectClass}
            value={brandValue}
            onChange={(e) => setBrandValue(e.target.value)}
            disabled={isHandyman}
          >
            {Object.entries(data.tiers).map(([id, t]) => (
              <optgroup key={id} label={t.label}>
                {t.brands.map((b) => (
                  <option key={b} value={`${id}|${b}`}>
                    {b}
                  </option>
                ))}
              </optgroup>
            ))}
            <optgroup label="Not listed">
              <option value="unknown|Other / not sure">Other / not sure</option>
            </optgroup>
          </select>
        </label>
        <p className="-mt-2 text-sm text-gray-600">
          {isHandyman
            ? "Brand doesn't matter for handyman jobs."
            : data.tiers[tier]
              ? `${data.tiers[tier].label}: ${data.tiers[tier].rule}.`
              : "Brand not in the tier list: confirm the model before assigning."}
        </p>

        <label className="grid gap-1.5 text-sm font-semibold text-gray-900">
          Service area
          <select
            className={selectClass}
            value={area}
            onChange={(e) => {
              setArea(e.target.value);
              setOverrides({});
            }}
          >
            {data.areas.map((a) => (
              <option key={a.name}>{a.name}</option>
            ))}
          </select>
        </label>

        {schedule.status === "error" && (
          <label className="grid gap-1.5 text-sm font-semibold text-gray-900">
            Where in the tech&apos;s day (schedule not loaded)
            <select className={selectClass} value={slot} onChange={(e) => setSlot(e.target.value as PickerInput["slot"])}>
              <option value="first">First stop (8–11 AM, leaving home)</option>
              <option value="mid">Middle of the day</option>
              <option value="last">Last stop (up to 3:00 PM, heading home)</option>
            </select>
          </label>
        )}

        <div className="grid gap-1.5">
          <label htmlFor="visit-date" className="text-sm font-semibold text-gray-900">
            Visit date
          </label>
          <div className="flex gap-2">
            <input
              id="visit-date"
              type="date"
              className={selectClass}
              value={date}
              onChange={(e) => e.target.value && setDate(e.target.value)}
            />
            <button
              type="button"
              onClick={() => setDate(todayInNewYork())}
              className="min-h-[44px] shrink-0 rounded-lg border border-gray-300 bg-white px-4 text-sm font-semibold text-gray-900 hover:bg-gray-50"
            >
              Today
            </button>
          </div>
          <p className="text-sm text-gray-600">
            {dayLabel(date)}
            {date === todayInNewYork() ? " · today in Maryland (Eastern time)" : ""}
            {isWeekend(date) ? " · weekend" : ""}
          </p>
        </div>

        <fieldset className="grid gap-1">
          <legend className="text-sm font-semibold text-gray-900">Already has a stop near here that day</legend>
          <p className="text-sm text-gray-600">
            {schedule.status === "loading"
              ? "Loading that day's Jobber schedule…"
              : schedule.status === "error"
                ? `Couldn't load the schedule (${schedule.error}). Tick these by hand from Jobber.`
                : `Ticked from Jobber (${schedule.stops.length} stops that day). Untick or tick to correct it.`}
          </p>
          {routeTechs.map((t) => (
            <label key={t.id} className="flex min-h-[44px] items-center gap-3 text-sm text-gray-900">
              <input
                type="checkbox"
                className="h-5 w-5 accent-[#002D72]"
                checked={nearby.includes(t.id)}
                onChange={(e) => toggleNearby(t.id, e.target.checked)}
              />
              {t.name}
            </label>
          ))}
        </fieldset>

        <label className="grid gap-1.5 text-sm font-semibold text-gray-900">
          Customer&apos;s window
          <select
            className={selectClass}
            value={customerWindow}
            onChange={(e) => setCustomerWindow(e.target.value as CustomerWindow)}
          >
            <option value="am">Morning</option>
            <option value="pm">Afternoon</option>
            <option value="any">Any time that day</option>
            <option value="fixed">Hard time limit (must be a set time)</option>
          </select>
        </label>

        <label className="flex min-h-[44px] items-center gap-3 text-sm text-gray-900">
          <input type="checkbox" className="h-5 w-5 accent-[#002D72]" checked={parts} onChange={(e) => setParts(e.target.checked)} />
          Needs a part from the office
        </label>
        <label className="flex min-h-[44px] items-center gap-3 text-sm text-gray-900">
          <input type="checkbox" className="h-5 w-5 accent-[#002D72]" checked={helper} onChange={(e) => setHelper(e.target.checked)} />
          Complicated or heavy job (needs 2 people)
        </label>
        {exclusiveTypes.map((x) => (
          <label key={x} className="flex min-h-[44px] items-center gap-3 text-sm text-gray-900">
            <input
              type="checkbox"
              className="h-5 w-5 accent-[#002D72]"
              checked={exclusive === x}
              onChange={(e) => setExclusive(e.target.checked ? x : null)}
            />
            {x === "gov" ? "Fire station or government building" : x}
          </label>
        ))}
        <button
          type="button"
          onClick={reset}
          className="min-h-[44px] rounded-lg border border-gray-300 bg-white font-semibold text-gray-900 hover:bg-gray-50"
        >
          Start over
        </button>
      </form>

      <section aria-live="polite">
        <h2 className="text-2xl font-bold text-gray-900 sm:text-3xl">
          {good.length ? `Best fit: ${good[0].tech.name}` : "No tech matches every rule"}
        </h2>
        <p className="mb-4 mt-1 text-gray-600">
          {isHandyman ? "Handyman job" : `${brand} ${applianceLabel.toLowerCase()} in ${area}`}
        </p>

        {(dayIsFull || showNext) && (
          <div className={`mb-4 rounded-2xl border-2 bg-white px-5 py-4 ${dayIsFull ? "border-[#D32F2F]" : "border-gray-200"}`}>
            <h3 className="text-base font-bold text-gray-900">
              {!dayIsFull
                ? "Other open days"
                : weekend
                  ? `${dayLabel(date)} is a weekend`
                  : `Nobody has room in the ${windowName} on ${dayLabel(date)}`}
            </h3>
            {nextDays.status === "loading" && <p className="mt-1 text-sm text-gray-600">Checking the next 5 working days…</p>}
            {nextDays.status === "error" && <p className="mt-1 text-sm text-[#D32F2F]">Couldn&apos;t check other days ({nextDays.error}).</p>}
            {nextDays.status === "ready" && nextDays.days.length === 0 && (
              <p className="mt-1 text-sm text-gray-800">
                No room in the {windowName} on any of the next 5 working days. Try the other window, or check with the office manager.
              </p>
            )}
            {nextDays.status === "ready" && nextDays.days.length > 0 && (
              <>
                <p className="mt-1 text-sm text-gray-600">Offer one of these. Click a day to switch the picker to it.</p>
                <ul className="mt-2 grid gap-2">
                  {nextDays.days.map((d) => (
                    <li key={d.date}>
                      <button
                        type="button"
                        onClick={() => setDate(d.date)}
                        className="min-h-[44px] w-full rounded-lg border border-gray-200 bg-[#F4F7FF] px-4 py-2 text-left text-sm text-gray-900 hover:border-[#002D72]"
                      >
                        <span className="font-semibold">{dayLabel(d.date)}</span>: {d.tech}, around {fmtMinutes(d.arrive)}
                        {d.after ? `, after ${d.after}` : ", first stop"}
                        {d.located ? ` (adds ≈ ${Math.round(d.extraMiles)} mi)` : ""}
                      </button>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        )}
        {!dayIsFull && !showNext && schedule.status === "ready" && jobPlaced && good.length > 0 && (
          <button
            type="button"
            onClick={() => void findNextDays()}
            className="mb-4 min-h-[44px] rounded-lg border border-gray-300 bg-white px-4 text-sm font-semibold text-gray-900 hover:bg-gray-50"
          >
            Customer can&apos;t do this day? Check the next 5 working days
          </button>
        )}

        {result.alerts.length > 0 && (
          <div className="mb-4 grid gap-2">
            {result.alerts.map((a) => (
              <div
                key={a.text}
                className={`rounded-r-lg border-l-4 bg-[#F4F7FF] px-4 py-2.5 text-sm text-gray-800 ${a.warn ? "border-[#D32F2F]" : "border-[#002D72]"}`}
              >
                {a.text}
              </div>
            ))}
          </div>
        )}

        <div className="mb-4 rounded-2xl border border-gray-200 bg-white px-5 py-4">
          <h3 className="text-base font-bold text-gray-900">How to book it</h3>
          {good[0]?.plan && (
            <p className="mt-1 text-sm font-semibold text-[#002D72]">
              {good[0].tech.name}, around {fmtMinutes(good[0].plan.arrive)}
              {good[0].plan.after ? `, after ${good[0].plan.after}` : ", as his first stop"}
              {customerWindow === "any" ? ` (title it ${good[0].plan.arrive < 12 * 60 ? "AM" : "PM"})` : ""}.
            </p>
          )}
          <p className="mt-1 text-sm text-gray-800">{booking.jobber}</p>
          <p className="mt-3 text-sm font-semibold text-gray-900">Say to the customer</p>
          <p className="mt-1 border-l-4 border-[#002D72] pl-3 text-sm italic text-gray-800">{booking.script}</p>
          {customerWindow !== "fixed" && (
            <>
              <p className="mt-3 text-sm font-semibold text-gray-900">If they ask for an exact time</p>
              <p className="mt-1 border-l-4 border-gray-300 pl-3 text-sm italic text-gray-800">
                {exactTimeReply(good[0]?.plan?.arrive)}
              </p>
              {good[0]?.plan && (
                <p className="mt-1 text-sm text-gray-700">
                  If they take it, book it as Timed, {fmtMinutes(twoHourWindow(good[0].plan.arrive).start)} to{" "}
                  {fmtMinutes(twoHourWindow(good[0].plan.arrive).end)}, with {good[0].tech.name}.
                </p>
              )}
            </>
          )}
        </div>

        <div className="grid gap-3">
          {result.ranked.map((r, i) => {
            const best = r.ok && i === 0;
            return (
              <article
                key={r.tech.id}
                className={`grid gap-2 rounded-2xl border bg-white px-5 py-4 ${best ? "border-2 border-[#002D72] shadow-md" : "border-gray-200"} ${r.ok ? "" : "opacity-60"}`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="flex items-center gap-2 text-xl font-bold text-gray-900">
                    <span aria-hidden="true" className="inline-block h-3 w-3 rounded-full" style={{ background: r.tech.color }} />
                    {r.tech.name}
                  </h3>
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${best ? "bg-[#D32F2F] text-white" : "border border-gray-200 bg-[#F4F7FF] text-gray-800"}`}
                  >
                    {r.ok ? (best ? "Best fit" : "Can take it") : "Not a match"}
                  </span>
                </div>
                <ul className="list-disc space-y-0.5 pl-5 text-sm">
                  {r.reasons.map((reason) => (
                    <li
                      key={reason.text}
                      className={reason.kind === "yes" ? "text-green-700" : reason.kind === "no" ? "text-amber-700" : "text-gray-600"}
                    >
                      {reason.text}
                    </li>
                  ))}
                </ul>
              </article>
            );
          })}
        </div>

        <div className="mt-6 border-t border-gray-200 pt-4 text-sm text-gray-600">
          <h3 className="mb-1 font-semibold text-gray-900">Always</h3>
          <ul className="list-disc space-y-1 pl-5">
            {data.reminders.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
