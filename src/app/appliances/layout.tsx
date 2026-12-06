import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Appliance Store in Kensington, MD",
  description: "Shop refrigerators, washers, dryers, ranges and dishwashers at Bettar in Kensington, MD. Local delivery, installation, haul-away and after-sales support.",
  alternates: {
    canonical: "https://www.bettarservices.com/appliances",
  },
  openGraph: {
    title: "Appliance Store in Kensington, MD",
    description: "Shop refrigerators, washers, dryers, ranges and dishwashers at Bettar in Kensington, MD. Local delivery, installation, haul-away and after-sales support.",
    url: "https://www.bettarservices.com/appliances",
    siteName: "Bettar Appliance Master",
    locale: "en_US",
    type: "website",
  },
};

export default function AppliancesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}

