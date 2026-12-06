import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Appliance Repair in Kensington & Bethesda, MD",
  description: "Local refrigerator, washer, dryer, dishwasher and oven repair in Montgomery County and Upper Northwest DC. Schedule service with Bettar.",
  alternates: {
    canonical: "https://www.bettarservices.com/services/appliances",
  },
  openGraph: {
    title: "Appliance Repair in Kensington & Bethesda, MD",
    description: "Local refrigerator, washer, dryer, dishwasher and oven repair in Montgomery County and Upper Northwest DC. Schedule service with Bettar.",
    url: "https://www.bettarservices.com/services/appliances",
    siteName: "Bettar Appliance Master",
    locale: "en_US",
    type: "website",
  },
};

export default function ApplianceServicesLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}


