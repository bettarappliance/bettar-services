import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { absolute: "Bettar team" },
  robots: { index: false, follow: false, nocache: true },
};

export default function TeamLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
