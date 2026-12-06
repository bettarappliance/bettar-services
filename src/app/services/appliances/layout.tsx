import type { Metadata } from "next";
import { DIAGNOSTIC_FEE_LABEL } from "@/lib/pricing";

const title = "Appliance Repair in Kensington & Bethesda, MD | Bettar";
const description = `Request refrigerator, washer, dryer or dishwasher repair. Bettar credits the ${DIAGNOSTIC_FEE_LABEL} diagnostic fee toward an approved repair.`;

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: {
    canonical: "https://www.bettarservices.com/services/appliances",
  },
  openGraph: {
    title,
    description,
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


