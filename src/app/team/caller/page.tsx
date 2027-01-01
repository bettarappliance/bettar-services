"use client";

import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import Header from "@/components/Header";
import TeamNav from "@/components/team/TeamNav";
import StaffAuth from "@/components/StaffAuth";
import CallerConsole from "@/components/team/CallerConsole";

const ADMIN_UID = "oEGMV2QVurfSHEBnr2po3N9H80L2";

const JOBBER_MESSAGES: Record<string, string> = {
  connected: "Jobber is connected (read-only).",
  cancelled: "Jobber connection was cancelled.",
  expired: "That Jobber sign-in link expired. Try connecting again.",
  failed: "Jobber connection failed. Check the Jobber app settings and try again.",
};

function JobberNotice() {
  const s = useSearchParams().get("jobber");
  if (!s || !JOBBER_MESSAGES[s]) return null;
  return (
    <p className={`mb-4 rounded-lg px-4 py-2 text-sm ${s === "connected" ? "bg-green-50 text-green-800" : "bg-amber-50 text-amber-900"}`}>
      {JOBBER_MESSAGES[s]}
    </p>
  );
}

export default function CallerPage() {
  return (
    <div className="min-h-screen bg-white">
      <Header />
      <TeamNav />
      <StaffAuth title="Caller lookup">
        {(user, signOutUser) => (
          <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="text-3xl font-bold text-gray-900 sm:text-4xl">Caller lookup</h1>
                <p className="mt-1 text-gray-600">Who&apos;s calling, and their history with Bettar</p>
              </div>
              <div className="flex items-center gap-3 text-sm text-gray-600">
                <span>{user.email}</span>
                <button
                  type="button"
                  onClick={signOutUser}
                  className="min-h-[44px] rounded-lg border border-gray-300 px-4 font-semibold text-gray-900 hover:bg-gray-50"
                >
                  Sign out
                </button>
              </div>
            </div>
            <Suspense fallback={null}>
              <JobberNotice />
            </Suspense>
            <CallerConsole user={user} isAdmin={user.uid === ADMIN_UID} />
          </main>
        )}
      </StaffAuth>
    </div>
  );
}
