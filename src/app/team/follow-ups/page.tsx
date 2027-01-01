"use client";

import Header from "@/components/Header";
import TeamNav from "@/components/team/TeamNav";
import StaffAuth from "@/components/StaffAuth";
import FollowUps from "@/components/team/FollowUps";

export default function FollowUpsPage() {
  return (
    <div className="min-h-screen bg-white">
      <Header />
      <TeamNav />
      <StaffAuth title="Follow-ups">
        {(user, signOutUser) => (
          <main className="mx-auto max-w-[1600px] px-4 py-8 sm:px-6">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="text-3xl font-bold text-gray-900 sm:text-4xl">Follow-ups</h1>
                <p className="mt-1 text-gray-600">Unscheduled jobs and quotes waiting on the customer, with who called and when</p>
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
            <FollowUps user={user} />
          </main>
        )}
      </StaffAuth>
    </div>
  );
}
