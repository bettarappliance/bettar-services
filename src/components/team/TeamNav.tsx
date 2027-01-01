"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { auth, type User } from "@/lib/firebase";
import { PART_STATUS_LABEL, type PartsCheckIn } from "@/lib/parts";

const LINKS = [
  { href: "/team/caller", label: "Caller" },
  { href: "/team/tech-picker", label: "Tech picker" },
  { href: "/team/routes", label: "Today's routes" },
  { href: "/team/parts", label: "Parts" },
  { href: "/team/follow-ups", label: "Follow-ups" },
];

const POLL_MS = 60_000;
type Toast = { id: string; title: string; body: string };

// Per-browser bookkeeping: what this person has already seen (light convenience only).
const seenKey = (uid: string) => `bettar-parts-seen-${uid}`;
const read = (k: string) => {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
};
const write = (k: string, v: string) => {
  try {
    localStorage.setItem(k, v);
  } catch {
    /* storage unavailable: badge just resets on reload */
  }
};

function describe(c: PartsCheckIn): Toast {
  const parts = c.parts
    .map((p) => `${p.name.length > 40 ? `${p.name.slice(0, 40)}…` : p.name} → ${PART_STATUS_LABEL[p.status]}${p.status === "waiting" && p.eta ? ` (ETA ${p.eta})` : ""}`)
    .join("; ");
  return { id: `${c.jobId}-${c.updatedAt}`, title: `#${c.jobNumber} ${c.client}`, body: `${parts}${c.updatedBy ? ` (${c.updatedBy})` : ""}` };
}

/** Links between the staff tools, plus parts notifications for whoever is signed in. */
export default function TeamNav() {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [unseen, setUnseen] = useState(0);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [permission, setPermission] = useState<NotificationPermission | "unsupported">("unsupported");
  const cursor = useRef<string | null>(null);
  const unseenIds = useRef(new Set<string>());

  useEffect(() => auth.onAuthStateChanged((u) => setUser(u)), []);
  useEffect(() => {
    if (typeof window !== "undefined" && "Notification" in window) setPermission(Notification.permission);
  }, []);

  const onParts = pathname === "/team/parts";

  const poll = useCallback(async () => {
    if (!user) return;
    if (!cursor.current) cursor.current = read(seenKey(user.uid)) ?? new Date().toISOString();
    try {
      const token = await user.getIdToken();
      const res = await fetch("/api/team/parts", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ action: "changes", since: cursor.current }),
      });
      if (!res.ok) return;
      const body = (await res.json()) as { checkIns: PartsCheckIn[]; now: string };
      const fresh = body.checkIns.filter((c) => c.updatedByUid !== user.uid);
      if (body.checkIns.length) cursor.current = body.checkIns[0].updatedAt;
      if (!fresh.length) return;
      if (onParts) {
        write(seenKey(user.uid), cursor.current ?? body.now);
      } else {
        fresh.forEach((c) => unseenIds.current.add(c.jobId));
        setUnseen(unseenIds.current.size);
        write(seenKey(user.uid), cursor.current ?? body.now);
      }
      const newToasts = fresh.slice(0, 5).map(describe);
      setToasts((t) => [...newToasts, ...t].slice(0, 5));
      if (typeof window !== "undefined" && "Notification" in window && Notification.permission === "granted" && document.visibilityState !== "visible") {
        for (const t of newToasts.slice(0, 3)) {
          const n = new Notification(`Parts update: ${t.title}`, { body: t.body, tag: t.id });
          n.onclick = () => {
            window.focus();
            router.push("/team/parts");
          };
        }
      }
    } catch {
      /* offline or signed out: try again next minute */
    }
  }, [user, onParts, router]);

  useEffect(() => {
    if (!user) return;
    void poll();
    const id = setInterval(() => void poll(), POLL_MS);
    return () => clearInterval(id);
  }, [user, poll]);

  // Opening the Parts page marks everything as seen.
  useEffect(() => {
    if (onParts && user) {
      unseenIds.current.clear();
      setUnseen(0);
      write(seenKey(user.uid), new Date().toISOString());
    }
  }, [onParts, user]);

  // Toasts fade after 20 seconds.
  useEffect(() => {
    if (!toasts.length) return;
    const id = setTimeout(() => setToasts((t) => t.slice(0, -1)), 20_000);
    return () => clearTimeout(id);
  }, [toasts]);

  return (
    <>
      <nav aria-label="Team tools" className="mx-auto flex max-w-7xl flex-wrap items-center gap-2 px-4 pt-4 sm:px-6">
        {LINKS.map((l) => {
          const active = pathname === l.href;
          const badge = l.href === "/team/parts" && unseen > 0 && !active;
          return (
            <Link
              key={l.href}
              href={l.href}
              aria-current={active ? "page" : undefined}
              className={`relative min-h-[44px] rounded-full px-4 py-2.5 text-sm font-semibold ${
                active ? "bg-[#002D72] text-white" : "border border-gray-300 bg-white text-gray-900 hover:bg-gray-50"
              }`}
            >
              {l.label}
              {badge && (
                <span className="ml-2 inline-flex min-w-[22px] items-center justify-center rounded-full bg-[#D32F2F] px-1.5 text-xs font-bold text-white">
                  {unseen}
                  <span className="sr-only"> parts updates</span>
                </span>
              )}
            </Link>
          );
        })}
        {user && permission === "default" && (
          <button
            type="button"
            onClick={() => void Notification.requestPermission().then(setPermission)}
            className="min-h-[44px] rounded-full px-3 text-sm font-semibold text-[#002D72] underline"
          >
            Turn on desktop alerts for parts
          </button>
        )}
      </nav>

      {toasts.length > 0 && (
        <div aria-live="polite" className="fixed right-4 top-20 z-50 grid w-[min(380px,calc(100vw-2rem))] gap-2">
          {toasts.map((t) => (
            <div key={t.id} className="rounded-xl border-l-4 border-[#002D72] bg-white p-3 shadow-lg ring-1 ring-gray-200">
              <div className="flex items-start justify-between gap-2">
                <button type="button" onClick={() => router.push("/team/parts")} className="text-left">
                  <p className="text-sm font-bold text-gray-900">Parts update: {t.title}</p>
                  <p className="text-sm text-gray-700">{t.body}</p>
                </button>
                <button
                  type="button"
                  aria-label="Dismiss"
                  onClick={() => setToasts((all) => all.filter((x) => x.id !== t.id))}
                  className="text-lg leading-none text-gray-500 hover:text-gray-900"
                >
                  ×
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
