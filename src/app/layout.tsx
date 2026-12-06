import type { Metadata } from "next";
import { GeistSans as geistSans } from "geist/font/sans";
import { GeistMono as geistMono } from "geist/font/mono";
import "./globals.css";
import { Analytics } from "@vercel/analytics/next"
import Script from "next/script";
import Link from "next/link";
import { SpeedInsights } from "@vercel/speed-insights/next"
import BackToTop from "../components/BackToTop";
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
        <style>{`
          .bettar-holly-trim{display:flex;justify-content:space-around;align-items:center;position:fixed;inset:0 0 auto;height:18px;z-index:100;pointer-events:none;background:#143e2c;box-shadow:inset 0 -1px #bc9b50}
          .bettar-holly-sprig{position:relative;display:block;width:26px;height:15px}
          .bettar-holly-sprig::before,.bettar-holly-sprig::after{content:"";position:absolute;top:3px;width:12px;height:9px;background:#6fa578;clip-path:polygon(0 50%,18% 32%,20% 8%,45% 22%,58% 0,74% 27%,100% 50%,74% 73%,58% 100%,45% 78%,20% 92%,18% 68%)}
          .bettar-holly-sprig::before{left:1px;transform:rotate(24deg)}
          .bettar-holly-sprig::after{right:1px;transform:rotate(-24deg)}
          .bettar-holly-berry{position:absolute;z-index:1;top:7px;left:11px;width:4px;height:4px;border-radius:50%;background:#e56a6f;box-shadow:3px 2px #c94151,-2px 2px #c94151}
          @media (max-width:767px){.bettar-holly-sprig:nth-child(even){display:none}}
          .bettar-holiday-banner{background:linear-gradient(110deg,#123b70,#165b33);color:white;text-align:center;padding:14px 16px;border-bottom:3px solid #d4af37;font-size:14px;line-height:1.5}
          .bettar-holiday-banner strong{display:block;font-size:18px;color:#fff}
          .bettar-holiday-banner{position:relative;z-index:1;padding:22px 16px;background:linear-gradient(110deg,#123b70,#165b33,#8c2330)}
          .bettar-holiday-banner a{color:white;text-decoration:underline;text-underline-offset:3px}
          .bettar-holiday-garland{display:flex;justify-content:space-around;align-items:center;overflow:hidden;height:30px;background:repeating-linear-gradient(135deg,#123e29 0 12px,#165b33 12px 24px);border-bottom:2px solid #d4af37;color:#f6d783;font-size:17px;position:relative;z-index:2}
          .bettar-holiday-garland span:nth-child(even){color:#ffb0a5}
          .bettar-holiday-shell{background:linear-gradient(120deg,#edf5ed,#fff 48%,#fff1ed)}
          .bettar-holiday-shell main{border-top:3px solid #d4af37}
          .bettar-holiday-shell footer{border-top:5px solid #d4af37}
          .bettar-holiday-footer{background:linear-gradient(110deg,#123b70,#165b33);color:#fff;text-align:center;padding:26px 16px;border-top:4px solid #d4af37}
          .bettar-holiday-footer strong{display:block;font-size:22px;margin-bottom:6px}
          .bettar-holiday-footer a{color:white;text-decoration:underline}
          .bettar-snow{position:absolute;inset:0;pointer-events:none;overflow:hidden;opacity:.7}
          .bettar-snow span{position:absolute;top:4px;left:var(--snow-desktop-position);transform:translateX(-50%);color:#fff;font-size:12px;line-height:1;animation:bettar-snowfall var(--snow-duration) linear infinite}
          @media (max-width:767px){
            .bettar-snow span{left:var(--snow-mobile-position)}
            .bettar-snow span:nth-child(n+9){display:none}
          }
          .bettar-holiday-message{position:relative}
          @keyframes bettar-snowfall{
            from{top:-16px;transform:translateX(-50%) rotate(0deg)}
            to{top:100%;transform:translateX(calc(-50% + 10px)) rotate(160deg)}
          }
          @media (prefers-reduced-motion:no-preference){
            .bettar-snow{position:fixed;z-index:101;opacity:.6}
            .bettar-snow span{text-shadow:0 0 2px #697e90}
          }
          @media (max-width:767px){
            .bettar-snow{opacity:.5}
            .bettar-snow span{text-shadow:0 0 2px #737373}
          }
          @media (min-width:768px){
            .bettar-snow span{color:#e0efff;animation-duration:calc(var(--snow-duration) + 1s)}
          }
          @media (prefers-reduced-motion:reduce){.bettar-snow span{animation:none}}
          header a[href="/"]:first-child{position:relative}
          header a[href="/"]:first-child:after{content:"";position:absolute;left:0;top:-8px;width:29px;height:18px;transform:rotate(-20deg);background:linear-gradient(to bottom,#c92132 0 75%,white 75%);border-radius:80% 15% 20% 15%;pointer-events:none}
          header a[href="/"]:first-child:before{content:"";position:absolute;left:23px;top:-10px;width:8px;height:8px;background:white;border-radius:50%;z-index:1;pointer-events:none}
        `}</style>
        <div className="bettar-holly-trim" aria-hidden="true">
          {Array.from({length: 20}, (_, i) => (
            <span className="bettar-holly-sprig" key={i}>
              <span className="bettar-holly-berry" />
            </span>
          ))}
        </div>
        <div className="bettar-holiday-shell pt-[60px] sm:pt-16">

          <aside className="bettar-holiday-banner" aria-label="Christmas at Bettar">
            <div className="bettar-snow" aria-hidden="true">
              {Array.from({ length: 22 }, (_, i) => (
                <span
                  key={i}
                  style={{
                    "--snow-desktop-position": `${(i + 0.5) / 22 * 100}%`,
                    "--snow-mobile-position": `${(i + 0.5) / 8 * 100}%`,
                    animationDelay: `-${i * 1.7}s`,
                    "--snow-duration": `${5 + i % 4}s`,
                  } as React.CSSProperties}
                >
                  ❄
                </span>
              ))}
            </div>
            <div className="bettar-holiday-message">
              <strong>🎄 Make Your Home Holiday Ready! 🎄</strong>
              Appliance sales, delivery, installation, haul-away and repair — your local experts since 1945.
              {" "}<a href="tel:3019492500">Call 301-949-2500</a>
            </div>
          </aside>
          {children}
          <aside className="bettar-holiday-footer">
            <strong>🎄 Merry Christmas from Bettar! 🎄</strong>
            Wishing our neighbors a warm and wonderful holiday season.
            <div><Link href="/appliances">Shop appliances</Link> · <Link href="/request-service">Schedule repair</Link></div>
          </aside>
        </div>
        <BackToTop />
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
