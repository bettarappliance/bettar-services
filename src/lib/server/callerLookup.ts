import type { CallerCall, CallerHistory, CallerJob, CallerMatch, CallerVisit, LookupResponse } from "@/lib/callerTypes";
import { applianceMismatch, jobStage, missingFields, PARTS_WAITING, readJobDetails } from "@/lib/jobDetails";
import { jobberQuery } from "./jobber";
import { checkInsFor } from "./parts";
import { CLIENT_HISTORY, FIND_CLIENTS, type RawClient, type RawMatch } from "./jobberQueries";
import { last10, phoneSearchForms, toE164 } from "./phone";
import { recentCallsWith, type QuoCall } from "./quo";

const isAnchor = (title: string) => /route anchor|internal anchor/i.test(title);
const lower = (s: string | null | undefined) => String(s ?? "").toLowerCase();
const join = (...parts: (string | undefined | null)[]) => parts.filter(Boolean).join(", ");
const asText = (v: string | string[] | undefined | null) => (Array.isArray(v) ? v.join(" ") : v ?? "");

function toCall(c: QuoCall): CallerCall {
  return {
    id: c.id,
    direction: c.direction,
    status: c.status,
    at: c.createdAt,
    durationSec: c.duration,
    title: c.summary?.title ?? "",
    summary: asText(c.summary?.summary),
    nextSteps: asText(c.summary?.nextSteps),
    voicemail: c.voicemail?.transcript ?? "",
  };
}

async function quoCalls(phone: string | null, warnings: string[]): Promise<CallerCall[]> {
  const e164 = toE164(phone);
  if (!e164) return [];
  try {
    return (await recentCallsWith(e164, 10)).map(toCall);
  } catch (e) {
    warnings.push(`Quo calls unavailable: ${e instanceof Error ? e.message : "error"}`);
    return [];
  }
}

async function findClients(term: string): Promise<RawMatch[]> {
  const r = await jobberQuery<{ clients: { nodes: RawMatch[] } }>(FIND_CLIENTS, { term });
  return r.clients?.nodes ?? [];
}

/** Find Jobber clients by phone (tries the common typed formats) or by name. */
async function matchClients(phone: string | null, name: string | null): Promise<RawMatch[]> {
  const digits = last10(phone);
  if (digits) {
    for (const form of phoneSearchForms(digits)) {
      const found = (await findClients(form)).filter((c) =>
        (c.phones ?? []).some((p) => last10(p.number) === digits),
      );
      if (found.length) return found.filter((c) => !isAnchor(c.name));
    }
    return [];
  }
  if (name && name.trim().length >= 2) return (await findClients(name.trim())).filter((c) => !isAnchor(c.name)).slice(0, 10);
  return [];
}

function buildHistory(c: RawClient, calls: CallerCall[], warnings: string[]): CallerHistory {
  const now = Date.now();
  const jobs: CallerJob[] = (c.jobs?.nodes ?? [])
    .filter((j) => !isAnchor(j.title ?? ""))
    .map((j) => {
      const visits: CallerVisit[] = (j.visits?.nodes ?? []).map((v) => ({
        id: v.id,
        title: v.title ?? "",
        startAt: v.startAt,
        endAt: v.endAt,
        isComplete: v.isComplete,
        techs: (v.assignedUsers?.nodes ?? []).map((u) => u.name?.full ?? "").filter(Boolean),
        jobNumber: j.jobNumber,
      }));
      const next = visits
        .filter((v) => !v.isComplete && v.startAt && Date.parse(v.startAt) >= now - 12 * 3600_000)
        .sort((a, b) => String(a.startAt).localeCompare(String(b.startAt)))[0] ?? null;
      const titles = [j.title ?? "", ...visits.map((v) => v.title)].join(" ");
      // Parts info: open visits first (what the Unscheduled panel shows), then the job title.
      const partTitles = [...visits.filter((v) => !v.isComplete).map((v) => v.title), j.title ?? "", ...visits.map((v) => v.title)];
      const details = readJobDetails(j.customFields, j.lineItems?.nodes, partTitles);
      return {
        id: j.id,
        jobNumber: j.jobNumber,
        title: j.title?.trim() || visits.find((v) => v.title.trim())?.title.trim() || "(untitled job)",
        status: lower(j.jobStatus),
        createdAt: j.createdAt,
        completedAt: j.completedAt,
        total: j.total,
        url: j.jobberWebUri,
        address: join(j.property?.address?.street1, j.property?.address?.city),
        // "RETURN" (in capitals) = the repair didn't hold and the tech has to go back.
        isReturn: /\bRETURN\b/.test(titles),
        stage: jobStage([j.title ?? "", ...visits.map((v) => v.title)]),
        notes: (j.instructions ?? "").slice(0, 400),
        techs: [...new Set(visits.flatMap((v) => v.techs))],
        nextVisit: next,
        details,
        missing: missingFields(details),
        applianceMismatch: applianceMismatch(details),
        partsWaiting: PARTS_WAITING.has(details.partsStatus.toLowerCase()),
      };
    })
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const closed = new Set(["archived", "completed"]);
  const openJobs = jobs.filter((j) => !closed.has(j.status));
  const upcomingVisits = jobs
    .map((j) => j.nextVisit)
    .filter((v): v is CallerVisit => !!v)
    .sort((a, b) => String(a.startAt).localeCompare(String(b.startAt)));

  const openQuoteStates = new Set(["awaiting_response", "draft", "changes_requested"]);
  const b = c.billingAddress ?? {};

  return {
    client: {
      id: c.id,
      name: c.name,
      phones: (c.phones ?? []).map((p) => p.number),
      emails: (c.emails ?? []).map((e) => e.address),
      address: join(b.street1, b.city, b.province, b.postalCode),
      tags: (c.tags?.nodes ?? []).map((t) => t.label),
      url: c.jobberWebUri,
      customerSince: c.createdAt,
    },
    openJobs,
    recentJobs: jobs.slice(0, 10),
    upcomingVisits,
    openQuotes: (c.quotes?.nodes ?? [])
      .filter((q) => openQuoteStates.has(lower(q.quoteStatus)))
      .map((q) => ({ id: q.id, number: q.quoteNumber, title: q.title ?? "", status: lower(q.quoteStatus), total: q.amounts?.total ?? null, url: q.jobberWebUri, createdAt: q.createdAt })),
    unpaidInvoices: (c.invoices?.nodes ?? [])
      .filter((i) => (i.amounts?.invoiceBalance ?? 0) > 0 && !["draft", "voided", "bad_debt"].includes(lower(i.invoiceStatus)))
      .map((i) => ({ id: i.id, number: i.invoiceNumber ?? "", subject: i.subject ?? "", status: lower(i.invoiceStatus), balance: i.amounts?.invoiceBalance ?? 0, url: i.jobberWebUri })),
    requests: (c.requests?.nodes ?? [])
      .sort((a, b2) => b2.createdAt.localeCompare(a.createdAt))
      .slice(0, 5)
      .map((r) => ({ id: r.id, title: r.title ?? "", status: lower(r.requestStatus), createdAt: r.createdAt, url: r.jobberWebUri })),
    calls,
    stats: {
      jobs: Math.max(c.jobs?.totalCount ?? 0, jobs.length),
      jobsShown: jobs.length,
      returns: jobs.filter((j) => j.isReturn).length,
      totalBilled: jobs.reduce((s, j) => s + (j.total ?? 0), 0),
    },
    warnings,
  };
}

export async function lookupCaller(input: { phone?: string | null; name?: string | null; clientId?: string | null }): Promise<LookupResponse> {
  const phone = input.phone ? toE164(input.phone) ?? input.phone : null;
  const warnings: string[] = [];
  const callsPromise = quoCalls(phone, warnings);

  let clientId = input.clientId ?? null;
  if (!clientId) {
    const matches = await matchClients(phone, input.name ?? null);
    if (matches.length !== 1) {
      const calls = await callsPromise;
      if (!matches.length) return { kind: "none", phone, calls, warnings };
      const list: CallerMatch[] = matches.map((m) => ({
        id: m.id,
        name: m.name,
        phone: m.phones?.[0]?.number ?? "",
        address: join(m.billingAddress?.street1, m.billingAddress?.city),
      }));
      return { kind: "matches", phone, matches: list, calls, warnings };
    }
    clientId = matches[0].id;
  }

  const r = await jobberQuery<{ client: RawClient | null }>(CLIENT_HISTORY, { id: clientId });
  if (!r.client) return { kind: "none", phone, calls: await callsPromise, warnings };
  // If we came in by name or id, use the client's own number for the Quo calls.
  const calls = phone ? await callsPromise : await quoCalls(r.client.phones?.[0]?.number ?? null, warnings);
  const history = buildHistory(r.client, calls, warnings);
  try {
    const checkIns = await checkInsFor([...history.openJobs, ...history.recentJobs].map((j) => j.id));
    for (const j of [...history.openJobs, ...history.recentJobs]) {
      const c = checkIns.get(j.id);
      if (c) j.checkIn = { parts: c.parts, note: c.note, updatedAt: c.updatedAt, updatedBy: c.updatedBy };
    }
  } catch (e) {
    warnings.push(`Parts check-ins unavailable: ${e instanceof Error ? e.message : "error"}`);
  }
  return { kind: "history", phone, history };
}
