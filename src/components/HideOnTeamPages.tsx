"use client";

import { usePathname } from "next/navigation";

/** Renders its children everywhere except the staff-only /team pages. */
export default function HideOnTeamPages({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  if (pathname === "/team" || pathname?.startsWith("/team/")) return null;
  return <>{children}</>;
}
