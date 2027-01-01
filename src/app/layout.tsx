import type { Metadata } from "next";
import { GeistSans as geistSans } from "geist/font/sans";
import { GeistMono as geistMono } from "geist/font/mono";
import "./globals.css";
import { Analytics } from "@vercel/analytics/next"
import Script from "next/script";
import { SpeedInsights } from "@vercel/speed-insights/next"
import BackToTop from "../components/BackToTop";
import { NewYearConfetti, NewYearBanner, NewYearFooter } from "../components/NewYearDecor";
import HideOnTeamPages from "../components/HideOnTeamPages";
export const metadata: Metadata = {
  metadataBase: new URL("https://www.bettarservices.com"),
  title: {
    default: "Appliance Sales & Repair in Kensington, MD | Bettar",
    template: "%s | Bettar Appliance Master",
  },
  applicationName: "Bettar Appliance Master",
  description: "Shop appliances or schedule expert repairs in Kensington, Bethesda and Rockville. Woman-owned, family-owned since 1945. Delivery, installation and haul-away.",
  authors: [{ name: "Bettar Appliance Master" }],
  creator: "Bettar Appliance Master",
  publisher: "Bettar Appliance Master",
  robots: "index, follow",

  openGraph: {
    title: "Appliance Sales & Repair in Kensington, MD | Bettar",
    description: "Shop appliances or schedule expert repairs in Kensington, Bethesda and Rockville. Woman-owned, family-owned since 1945. Delivery, installation and haul-away.",
    url: "https://www.bettarservices.com",
    siteName: "Bettar Appliance Master",
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Appliance Sales & Repair in Kensington, MD | Bettar",
    description: "Shop appliances or schedule expert repairs in Kensington, Bethesda and Rockville. Woman-owned, family-owned since 1945. Delivery, installation and haul-away.",
  },
  icons: {
    icon: '/bettarlogo.ico',
    shortcut: '/bettarlogo.ico',
    apple: '/bettarlogo.ico',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning={true}>
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@graph": [
                {
                  "@type": "Organization",
                  "@id": "https://www.bettarservices.com/#organization",
                  name: "Bettar Appliance Master",
                  url: "https://www.bettarservices.com",
                  logo: "https://www.bettarservices.com/bettarlogo.png",
                  sameAs: [],
                },
                {
                  "@type": "WebSite",
                  "@id": "https://www.bettarservices.com/#website",
                  name: "Bettar Appliance Master",
                  url: "https://www.bettarservices.com",
                  description: "Appliance sales, delivery, installation and repair in Kensington, MD and surrounding Montgomery County.",
                  publisher: {
                    "@id": "https://www.bettarservices.com/#organization",
                  },
                },
              ],
            }),
          }}
        />
        {/* Google Analytics */}
        <Script
          src="https://www.googletagmanager.com/gtag/js?id=G-TMB62XRVQJ"
          strategy="afterInteractive"
        />
        <Script id="google-analytics" strategy="afterInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', 'G-TMB62XRVQJ');
          `}
        </Script>
        <Script
          src="https://www.googletagmanager.com/gtag/js?id=G-BPNM2TFQ4C"
          strategy="afterInteractive"
        />
        <Script id="gtag-init" strategy="afterInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', 'G-BPNM2TFQ4C');
          `}
        </Script>
        {/* Microsoft Clarity */}
        <Script id="microsoft-clarity" strategy="afterInteractive">
          {`
            (function(c,l,a,r,i,t,y){
                c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
                t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
                y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
            })(window, document, "clarity", "script", "urbe3fux8r");
          `}
        </Script>
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased overflow-x-hidden`}
        suppressHydrationWarning={true}
      >
        <HideOnTeamPages>
          <NewYearConfetti />
        </HideOnTeamPages>
        <div className="pt-[60px] sm:pt-16">
          <HideOnTeamPages>
            <NewYearBanner />
          </HideOnTeamPages>
          {children}
          <HideOnTeamPages>
            <NewYearFooter />
          </HideOnTeamPages>
        </div>
        <BackToTop />
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
