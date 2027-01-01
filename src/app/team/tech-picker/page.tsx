"use client";

import { useEffect, useState } from "react";
import { FirebaseError } from "firebase/app";
import { db, doc, getDoc, type User } from "@/lib/firebase";
import Header from "@/components/Header";
import TeamNav from "@/components/team/TeamNav";
import StaffAuth from "@/components/StaffAuth";
import TechPicker from "@/components/TechPicker";
import type { PickerData } from "@/lib/techPicker";

function PickerLoader({ user, onSignOut }: { user: User; onSignOut: () => Promise<void> }) {
  const [data, setData] = useState<PickerData | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    getDoc(doc(db, "internal", "techPicker"))
      .then((snap) => {
        if (cancelled) return;
        if (!snap.exists()) setError("The tech picker rules haven't been loaded yet. Ask the site admin to run the seed script.");
        else setData(snap.data() as PickerData);
      })
      .catch((err) => {
        if (cancelled) return;
        if (err instanceof FirebaseError && err.code === "permission-denied")
          setError("This account isn't on the Bettar team list. Ask the site admin to add you.");
        else setError("Couldn't load the tech picker. Check your connection and try again.");
      });
    return () => {
      cancelled = true;
    };
  }, [user.uid]);

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 sm:text-4xl">Who should take this job?</h1>
          <p className="mt-1 text-gray-600">Tech picker · routing rules from the CSR guide</p>
        </div>
        <div className="flex items-center gap-3 text-sm text-gray-600">
          <span>{user.email}</span>
          <button
            type="button"
            onClick={onSignOut}
            className="min-h-[44px] rounded-lg border border-gray-300 px-4 font-semibold text-gray-900 hover:bg-gray-50"
          >
            Sign out
          </button>
        </div>
      </div>
      {error ? (
        <p className="rounded-lg border border-red-200 bg-red-50 p-4 text-red-800" role="alert">
          {error}
        </p>
      ) : data ? (
        <TechPicker data={data} user={user} />
      ) : (
        <p className="text-gray-600">Loading rules…</p>
      )}
    </main>
  );
}

export default function TechPickerPage() {
  return (
    <div className="min-h-screen bg-white">
      <Header />
      <TeamNav />
      <StaffAuth title="Tech picker">
        {(user, signOutUser) => <PickerLoader user={user} onSignOut={signOutUser} />}
      </StaffAuth>
    </div>
  );
}
