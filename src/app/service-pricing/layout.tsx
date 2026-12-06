import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Appliance Repair & Installation Pricing",
  description: "Learn about Bettar’s diagnostic fees, repair credits, installation pricing and handyman rates in Kensington, MD and surrounding communities.",
  alternates: {
    canonical: "https://www.bettarservices.com/service-pricing",
  },
  robots: "index, follow",
  openGraph: {
    title: "Appliance Repair & Installation Pricing",
    description: "Learn about Bettar’s diagnostic fees, repair credits, installation pricing and handyman rates in Kensington, MD and surrounding communities.",
    url: "https://www.bettarservices.com/service-pricing",
    siteName: "Bettar Appliance Master",
    locale: "en_US",
    type: "website",
  },
};

export default function ServicePricingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
