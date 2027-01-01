/**
 * Follow-ups: unscheduled jobs and quotes waiting on the customer, with the
 * office's call notes. Client-safe (no server imports).
 */

export type FollowUpOutcome = "no_answer" | "left_message" | "call_back" | "thinking" | "booked" | "declined" | "other";

export const OUTCOME_LABEL: Record<FollowUpOutcome, string> = {
  no_answer: "Called, no answer",
  left_message: "Left a message / texted",
  call_back: "Call back on a date",
  thinking: "Customer is deciding",
  booked: "Booked / approved",
  declined: "Customer declined",
  other: "Other note",
};

/** Outcomes that take an item off the to-call list. */
export const DONE_OUTCOMES: FollowUpOutcome[] = ["booked", "declined"];

/** One call note. `nextDate` is YYYY-MM-DD, for "call back on a date". */
export type FollowUpNote = { at: string; by: string; outcome: FollowUpOutcome; note: string; nextDate?: string };

export type FollowUpSection = "ready" | "needs_quote" | "quote" | "parts" | "other";

export const SECTION_INFO: Record<FollowUpSection, { title: string; hint: string }> = {
  ready: { title: "Ready to book", hint: "Parts are here. Call the customer and book the repair with the tech who diagnosed it." },
  needs_quote: {
    title: "Needs a quote",
    hint: "Diagnosed, but no quote sent to this customer since. Send the repair quote, or close the job if they declined.",
  },
  quote: { title: "Quotes waiting for approval", hint: "Follow up on quotes sent 3+ days ago." },
  parts: { title: "Waiting on parts", hint: "Overdue ETAs first: check with the supplier, then update the customer." },
  other: { title: "Other unscheduled jobs", hint: "Oldest first. Check the title notes before calling." },
};

export type FollowUpItem = {
  kind: "job" | "quote";
  id: string;
  number: string;
  client: string;
  city: string;
  title: string;
  /** Techs on the completed visits (who diagnosed it), else anyone assigned. */
  techs: string[];
  url: string | null;
  createdAt: string;
  section: FollowUpSection;
  /** Parts (jobs only): status text and ETA as typed, from the check-in or the title. */
  partsStatus?: string;
  partEta?: string;
  etaOverdue?: boolean;
  /** Where the parts info came from. */
  partsSource?: "check-in" | "title";
  /** Needs a quote: when the diagnosis visit happened, and whether Jobber still has an open (unscheduled) visit. */
  diagnosedAt?: string | null;
  jobBucket?: "unscheduled" | "action_required";
  /** Quotes only. */
  sentAt?: string | null;
  viewedAt?: string | null;
  total?: number | null;
  notes: FollowUpNote[];
};

export const followUpKey = (kind: "job" | "quote", id: string) => `${kind}_${id}`;

/** Whole days between an ISO time and now. */
export const daysSince = (iso: string | null | undefined, now = Date.now()) => (iso ? Math.max(0, Math.floor((now - Date.parse(iso)) / 86_400_000)) : 0);

/** Today's date in Maryland as YYYY-MM-DD. */
export const todayInNewYork = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(new Date());

/** An item's state from its latest note: to call, snoozed until a date, or done. */
export function followUpState(item: FollowUpItem, today = todayInNewYork()): { state: "todo" | "snoozed" | "done"; until?: string } {
  const last = item.notes[item.notes.length - 1];
  if (!last) return { state: "todo" };
  if (DONE_OUTCOMES.includes(last.outcome)) return { state: "done" };
  if (last.nextDate && last.nextDate > today) return { state: "snoozed", until: last.nextDate };
  return { state: "todo" };
}
