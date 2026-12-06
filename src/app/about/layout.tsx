import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Woman-Owned Family Business Since 1945",
  description: "Meet Bettar Appliance Master, a woman-owned, family-owned appliance store and repair business serving Kensington and surrounding communities since 1945.",
  alternates: {
    canonical: "https://www.bettarservices.com/about",
  },
  openGraph: {
    title: "Woman-Owned Family Business Since 1945",
    description: "Meet Bettar Appliance Master, a woman-owned, family-owned appliance store and repair business serving Kensington and surrounding communities since 1945.",
    url: "https://www.bettarservices.com/about",
    siteName: "Bettar Appliance Master",
    locale: "en_US",
    type: "website",
  },
};

export default function AboutLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}


