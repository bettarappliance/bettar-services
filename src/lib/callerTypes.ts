/** Shapes shared by the caller lookup API and the team caller page. */

import type { JobDetails } from "@/lib/jobDetails";

export type CallerMatch = { id: string; name: string; phone: string; address: string };

export type CallerVisit = {
  id: string;
  title: string;
  startAt: string | null;
  endAt: string | null;
  isComplete: boolean;
  techs: string[];
  jobNumber: number;
};

export type CallerJob = {
  id: string;
  jobNumber: number;
  title: string;
  status: string;
  createdAt: string;
  completedAt: string | null;
  total: number | null;
  url: string | null;
  address: string;
  /** "RETURN" in the title: the repair didn't hold, so the tech goes back. */
  isReturn: boolean;
  /** From the title rule: "Repair" in the title means the quote was approved. */
  stage: "repair" | "diagnosis" | "";
  notes: string;
  techs: string[];
  nextVisit: CallerVisit | null;
  details: JobDetails;
  /** Booking fields still blank in Jobber. */
  missing: string[];
  /** Booked appliance and the tech's report disagree. */
  applianceMismatch: boolean;
  /** Parts status still needs a follow-up. */
  partsWaiting: boolean;
  /** Latest parts check-in by the in-house team, if any. */
  checkIn?: { parts: { name: string; status: string; eta: string; tracking?: string }[]; note: string; updatedAt: string; updatedBy: string } | null;
};

export type CallerCall = {
  id: string;
  direction: string;
  status: string;
  at: string;
  durationSec: number | null;
  title: string;
  summary: string;
  nextSteps: string;
  voicemail: string;
};

export type CallerHistory = {
  client: {
    id: string;
    name: string;
    phones: string[];
    emails: string[];
    address: string;
    tags: string[];
    url: string | null;
    customerSince: string | null;
  };
  openJobs: CallerJob[];
  recentJobs: CallerJob[];
  upcomingVisits: CallerVisit[];
  openQuotes: { id: string; number: number | null; title: string; status: string; total: number | null; url: string | null; createdAt: string }[];
  unpaidInvoices: { id: string; number: string; subject: string; status: string; balance: number; url: string | null }[];
  requests: { id: string; title: string; status: string; createdAt: string; url: string | null }[];
  calls: CallerCall[];
  stats: { jobs: number; jobsShown: number; returns: number; totalBilled: number };
  warnings: string[];
};

export type LookupResponse =
  | { kind: "history"; phone: string | null; history: CallerHistory }
  | { kind: "matches"; phone: string | null; matches: CallerMatch[]; calls: CallerCall[]; warnings: string[] }
  | { kind: "none"; phone: string | null; calls: CallerCall[]; warnings: string[] }
  | { kind: "error"; error: string };
