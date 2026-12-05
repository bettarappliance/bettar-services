"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, useEffect } from "react";
import { collection, getDocs, db } from "@/lib/firebase";
import PromotionsTeaser from "../components/PromotionsTeaser";
import DiagnosticFeeNotice from "../components/DiagnosticFeeNotice";
import GoogleReviews from "../components/GoogleReviews";
import ContactForm from "../components/ContactForm";
import CustomerPaths from "../components/CustomerPaths";
import Header from "../components/Header";
import Footer from "../components/Footer";

type BettarAppliance = {
  id: string;
  name: string;
  brand: string;
  category: string;
  imageUrl: string;
  priceFrom: number;
  priceOld?: number;
  discountPercent?: number;
  shortDescription?: string;
  modelNumber?: string;
  inStock?: boolean;
  images?: string[];
};

export default function Home() {
  // Carousel state
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  

  // Firestore state for appliances
  const [appliances, setAppliances] = useState<BettarAppliance[]>([]);
  const [loadingAppliances, setLoadingAppliances] = useState(true);

  // Fetch appliances from Firestore
  useEffect(() => {
    const fetchAppliances = async () => {
      try {
        const ref = collection(db, "appliances");
        const snap = await getDocs(ref);
        const items: BettarAppliance[] = snap.docs.map((doc) => {
          const data = doc.data() as Omit<BettarAppliance, "id">;
          return { id: doc.id, ...data };
        });
        
        // Exclude out-of-stock items, sort by discount (highest first), then limit to 5
        const sortedByDiscount = items
          .filter((item) => item.inStock !== false)
          .sort((a, b) => {
            const discountA = a.discountPercent || 0;
            const discountB = b.discountPercent || 0;
            return discountB - discountA; // Descending order
          });
        
        setAppliances(sortedByDiscount.slice(0, 5));
      } catch (error) {
        console.error("Error loading appliances from Firestore", error);
      } finally {
        setLoadingAppliances(false);
      }
    };

    fetchAppliances();
  }, []);

  // Structured data for SEO
  const structuredData = {
    "@context": "https://schema.org",
    "@type": ["LocalBusiness", "Store"],
    "name": "Bettar Appliance Master",
    "description": "Shop appliances at Bettar Appliance Master in Kensington, MD — appliance sales, delivery and installation on refrigerators, washers, dryers and more. Expert appliance repair, plus plumbing, handyman, renovation and home services serving Upper Northwest DC, Bethesda, Chevy Chase, Rockville, Kensington, Potomac, Olney, Brookville, Gaithersburg, and Germantown, MD. Family-owned since 1945.",
    "url": "https://www.bettarservices.com",
    "telephone": "301-949-2500",
    "email": "info@bettarservices.com",
    "address": {
      "@type": "PostalAddress",
      "streetAddress": "10503 Wheatley St",
      "addressLocality": "Kensington",
      "addressRegion": "MD",
      "postalCode": "20895",
      "addressCountry": "US"
    },
    "geo": {
      "@type": "GeoCoordinates",
      "latitude": "39.0254",
      "longitude": "-77.0744"
    },
    "openingHours": "Mo-Fr 08:00-17:00",
    "foundingDate": "1945",
    "areaServed": [
      {
        "@type": "City",
        "name": "Upper Northwest DC"
      },
      {
        "@type": "City",
        "name": "Bethesda",
        "containedIn": {
          "@type": "State",
          "name": "Maryland"
        }
      },
      {
        "@type": "City",
        "name": "Chevy Chase",
        "containedIn": {
          "@type": "State",
          "name": "Maryland"
        }
      },
      {
        "@type": "City",
        "name": "Rockville",
        "containedIn": {
          "@type": "State",
          "name": "Maryland"
        }
      },
      {
        "@type": "City",
        "name": "Kensington",
        "containedIn": {
          "@type": "State",
          "name": "Maryland"
        }
      },
      {
        "@type": "City",
        "name": "Potomac",
        "containedIn": {
          "@type": "State",
          "name": "Maryland"
        }
      },
      {
        "@type": "City",
        "name": "Olney",
        "containedIn": {
          "@type": "State",
          "name": "Maryland"
        }
      },
      {
        "@type": "City",
        "name": "Brookville",
        "containedIn": {
          "@type": "State",
          "name": "Maryland"
        }
      },
      {
        "@type": "City",
        "name": "Gaithersburg",
        "containedIn": {
          "@type": "State",
          "name": "Maryland"
        }
      },
      {
        "@type": "City",
        "name": "Germantown",
        "containedIn": {
          "@type": "State",
          "name": "Maryland"
        }
      }
    ],
    "alternateName": ["Bettar Appliance", "Bettar Appliance Store"],
    "serviceArea": {
      "@type": "GeoCircle",
      "geoMidpoint": {
        "@type": "GeoCoordinates",
        "latitude": "39.0254",
        "longitude": "-77.0744"
      },
      "geoRadius": "25000"
    },
    "hasOfferCatalog": {
      "@type": "OfferCatalog",
      "name": "Appliance Sales & Home Services",
      "itemListElement": [
        {
          "@type": "Offer",
          "itemOffered": {
            "@type": "Service",
            "name": "Appliance Sales and Installation",
            "description": "Shop quality appliances for your home. From refrigerators and washers to ovens and dishwashers, we offer top brands at competitive prices with professional delivery and installation."
          }
        },
        {
          "@type": "Offer",
          "itemOffered": {
            "@type": "Service",
            "name": "Appliance Repair",
            "description": "Appliance diagnosis and repair for refrigerators, washers, dryers, dishwashers, ovens and more. Appointment availability varies."
          }
        },
        {
          "@type": "Offer",
          "itemOffered": {
            "@type": "Service",
            "name": "Renovations and Remodeling",
            "description": "Transform your home with our expert renovation and remodeling services. From kitchen makeovers to bathroom upgrades, we bring your vision to life with quality craftsmanship and attention to detail."
          }
        },
        {
          "@type": "Offer", 
          "itemOffered": {
            "@type": "Service",
            "name": "Plumbing and Heating",
            "description": "Keep your home comfortable year-round with our professional plumbing and heating services. From emergency repairs to system installations, we ensure your home's comfort and safety."
          }
        },
        {
          "@type": "Offer",
          "itemOffered": {
            "@type": "Service", 
            "name": "Handyman Repair and Services",
            "description": "From small repairs to major installations, our skilled handyman services handle all your home maintenance needs. Trust our experienced team to get the job done right the first time."
          }
        },
        {
          "@type": "Offer",
          "itemOffered": {
            "@type": "Service",
            "name": "Commercial Handyman Services",
            "description": "Professional commercial handyman services for businesses in Bethesda, Kensington, and surrounding areas. Commercial maintenance, repairs, and installations."
          }
        }
      ]
    }
  };
  const historyImages = [
    "/history/image.jpg",
    "/history/2025-05-07 (1).jpg",
    "/history/2025-05-07 (2).jpg",
    "/history/2025-05-07 (3).jpg",
    "/history/2025-05-07 (4).jpg",
    "/history/2025-05-07 (5).jpg",
    "/history/2025-05-07 (6).jpg",
    "/history/2025-05-07 (7).jpg",
    "/history/2025-05-07 (8).jpg",
    "/history/2025-05-07 (9).jpg",
    "/history/2025-05-07 (10).jpg",
    "/history/2025-05-07 (11).webp",
    "/history/2025-05-07 (1).webp",
    "/history/2025-05-07.webp"
  ];

  // Auto-advance carousel
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentImageIndex((prevIndex) => 
        prevIndex === historyImages.length - 1 ? 0 : prevIndex + 1
      );
    }, 3000); // Change image every 3 seconds

    return () => clearInterval(interval);
  }, [historyImages.length]);

  const goToPrevious = () => {
    setCurrentImageIndex((prevIndex) => 
      prevIndex === 0 ? historyImages.length - 1 : prevIndex - 1
    );
  };

  const goToNext = () => {
    setCurrentImageIndex((prevIndex) => 
      prevIndex === historyImages.length - 1 ? 0 : prevIndex + 1
    );
  };

  const goToImage = (index: number) => {
    setCurrentImageIndex(index);
  };
  return (
    <div className="min-h-screen bg-white w-full">
      {/* Structured Data for SEO */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData),
        }}
      />
      <Header />

      {/* Hero Section */}
      <section className="relative min-h-[88vh] flex items-center overflow-hidden bg-white">
        {/* Subtle light-blue gradient wash */}
        <div className="absolute inset-0 bg-gradient-to-br from-[#E1F0E6] via-white to-[#FBE9E7]" />
        {/* Soft radial glow — top right */}
        <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-[#002D72] opacity-[0.07] rounded-full blur-3xl -translate-y-1/3 translate-x-1/4 pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-80 h-80 bg-[#1e3a8a] opacity-[0.04] rounded-full blur-3xl pointer-events-none" />
        {/* Dot-grid overlay */}
        <div
          className="absolute inset-0 opacity-[0.035] pointer-events-none"
          style={{ backgroundImage: 'radial-gradient(circle, #002D72 1px, transparent 1px)', backgroundSize: '32px 32px' }}
        />

        <div className="relative z-10 max-w-7xl mx-auto px-8 py-16 sm:py-20 w-full">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-12 items-center">

            {/* ── Left: copy ── */}
            <div className="space-y-7">

              <div className="inline-flex items-center gap-2 rounded-full bg-[#165b33] px-4 py-2 text-sm font-bold text-white">🎄 Christmas at Bettar · Since 1945</div>
              <p className="text-sm font-bold uppercase tracking-widest text-[#002D72]">Bettar Appliance Master</p>
              <h1 className="text-4xl sm:text-5xl md:text-6xl font-extrabold text-gray-900 leading-tight">
                Make Your Home<br />
                <span className="text-[#a51d2d]">Holiday Ready!</span>
              </h1>
              <p className="text-gray-600 text-base sm:text-lg max-w-xl leading-relaxed">
                Celebrate the season with appliances you can count on. Shop leading brands, arrange delivery, installation and old appliance haul-away, or schedule expert appliance repair.
              </p>

              {/* Trust badges */}
              <div className="flex flex-wrap gap-3">
                <span className="inline-flex items-center gap-1.5 bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-full text-sm">
                  <span className="text-amber-500 tracking-tight">★★★★★</span>
                  <span className="font-semibold text-gray-800">4.9</span>
                  <span className="text-gray-500">on Angi</span>
                </span>
                <span className="inline-flex items-center gap-1.5 bg-[#EEF4FF] border border-[#002D72]/15 px-3 py-1.5 rounded-full text-sm text-[#002D72] font-medium">
                  🏆 2025 Super Service Award
                </span>
              </div>

              {/* CTA buttons */}
              <div className="flex flex-wrap items-center gap-4">
                <Link
                  href="/appliances"
                  className="inline-flex items-center gap-2 bg-[#dc2626] hover:bg-[#b91c1c] text-white font-bold px-8 py-4 rounded-xl text-lg transition-all duration-200 shadow-lg shadow-red-500/25 hover:shadow-red-500/40 hover:-translate-y-0.5"
                >
                  Shop Appliances
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" /></svg>
                </Link>
                <a
                  href="/request-service"
                  className="inline-flex items-center gap-2 border-2 border-[#002D72] text-[#002D72] hover:bg-[#002D72] hover:text-white font-semibold px-6 py-4 rounded-xl text-lg transition-all duration-200 hover:-translate-y-0.5"
                >
                  Schedule Repair
                </a>
              </div>

              <div className="rounded-xl border border-[#d4af37] bg-[#fffaf0] p-4">
                <p className="font-bold text-[#165b33]">🎁 The Bettar Holiday Advantage</p>
                <div className="mt-2 grid grid-cols-2 gap-2 text-sm font-medium text-gray-800">
                  <span>🚚 Delivery</span><span>🔧 Installation</span><span>📦 Haul-away</span><span>🛠 After-sales support</span>
                </div>
              </div>
              {/* Diagnostic fee */}
              <DiagnosticFeeNotice className="max-w-xl" />

              <Link href="/showroom" className="inline-block font-semibold text-[#002D72] underline underline-offset-4">Plan your Kensington showroom visit →</Link>
              {/* Location + hours */}
              <div className="flex flex-wrap gap-x-6 gap-y-2 text-black-400 text-sm">
                <a
                  href="https://maps.app.goo.gl/jWiLxN1TavWfZNKK6"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1.5 hover:text-[#002D72] transition-colors"
                >
                  <svg className="w-4 h-4 text-[#002D72]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                  10503 Wheatley St, Kensington, MD 20895, United States
                </a>
                <span className="flex items-center gap-1.5">
                  <svg className="w-4 h-4 text-[#002D72]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                  Mon–Fri: 8 AM – 5 PM
                </span>
              </div>
            </div>

            {/* ── Right: hero appliances + floating elements ── */}
            <div className="relative flex justify-center lg:justify-end">
              {/* Soft blue glow behind hero image */}
              <div className="absolute inset-0 bg-gradient-to-tr from-[#002D72]/8 to-transparent rounded-3xl blur-2xl pointer-events-none" />

              {/* Appliance hero image — taller box = larger object-contain render */}
              <div className="relative w-full max-w-2xl lg:max-w-full h-[420px] sm:h-[460px] lg:h-[580px]">
                <Image
                  src="/appliancehero.png"
                  alt="Stainless steel refrigerator, range, dishwasher, washer and microwave"
                  fill
                  className="object-contain object-center lg:object-right drop-shadow-xl"
                  priority
                />
              </div>

              <svg aria-hidden="true" viewBox="0 0 180 250" className="absolute bottom-0 left-0 w-28 sm:w-40 lg:w-48 drop-shadow-lg pointer-events-none"><defs><radialGradient id="treeGold" cx=".3" cy=".25"><stop stopColor="#fff9d5"/><stop offset=".35" stopColor="#e9bd59"/><stop offset="1" stopColor="#9b6017"/></radialGradient><radialGradient id="treeRed" cx=".3" cy=".25"><stop stopColor="#ffb3a5"/><stop offset=".4" stopColor="#c72b36"/><stop offset="1" stopColor="#650d1d"/></radialGradient></defs><ellipse cx="90" cy="235" rx="77" ry="8" fill="#182b22" opacity=".12"/><rect x="84" y="190" width="12" height="38" rx="3" fill="#76513a"/><path d="M90 16 Q81 25 70.2 39" stroke="#143d29" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 16 Q82.5 25 73.5 41" stroke="#286044" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 16 Q84 25 76.8 43" stroke="#437c50" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 16 Q85.5 25 80.1 39" stroke="#204e35" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 16 Q87 25 83.4 41" stroke="#143d29" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 16 Q88.5 25 86.7 43" stroke="#286044" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 16 Q90 25 90 39" stroke="#437c50" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 16 Q91.5 25 93.3 41" stroke="#204e35" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 16 Q93 25 96.6 43" stroke="#143d29" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 16 Q94.5 25 99.9 39" stroke="#286044" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 16 Q96 25 103.2 41" stroke="#437c50" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 16 Q97.5 25 106.5 43" stroke="#204e35" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 16 Q99 25 109.8 39" stroke="#143d29" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 22.4 Q78.35 31.4 67.55 45.4" stroke="#286044" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 22.4 Q80.29166666666667 31.4 71.29166666666667 47.4" stroke="#437c50" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 22.4 Q82.23333333333333 31.4 75.03333333333333 49.4" stroke="#204e35" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 22.4 Q84.175 31.4 78.77499999999999 45.4" stroke="#143d29" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 22.4 Q86.11666666666666 31.4 82.51666666666667 47.4" stroke="#286044" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 22.4 Q88.05833333333334 31.4 86.25833333333334 49.4" stroke="#437c50" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 22.4 Q90 31.4 90 45.4" stroke="#204e35" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 22.4 Q91.94166666666666 31.4 93.74166666666666 47.4" stroke="#143d29" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 22.4 Q93.88333333333334 31.4 97.48333333333333 49.4" stroke="#286044" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 22.4 Q95.825 31.4 101.22500000000001 45.4" stroke="#437c50" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 22.4 Q97.76666666666667 31.4 104.96666666666667 47.4" stroke="#204e35" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 22.4 Q99.70833333333333 31.4 108.70833333333333 49.4" stroke="#143d29" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 22.4 Q101.65 31.4 112.45 45.4" stroke="#286044" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 28.799999999999997 Q75.7 37.8 64.9 51.8" stroke="#437c50" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 28.799999999999997 Q78.08333333333333 37.8 69.08333333333333 53.8" stroke="#204e35" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 28.799999999999997 Q80.46666666666667 37.8 73.26666666666667 55.8" stroke="#143d29" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 28.799999999999997 Q82.85 37.8 77.44999999999999 51.8" stroke="#286044" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 28.799999999999997 Q85.23333333333333 37.8 81.63333333333334 53.8" stroke="#437c50" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 28.799999999999997 Q87.61666666666666 37.8 85.81666666666666 55.8" stroke="#204e35" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 28.799999999999997 Q90 37.8 90 51.8" stroke="#143d29" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 28.799999999999997 Q92.38333333333334 37.8 94.18333333333334 53.8" stroke="#286044" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 28.799999999999997 Q94.76666666666667 37.8 98.36666666666666 55.8" stroke="#437c50" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 28.799999999999997 Q97.15 37.8 102.55000000000001 51.8" stroke="#204e35" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 28.799999999999997 Q99.53333333333333 37.8 106.73333333333333 53.8" stroke="#143d29" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 28.799999999999997 Q101.91666666666667 37.8 110.91666666666667 55.8" stroke="#286044" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 28.799999999999997 Q104.3 37.8 115.1 51.8" stroke="#437c50" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 35.2 Q73.05 44.2 62.25 58.2" stroke="#204e35" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 35.2 Q75.875 44.2 66.875 60.2" stroke="#143d29" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 35.2 Q78.7 44.2 71.5 62.2" stroke="#286044" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 35.2 Q81.525 44.2 76.125 58.2" stroke="#437c50" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 35.2 Q84.35 44.2 80.75 60.2" stroke="#204e35" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 35.2 Q87.175 44.2 85.375 62.2" stroke="#143d29" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 35.2 Q90 44.2 90 58.2" stroke="#286044" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 35.2 Q92.825 44.2 94.625 60.2" stroke="#437c50" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 35.2 Q95.65 44.2 99.25 62.2" stroke="#204e35" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 35.2 Q98.475 44.2 103.875 58.2" stroke="#143d29" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 35.2 Q101.3 44.2 108.5 60.2" stroke="#286044" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 35.2 Q104.125 44.2 113.125 62.2" stroke="#437c50" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 35.2 Q106.95 44.2 117.75 58.2" stroke="#204e35" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 41.6 Q70.4 50.6 59.60000000000001 64.6" stroke="#143d29" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 41.6 Q73.66666666666667 50.6 64.66666666666667 66.6" stroke="#286044" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 41.6 Q76.93333333333334 50.6 69.73333333333333 68.6" stroke="#437c50" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 41.6 Q80.2 50.6 74.8 64.6" stroke="#204e35" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 41.6 Q83.46666666666667 50.6 79.86666666666667 66.6" stroke="#143d29" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 41.6 Q86.73333333333333 50.6 84.93333333333334 68.6" stroke="#286044" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 41.6 Q90 50.6 90 64.6" stroke="#437c50" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 41.6 Q93.26666666666667 50.6 95.06666666666666 66.6" stroke="#204e35" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 41.6 Q96.53333333333333 50.6 100.13333333333333 68.6" stroke="#143d29" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 41.6 Q99.8 50.6 105.2 64.6" stroke="#286044" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 41.6 Q103.06666666666666 50.6 110.26666666666667 66.6" stroke="#437c50" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 41.6 Q106.33333333333333 50.6 115.33333333333333 68.6" stroke="#204e35" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 41.6 Q109.6 50.6 120.39999999999999 64.6" stroke="#143d29" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 48 Q67.75 57 56.95 71" stroke="#286044" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 48 Q71.45833333333333 57 62.45833333333333 73" stroke="#437c50" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 48 Q75.16666666666667 57 67.96666666666667 75" stroke="#204e35" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 48 Q78.875 57 73.475 71" stroke="#143d29" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 48 Q82.58333333333333 57 78.98333333333333 73" stroke="#286044" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 48 Q86.29166666666667 57 84.49166666666667 75" stroke="#437c50" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 48 Q90 57 90 71" stroke="#204e35" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 48 Q93.70833333333333 57 95.50833333333333 73" stroke="#143d29" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 48 Q97.41666666666667 57 101.01666666666667 75" stroke="#286044" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 48 Q101.125 57 106.525 71" stroke="#437c50" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 48 Q104.83333333333333 57 112.03333333333333 73" stroke="#204e35" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 48 Q108.54166666666667 57 117.54166666666667 75" stroke="#143d29" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 48 Q112.25 57 123.05 71" stroke="#286044" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 54.400000000000006 Q65.10000000000001 63.400000000000006 54.30000000000001 77.4" stroke="#437c50" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 54.400000000000006 Q69.25 63.400000000000006 60.25 79.4" stroke="#204e35" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 54.400000000000006 Q73.4 63.400000000000006 66.2 81.4" stroke="#143d29" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 54.400000000000006 Q77.55 63.400000000000006 72.14999999999999 77.4" stroke="#286044" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 54.400000000000006 Q81.7 63.400000000000006 78.10000000000001 79.4" stroke="#437c50" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 54.400000000000006 Q85.85 63.400000000000006 84.05 81.4" stroke="#204e35" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 54.400000000000006 Q90 63.400000000000006 90 77.4" stroke="#143d29" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 54.400000000000006 Q94.15 63.400000000000006 95.95 79.4" stroke="#286044" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 54.400000000000006 Q98.3 63.400000000000006 101.89999999999999 81.4" stroke="#437c50" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 54.400000000000006 Q102.45 63.400000000000006 107.85000000000001 77.4" stroke="#204e35" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 54.400000000000006 Q106.6 63.400000000000006 113.8 79.4" stroke="#143d29" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 54.400000000000006 Q110.75 63.400000000000006 119.75 81.4" stroke="#286044" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 54.400000000000006 Q114.89999999999999 63.400000000000006 125.69999999999999 77.4" stroke="#437c50" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 60.80000000000001 Q62.45 69.80000000000001 51.650000000000006 83.80000000000001" stroke="#204e35" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 60.80000000000001 Q67.04166666666667 69.80000000000001 58.04166666666667 85.80000000000001" stroke="#143d29" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 60.80000000000001 Q71.63333333333333 69.80000000000001 64.43333333333332 87.80000000000001" stroke="#286044" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 60.80000000000001 Q76.225 69.80000000000001 70.82499999999999 83.80000000000001" stroke="#437c50" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 60.80000000000001 Q80.81666666666666 69.80000000000001 77.21666666666667 85.80000000000001" stroke="#204e35" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 60.80000000000001 Q85.40833333333333 69.80000000000001 83.60833333333333 87.80000000000001" stroke="#143d29" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 60.80000000000001 Q90 69.80000000000001 90 83.80000000000001" stroke="#286044" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 60.80000000000001 Q94.59166666666667 69.80000000000001 96.39166666666667 85.80000000000001" stroke="#437c50" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 60.80000000000001 Q99.18333333333334 69.80000000000001 102.78333333333333 87.80000000000001" stroke="#204e35" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 60.80000000000001 Q103.775 69.80000000000001 109.17500000000001 83.80000000000001" stroke="#143d29" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 60.80000000000001 Q108.36666666666667 69.80000000000001 115.56666666666668 85.80000000000001" stroke="#286044" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 60.80000000000001 Q112.95833333333333 69.80000000000001 121.95833333333333 87.80000000000001" stroke="#437c50" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 60.80000000000001 Q117.55 69.80000000000001 128.35 83.80000000000001" stroke="#204e35" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 67.2 Q59.8 76.2 49 90.2" stroke="#143d29" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 67.2 Q64.83333333333333 76.2 55.83333333333333 92.2" stroke="#286044" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 67.2 Q69.86666666666667 76.2 62.66666666666667 94.2" stroke="#437c50" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 67.2 Q74.9 76.2 69.5 90.2" stroke="#204e35" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 67.2 Q79.93333333333334 76.2 76.33333333333334 92.2" stroke="#143d29" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 67.2 Q84.96666666666667 76.2 83.16666666666667 94.2" stroke="#286044" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 67.2 Q90 76.2 90 90.2" stroke="#437c50" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 67.2 Q95.03333333333333 76.2 96.83333333333333 92.2" stroke="#204e35" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 67.2 Q100.06666666666666 76.2 103.66666666666666 94.2" stroke="#143d29" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 67.2 Q105.1 76.2 110.5 90.2" stroke="#286044" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 67.2 Q110.13333333333333 76.2 117.33333333333333 92.2" stroke="#437c50" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 67.2 Q115.16666666666667 76.2 124.16666666666667 94.2" stroke="#204e35" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 67.2 Q120.2 76.2 131 90.2" stroke="#143d29" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 73.6 Q57.150000000000006 82.6 46.35000000000001 96.6" stroke="#286044" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 73.6 Q62.625 82.6 53.625 98.6" stroke="#437c50" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 73.6 Q68.10000000000001 82.6 60.900000000000006 100.6" stroke="#204e35" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 73.6 Q73.575 82.6 68.175 96.6" stroke="#143d29" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 73.6 Q79.05 82.6 75.45 98.6" stroke="#286044" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 73.6 Q84.525 82.6 82.72500000000001 100.6" stroke="#437c50" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 73.6 Q90 82.6 90 96.6" stroke="#204e35" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 73.6 Q95.475 82.6 97.27499999999999 98.6" stroke="#143d29" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 73.6 Q100.95 82.6 104.55 100.6" stroke="#286044" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 73.6 Q106.425 82.6 111.825 96.6" stroke="#437c50" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 73.6 Q111.89999999999999 82.6 119.1 98.6" stroke="#204e35" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 73.6 Q117.375 82.6 126.375 100.6" stroke="#143d29" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 73.6 Q122.85 82.6 133.65 96.6" stroke="#286044" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 80 Q54.5 89 43.7 103" stroke="#437c50" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 80 Q60.41666666666667 89 51.41666666666667 105" stroke="#204e35" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 80 Q66.33333333333333 89 59.133333333333326 107" stroke="#143d29" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 80 Q72.25 89 66.85 103" stroke="#286044" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 80 Q78.16666666666667 89 74.56666666666668 105" stroke="#437c50" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 80 Q84.08333333333333 89 82.28333333333333 107" stroke="#204e35" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 80 Q90 89 90 103" stroke="#143d29" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 80 Q95.91666666666667 89 97.71666666666667 105" stroke="#286044" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 80 Q101.83333333333333 89 105.43333333333332 107" stroke="#437c50" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 80 Q107.75 89 113.15 103" stroke="#204e35" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 80 Q113.66666666666667 89 120.86666666666667 105" stroke="#143d29" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 80 Q119.58333333333333 89 128.58333333333331 107" stroke="#286044" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 80 Q125.5 89 136.3 103" stroke="#437c50" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 86.4 Q51.85 95.4 41.05 109.4" stroke="#204e35" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 86.4 Q58.20833333333333 95.4 49.20833333333333 111.4" stroke="#143d29" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 86.4 Q64.56666666666666 95.4 57.36666666666666 113.4" stroke="#286044" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 86.4 Q70.925 95.4 65.52499999999999 109.4" stroke="#437c50" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 86.4 Q77.28333333333333 95.4 73.68333333333334 111.4" stroke="#204e35" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 86.4 Q83.64166666666667 95.4 81.84166666666667 113.4" stroke="#143d29" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 86.4 Q90 95.4 90 109.4" stroke="#286044" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 86.4 Q96.35833333333333 95.4 98.15833333333333 111.4" stroke="#437c50" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 86.4 Q102.71666666666667 95.4 106.31666666666666 113.4" stroke="#204e35" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 86.4 Q109.075 95.4 114.47500000000001 109.4" stroke="#143d29" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 86.4 Q115.43333333333334 95.4 122.63333333333334 111.4" stroke="#286044" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 86.4 Q121.79166666666667 95.4 130.79166666666669 113.4" stroke="#437c50" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 86.4 Q128.15 95.4 138.95000000000002 109.4" stroke="#204e35" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 92.80000000000001 Q49.2 101.80000000000001 38.400000000000006 115.80000000000001" stroke="#143d29" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 92.80000000000001 Q56 101.80000000000001 47 117.80000000000001" stroke="#286044" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 92.80000000000001 Q62.8 101.80000000000001 55.599999999999994 119.80000000000001" stroke="#437c50" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 92.80000000000001 Q69.6 101.80000000000001 64.19999999999999 115.80000000000001" stroke="#204e35" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 92.80000000000001 Q76.4 101.80000000000001 72.80000000000001 117.80000000000001" stroke="#143d29" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 92.80000000000001 Q83.2 101.80000000000001 81.4 119.80000000000001" stroke="#286044" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 92.80000000000001 Q90 101.80000000000001 90 115.80000000000001" stroke="#437c50" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 92.80000000000001 Q96.8 101.80000000000001 98.6 117.80000000000001" stroke="#204e35" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 92.80000000000001 Q103.6 101.80000000000001 107.19999999999999 119.80000000000001" stroke="#143d29" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 92.80000000000001 Q110.4 101.80000000000001 115.80000000000001 115.80000000000001" stroke="#286044" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 92.80000000000001 Q117.2 101.80000000000001 124.4 117.80000000000001" stroke="#437c50" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 92.80000000000001 Q124 101.80000000000001 133 119.80000000000001" stroke="#204e35" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 92.80000000000001 Q130.8 101.80000000000001 141.60000000000002 115.80000000000001" stroke="#143d29" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 99.2 Q46.550000000000004 108.2 35.75 122.2" stroke="#286044" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 99.2 Q53.79166666666667 108.2 44.79166666666667 124.2" stroke="#437c50" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 99.2 Q61.03333333333333 108.2 53.83333333333333 126.2" stroke="#204e35" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 99.2 Q68.275 108.2 62.87500000000001 122.2" stroke="#143d29" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 99.2 Q75.51666666666667 108.2 71.91666666666667 124.2" stroke="#286044" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 99.2 Q82.75833333333334 108.2 80.95833333333334 126.2" stroke="#437c50" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 99.2 Q90 108.2 90 122.2" stroke="#204e35" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 99.2 Q97.24166666666666 108.2 99.04166666666666 124.2" stroke="#143d29" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 99.2 Q104.48333333333333 108.2 108.08333333333333 126.2" stroke="#286044" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 99.2 Q111.725 108.2 117.125 122.2" stroke="#437c50" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 99.2 Q118.96666666666667 108.2 126.16666666666667 124.2" stroke="#204e35" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 99.2 Q126.20833333333333 108.2 135.20833333333331 126.2" stroke="#143d29" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 99.2 Q133.45 108.2 144.25 122.2" stroke="#286044" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 105.60000000000001 Q43.9 114.60000000000001 33.099999999999994 128.60000000000002" stroke="#437c50" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 105.60000000000001 Q51.583333333333336 114.60000000000001 42.583333333333336 130.60000000000002" stroke="#204e35" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 105.60000000000001 Q59.266666666666666 114.60000000000001 52.06666666666666 132.60000000000002" stroke="#143d29" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 105.60000000000001 Q66.95 114.60000000000001 61.550000000000004 128.60000000000002" stroke="#286044" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 105.60000000000001 Q74.63333333333333 114.60000000000001 71.03333333333333 130.60000000000002" stroke="#437c50" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 105.60000000000001 Q82.31666666666666 114.60000000000001 80.51666666666667 132.60000000000002" stroke="#204e35" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 105.60000000000001 Q90 114.60000000000001 90 128.60000000000002" stroke="#143d29" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 105.60000000000001 Q97.68333333333334 114.60000000000001 99.48333333333333 130.60000000000002" stroke="#286044" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 105.60000000000001 Q105.36666666666667 114.60000000000001 108.96666666666667 132.60000000000002" stroke="#437c50" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 105.60000000000001 Q113.05 114.60000000000001 118.45 128.60000000000002" stroke="#204e35" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 105.60000000000001 Q120.73333333333333 114.60000000000001 127.93333333333334 130.60000000000002" stroke="#143d29" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 105.60000000000001 Q128.41666666666666 114.60000000000001 137.41666666666666 132.60000000000002" stroke="#286044" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 105.60000000000001 Q136.1 114.60000000000001 146.9 128.60000000000002" stroke="#437c50" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 112 Q41.25 121 30.45 135" stroke="#204e35" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 112 Q49.375 121 40.375 137" stroke="#143d29" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 112 Q57.5 121 50.3 139" stroke="#286044" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 112 Q65.625 121 60.225 135" stroke="#437c50" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 112 Q73.75 121 70.15 137" stroke="#204e35" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 112 Q81.875 121 80.075 139" stroke="#143d29" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 112 Q90 121 90 135" stroke="#286044" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 112 Q98.125 121 99.925 137" stroke="#437c50" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 112 Q106.25 121 109.85 139" stroke="#204e35" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 112 Q114.375 121 119.775 135" stroke="#143d29" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 112 Q122.5 121 129.7 137" stroke="#286044" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 112 Q130.625 121 139.625 139" stroke="#437c50" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 112 Q138.75 121 149.55 135" stroke="#204e35" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 118.4 Q38.6 127.4 27.8 141.4" stroke="#143d29" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 118.4 Q47.166666666666664 127.4 38.166666666666664 143.4" stroke="#286044" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 118.4 Q55.733333333333334 127.4 48.53333333333333 145.4" stroke="#437c50" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 118.4 Q64.3 127.4 58.9 141.4" stroke="#204e35" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 118.4 Q72.86666666666667 127.4 69.26666666666668 143.4" stroke="#143d29" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 118.4 Q81.43333333333334 127.4 79.63333333333334 145.4" stroke="#286044" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 118.4 Q90 127.4 90 141.4" stroke="#437c50" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 118.4 Q98.56666666666666 127.4 100.36666666666666 143.4" stroke="#204e35" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 118.4 Q107.13333333333333 127.4 110.73333333333332 145.4" stroke="#143d29" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 118.4 Q115.7 127.4 121.10000000000001 141.4" stroke="#286044" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 118.4 Q124.26666666666667 127.4 131.46666666666667 143.4" stroke="#437c50" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 118.4 Q132.83333333333334 127.4 141.83333333333334 145.4" stroke="#204e35" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 118.4 Q141.4 127.4 152.20000000000002 141.4" stroke="#143d29" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 124.80000000000001 Q35.95000000000001 133.8 25.15000000000001 147.8" stroke="#286044" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 124.80000000000001 Q44.958333333333336 133.8 35.958333333333336 149.8" stroke="#437c50" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 124.80000000000001 Q53.96666666666667 133.8 46.766666666666666 151.8" stroke="#204e35" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 124.80000000000001 Q62.97500000000001 133.8 57.57500000000001 147.8" stroke="#143d29" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 124.80000000000001 Q71.98333333333333 133.8 68.38333333333334 149.8" stroke="#286044" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 124.80000000000001 Q80.99166666666667 133.8 79.19166666666668 151.8" stroke="#437c50" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 124.80000000000001 Q90 133.8 90 147.8" stroke="#204e35" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 124.80000000000001 Q99.00833333333333 133.8 100.80833333333332 149.8" stroke="#143d29" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 124.80000000000001 Q108.01666666666667 133.8 111.61666666666666 151.8" stroke="#286044" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 124.80000000000001 Q117.02499999999999 133.8 122.425 147.8" stroke="#437c50" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 124.80000000000001 Q126.03333333333333 133.8 133.23333333333332 149.8" stroke="#204e35" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 124.80000000000001 Q135.04166666666666 133.8 144.04166666666666 151.8" stroke="#143d29" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 124.80000000000001 Q144.04999999999998 133.8 154.85 147.8" stroke="#286044" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 131.2 Q33.300000000000004 140.2 22.500000000000004 154.2" stroke="#437c50" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 131.2 Q42.75 140.2 33.75 156.2" stroke="#204e35" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 131.2 Q52.2 140.2 45 158.2" stroke="#143d29" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 131.2 Q61.650000000000006 140.2 56.25000000000001 154.2" stroke="#286044" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 131.2 Q71.1 140.2 67.5 156.2" stroke="#437c50" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 131.2 Q80.55 140.2 78.75 158.2" stroke="#204e35" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 131.2 Q90 140.2 90 154.2" stroke="#143d29" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 131.2 Q99.45 140.2 101.25 156.2" stroke="#286044" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 131.2 Q108.9 140.2 112.5 158.2" stroke="#437c50" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 131.2 Q118.35 140.2 123.75 154.2" stroke="#204e35" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 131.2 Q127.8 140.2 135 156.2" stroke="#143d29" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 131.2 Q137.25 140.2 146.25 158.2" stroke="#286044" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 131.2 Q146.7 140.2 157.5 154.2" stroke="#437c50" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 137.60000000000002 Q30.65 146.60000000000002 19.849999999999998 160.60000000000002" stroke="#204e35" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 137.60000000000002 Q40.541666666666664 146.60000000000002 31.541666666666664 162.60000000000002" stroke="#143d29" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 137.60000000000002 Q50.43333333333333 146.60000000000002 43.23333333333333 164.60000000000002" stroke="#286044" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 137.60000000000002 Q60.325 146.60000000000002 54.925000000000004 160.60000000000002" stroke="#437c50" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 137.60000000000002 Q70.21666666666667 146.60000000000002 66.61666666666667 162.60000000000002" stroke="#204e35" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 137.60000000000002 Q80.10833333333333 146.60000000000002 78.30833333333334 164.60000000000002" stroke="#143d29" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 137.60000000000002 Q90 146.60000000000002 90 160.60000000000002" stroke="#286044" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 137.60000000000002 Q99.89166666666667 146.60000000000002 101.69166666666666 162.60000000000002" stroke="#437c50" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 137.60000000000002 Q109.78333333333333 146.60000000000002 113.38333333333333 164.60000000000002" stroke="#204e35" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 137.60000000000002 Q119.675 146.60000000000002 125.075 160.60000000000002" stroke="#143d29" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 137.60000000000002 Q129.56666666666666 146.60000000000002 136.76666666666665 162.60000000000002" stroke="#286044" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 137.60000000000002 Q139.45833333333334 146.60000000000002 148.45833333333334 164.60000000000002" stroke="#437c50" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 137.60000000000002 Q149.35 146.60000000000002 160.15 160.60000000000002" stroke="#204e35" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 144 Q28 153 17.2 167" stroke="#143d29" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 144 Q38.333333333333336 153 29.333333333333336 169" stroke="#286044" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 144 Q48.666666666666664 153 41.46666666666666 171" stroke="#437c50" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 144 Q59 153 53.6 167" stroke="#204e35" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 144 Q69.33333333333333 153 65.73333333333333 169" stroke="#143d29" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 144 Q79.66666666666667 153 77.86666666666667 171" stroke="#286044" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 144 Q90 153 90 167" stroke="#437c50" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 144 Q100.33333333333333 153 102.13333333333333 169" stroke="#204e35" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 144 Q110.66666666666667 153 114.26666666666667 171" stroke="#143d29" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 144 Q121 153 126.4 167" stroke="#286044" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 144 Q131.33333333333334 153 138.53333333333333 169" stroke="#437c50" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 144 Q141.66666666666666 153 150.66666666666666 171" stroke="#204e35" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 144 Q152 153 162.8 167" stroke="#143d29" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 150.4 Q25.349999999999994 159.4 14.549999999999994 173.4" stroke="#286044" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 150.4 Q36.125 159.4 27.125 175.4" stroke="#437c50" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 150.4 Q46.9 159.4 39.699999999999996 177.4" stroke="#204e35" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 150.4 Q57.675 159.4 52.275 173.4" stroke="#143d29" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 150.4 Q68.45 159.4 64.85000000000001 175.4" stroke="#286044" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 150.4 Q79.225 159.4 77.425 177.4" stroke="#437c50" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 150.4 Q90 159.4 90 173.4" stroke="#204e35" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 150.4 Q100.775 159.4 102.575 175.4" stroke="#143d29" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 150.4 Q111.55 159.4 115.14999999999999 177.4" stroke="#286044" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 150.4 Q122.325 159.4 127.72500000000001 173.4" stroke="#437c50" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 150.4 Q133.1 159.4 140.29999999999998 175.4" stroke="#204e35" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 150.4 Q143.875 159.4 152.875 177.4" stroke="#143d29" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 150.4 Q154.65 159.4 165.45000000000002 173.4" stroke="#286044" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 156.8 Q22.700000000000003 165.8 11.900000000000002 179.8" stroke="#437c50" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 156.8 Q33.916666666666664 165.8 24.916666666666664 181.8" stroke="#204e35" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 156.8 Q45.13333333333333 165.8 37.93333333333333 183.8" stroke="#143d29" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 156.8 Q56.35 165.8 50.95 179.8" stroke="#286044" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 156.8 Q67.56666666666666 165.8 63.96666666666666 181.8" stroke="#437c50" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 156.8 Q78.78333333333333 165.8 76.98333333333333 183.8" stroke="#204e35" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 156.8 Q90 165.8 90 179.8" stroke="#143d29" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 156.8 Q101.21666666666667 165.8 103.01666666666667 181.8" stroke="#286044" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 156.8 Q112.43333333333334 165.8 116.03333333333333 183.8" stroke="#437c50" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 156.8 Q123.65 165.8 129.05 179.8" stroke="#204e35" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 156.8 Q134.86666666666667 165.8 142.06666666666666 181.8" stroke="#143d29" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 156.8 Q146.08333333333334 165.8 155.08333333333334 183.8" stroke="#286044" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 156.8 Q157.3 165.8 168.10000000000002 179.8" stroke="#437c50" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 163.20000000000002 Q20.05000000000001 172.20000000000002 9.25000000000001 186.20000000000002" stroke="#204e35" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 163.20000000000002 Q31.708333333333343 172.20000000000002 22.708333333333343 188.20000000000002" stroke="#143d29" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 163.20000000000002 Q43.366666666666674 172.20000000000002 36.16666666666667 190.20000000000002" stroke="#286044" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 163.20000000000002 Q55.025000000000006 172.20000000000002 49.62500000000001 186.20000000000002" stroke="#437c50" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 163.20000000000002 Q66.68333333333334 172.20000000000002 63.083333333333336 188.20000000000002" stroke="#204e35" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 163.20000000000002 Q78.34166666666667 172.20000000000002 76.54166666666667 190.20000000000002" stroke="#143d29" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 163.20000000000002 Q90 172.20000000000002 90 186.20000000000002" stroke="#286044" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 163.20000000000002 Q101.65833333333333 172.20000000000002 103.45833333333333 188.20000000000002" stroke="#437c50" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 163.20000000000002 Q113.31666666666666 172.20000000000002 116.91666666666666 190.20000000000002" stroke="#204e35" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 163.20000000000002 Q124.975 172.20000000000002 130.375 186.20000000000002" stroke="#143d29" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 163.20000000000002 Q136.63333333333333 172.20000000000002 143.83333333333331 188.20000000000002" stroke="#286044" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 163.20000000000002 Q148.29166666666666 172.20000000000002 157.29166666666666 190.20000000000002" stroke="#437c50" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 163.20000000000002 Q159.95 172.20000000000002 170.75 186.20000000000002" stroke="#204e35" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 169.60000000000002 Q17.400000000000006 178.60000000000002 6.600000000000005 192.60000000000002" stroke="#143d29" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 169.60000000000002 Q29.5 178.60000000000002 20.5 194.60000000000002" stroke="#286044" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 169.60000000000002 Q41.6 178.60000000000002 34.4 196.60000000000002" stroke="#437c50" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 169.60000000000002 Q53.7 178.60000000000002 48.300000000000004 192.60000000000002" stroke="#204e35" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 169.60000000000002 Q65.8 178.60000000000002 62.199999999999996 194.60000000000002" stroke="#143d29" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 169.60000000000002 Q77.9 178.60000000000002 76.10000000000001 196.60000000000002" stroke="#286044" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 169.60000000000002 Q90 178.60000000000002 90 192.60000000000002" stroke="#437c50" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 169.60000000000002 Q102.1 178.60000000000002 103.89999999999999 194.60000000000002" stroke="#204e35" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 169.60000000000002 Q114.2 178.60000000000002 117.8 196.60000000000002" stroke="#143d29" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 169.60000000000002 Q126.3 178.60000000000002 131.7 192.60000000000002" stroke="#286044" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 169.60000000000002 Q138.4 178.60000000000002 145.6 194.60000000000002" stroke="#437c50" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 169.60000000000002 Q150.5 178.60000000000002 159.5 196.60000000000002" stroke="#204e35" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 169.60000000000002 Q162.6 178.60000000000002 173.4 192.60000000000002" stroke="#143d29" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 176 Q14.75 185 3.9499999999999993 199" stroke="#286044" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 176 Q27.291666666666664 185 18.291666666666664 201" stroke="#437c50" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 176 Q39.833333333333336 185 32.63333333333333 203" stroke="#204e35" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 176 Q52.375 185 46.975 199" stroke="#143d29" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 176 Q64.91666666666667 185 61.31666666666667 201" stroke="#286044" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 176 Q77.45833333333333 185 75.65833333333333 203" stroke="#437c50" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 176 Q90 185 90 199" stroke="#204e35" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 176 Q102.54166666666667 185 104.34166666666667 201" stroke="#143d29" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 176 Q115.08333333333333 185 118.68333333333332 203" stroke="#286044" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 176 Q127.625 185 133.025 199" stroke="#437c50" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 176 Q140.16666666666666 185 147.36666666666665 201" stroke="#204e35" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 176 Q152.70833333333334 185 161.70833333333334 203" stroke="#143d29" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 176 Q165.25 185 176.05 199" stroke="#286044" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 182.4 Q12.100000000000009 191.4 1.3000000000000078 205.4" stroke="#437c50" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 182.4 Q25.083333333333343 191.4 16.083333333333343 207.4" stroke="#204e35" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 182.4 Q38.06666666666667 191.4 30.86666666666667 209.4" stroke="#143d29" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 182.4 Q51.050000000000004 191.4 45.650000000000006 205.4" stroke="#286044" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 182.4 Q64.03333333333333 191.4 60.43333333333333 207.4" stroke="#437c50" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 182.4 Q77.01666666666667 191.4 75.21666666666667 209.4" stroke="#204e35" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 182.4 Q90 191.4 90 205.4" stroke="#143d29" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 182.4 Q102.98333333333333 191.4 104.78333333333333 207.4" stroke="#286044" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 182.4 Q115.96666666666667 191.4 119.56666666666666 209.4" stroke="#437c50" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 182.4 Q128.95 191.4 134.35 205.4" stroke="#204e35" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 182.4 Q141.93333333333334 191.4 149.13333333333333 207.4" stroke="#143d29" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 182.4 Q154.91666666666666 191.4 163.91666666666666 209.4" stroke="#286044" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 182.4 Q167.89999999999998 191.4 178.7 205.4" stroke="#437c50" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 188.8 Q9.450000000000003 197.8 -1.3499999999999979 211.8" stroke="#204e35" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 188.8 Q22.875 197.8 13.875 213.8" stroke="#143d29" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 188.8 Q36.300000000000004 197.8 29.100000000000005 215.8" stroke="#286044" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 188.8 Q49.725 197.8 44.325 211.8" stroke="#437c50" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 188.8 Q63.150000000000006 197.8 59.550000000000004 213.8" stroke="#204e35" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 188.8 Q76.575 197.8 74.775 215.8" stroke="#143d29" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 188.8 Q90 197.8 90 211.8" stroke="#286044" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 188.8 Q103.425 197.8 105.225 213.8" stroke="#437c50" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 188.8 Q116.85 197.8 120.44999999999999 215.8" stroke="#204e35" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 188.8 Q130.275 197.8 135.675 211.8" stroke="#143d29" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 188.8 Q143.7 197.8 150.89999999999998 213.8" stroke="#286044" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 188.8 Q157.125 197.8 166.125 215.8" stroke="#437c50" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 188.8 Q170.55 197.8 181.35000000000002 211.8" stroke="#204e35" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 195.20000000000002 Q6.799999999999997 204.20000000000002 -4.0000000000000036 218.20000000000002" stroke="#143d29" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 195.20000000000002 Q20.66666666666667 204.20000000000002 11.666666666666671 220.20000000000002" stroke="#286044" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 195.20000000000002 Q34.53333333333333 204.20000000000002 27.333333333333332 222.20000000000002" stroke="#437c50" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 195.20000000000002 Q48.4 204.20000000000002 43 218.20000000000002" stroke="#204e35" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 195.20000000000002 Q62.266666666666666 204.20000000000002 58.666666666666664 220.20000000000002" stroke="#143d29" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 195.20000000000002 Q76.13333333333333 204.20000000000002 74.33333333333333 222.20000000000002" stroke="#286044" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 195.20000000000002 Q90 204.20000000000002 90 218.20000000000002" stroke="#437c50" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 195.20000000000002 Q103.86666666666667 204.20000000000002 105.66666666666667 220.20000000000002" stroke="#204e35" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 195.20000000000002 Q117.73333333333333 204.20000000000002 121.33333333333333 222.20000000000002" stroke="#143d29" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 195.20000000000002 Q131.6 204.20000000000002 137 218.20000000000002" stroke="#286044" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M90 195.20000000000002 Q145.46666666666667 204.20000000000002 152.66666666666666 220.20000000000002" stroke="#437c50" strokeWidth="3.0999999999999996" strokeLinecap="round" fill="none"/><path d="M90 195.20000000000002 Q159.33333333333331 204.20000000000002 168.33333333333331 222.20000000000002" stroke="#204e35" strokeWidth="3.8" strokeLinecap="round" fill="none"/><path d="M90 195.20000000000002 Q173.2 204.20000000000002 184 218.20000000000002" stroke="#143d29" strokeWidth="2.4" strokeLinecap="round" fill="none"/><path d="M62 74 Q88 95 117 89 M42 125 Q90 153 137 142 M22 181 Q90 214 158 192" stroke="#d9b66a" strokeWidth="2" fill="none" opacity=".8"/><circle cx="90" cy="52" r="5" fill="url(#treeRed)"/><circle cx="98.45612355731986" cy="57.1" r="3.2" fill="url(#treeGold)"/><circle cx="75.54764385500962" cy="62.2" r="3.2" fill="url(#treeRed)"/><circle cx="103.09313874991948" cy="67.3" r="5" fill="url(#treeGold)"/><circle cx="86.777395122312" cy="72.4" r="3.2" fill="url(#treeRed)"/><circle cx="79.01366950394109" cy="77.5" r="3.2" fill="url(#treeGold)"/><circle cx="111.69253629240298" cy="82.6" r="5" fill="url(#treeRed)"/><circle cx="68.29632332783147" cy="87.69999999999999" r="3.2" fill="url(#treeGold)"/><circle cx="99.07793334785568" cy="92.8" r="3.2" fill="url(#treeRed)"/><circle cx="100.8393327282417" cy="97.9" r="5" fill="url(#treeGold)"/><circle cx="62.4523062277585" cy="103" r="3.2" fill="url(#treeRed)"/><circle cx="120.92742562741381" cy="108.1" r="3.2" fill="url(#treeGold)"/><circle cx="72.7394516234944" cy="113.19999999999999" r="5" fill="url(#treeRed)"/><circle cx="82.20399281625353" cy="118.3" r="3.2" fill="url(#treeGold)"/><circle cx="121.38259778370673" cy="123.39999999999999" r="3.2" fill="url(#treeRed)"/><circle cx="49.96684658076863" cy="128.5" r="5" fill="url(#treeGold)"/><circle cx="117.31395622714692" cy="133.6" r="3.2" fill="url(#treeRed)"/><circle cx="91.80446111066506" cy="138.7" r="3.2" fill="url(#treeGold)"/><circle cx="57.340080347322825" cy="143.8" r="5" fill="url(#treeRed)"/><circle cx="138.26785128489016" cy="148.89999999999998" r="3.2" fill="url(#treeGold)"/><circle cx="51.349107988806324" cy="154" r="3.2" fill="url(#treeRed)"/><circle cx="97.01393539364022" cy="159.1" r="5" fill="url(#treeGold)"/><circle cx="120.96954689490599" cy="164.2" r="3.2" fill="url(#treeRed)"/><circle cx="35.10568516945793" cy="169.3" r="3.2" fill="url(#treeGold)"/><circle cx="140.57986026780742" cy="174.39999999999998" r="5" fill="url(#treeRed)"/><circle cx="71.63363602548594" cy="179.5" r="3.2" fill="url(#treeGold)"/><circle cx="63.94749591051513" cy="184.6" r="3.2" fill="url(#treeRed)"/><circle cx="149.22857386414813" cy="189.7" r="5" fill="url(#treeGold)"/><circle cx="27.663144234921603" cy="194.79999999999998" r="3.2" fill="url(#treeRed)"/><circle cx="121.79822242043319" cy="199.89999999999998" r="3.2" fill="url(#treeGold)"/><path d="M90 4 94 15 106 15 96 23 100 35 90 28 80 35 84 23 74 15 86 15Z" fill="url(#treeGold)"/><rect x="19" y="214" width="39" height="25" rx="2" fill="url(#treeRed)"/><path d="M38 214v25M19 225h39" stroke="#e8c66a" strokeWidth="4"/><rect x="119" y="218" width="42" height="21" rx="2" fill="#123b70"/><path d="M140 218v21M119 227h42" stroke="#e8c66a" strokeWidth="4"/></svg>
              {/* ── Floating: Rating badges (top right) ── */}
              <div className="absolute top-4 right-0 sm:right-2 flex flex-col gap-2">
                {/* Google */}
                <div className="bg-[#002D72] border border-gray-200 rounded-2xl px-8 py-3 shadow-md">
                  <div className="flex items-center gap-1.5 mb-0.5">
                    <svg className="w-3.5 h-3.5 flex-shrink-0" viewBox="0 0 24 24" fill="none">
                      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" fill="#FBBC05"/>
                      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
                    </svg>
                    <span className="text-amber-500 text-sm font-bold tracking-tight">★★★★★</span>
                  </div>
                  <div className="text-white text-xs font-semibold">Local appliance sales &amp; service</div>
                  <div className="text-white text-[10px] mt-0.5">Kensington · Since 1945</div>
                </div>
              </div>
            </div>
          </div>

          {/* Scroll nudge */}
          <div className="flex justify-center mt-12">
            <a
              href="#stats"
              className="flex flex-col items-center gap-1 text-gray-400 hover:text-[#002D72] transition-colors"
              aria-label="Scroll down"
            >
              <span className="text-[10px] font-semibold tracking-widest uppercase">Scroll</span>
              <svg className="w-5 h-5 animate-bounce" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </a>
          </div>
        </div>
      </section>

      <section id="stats" className="relative z-30 bg-[#002D72] text-white">
        <div className="max-w-7xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-6 px-6 py-8 text-center">
          {['Local since 1945', 'Sales + service', 'Delivery & installation', 'Kensington showroom'].map((benefit) => (
            <p key={benefit} className="text-sm sm:text-base font-bold">{benefit}</p>
          ))}
        </div>
      </section>

      <CustomerPaths />
      <section className="max-w-7xl mx-auto px-6 py-10">
        <h2 className="text-2xl font-bold text-gray-900">Major appliance brands we sell</h2>
        <ul className="mt-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3" aria-label="Appliance brands we sell">
          {[
            { name: "Whirlpool", logo: "/appliance-logos/Whirlpool_Corporation_Logo.png" },
            { name: "Maytag", logo: "/appliance-logos/Maytag-Logo.png" },
            { name: "KitchenAid", logo: "/appliance-logos/Kitchenaid_logo.svg.png" },
            { name: "GE Appliances", logo: "/appliance-logos/GE_Appliances_logo.svg.png" },
            // TODO: add the official Speed Queen logo to /public/appliance-logos and set its path here.
            { name: "Speed Queen", logo: null },
            { name: "Samsung", logo: "/appliance-logos/samsung.jpg" },
          ].map((brand) => (
            <li key={brand.name} className="h-20 flex items-center justify-center rounded-xl border border-gray-200 bg-white p-3">
              {brand.logo ? (
                <Image src={brand.logo} alt={brand.name} width={140} height={56} className="max-h-12 w-auto object-contain" />
              ) : (
                <span className="text-lg font-bold text-[#002D72]">{brand.name}</span>
              )}
            </li>
          ))}
        </ul>
        <p className="mt-3 text-gray-600">Shopping for your home or replacing appliances across several properties? Ask us about models, availability, delivery and installation.</p>
        <Link href="/appliances" className="mt-4 inline-block font-bold text-[#002D72] underline underline-offset-4">Shop appliances</Link>
        <div className="mt-8 rounded-2xl bg-[#EEF4FF] p-6 sm:p-8">
          <h2 className="text-2xl font-bold text-gray-900">Property managers: one call to repair or replace</h2>
          <p className="mt-3 text-gray-600 max-w-3xl">Keep appliance problems moving toward a solution. Bettar can diagnose, repair or quote a replacement, coordinate access, deliver, install and remove the old appliance.</p>
          <Link href="/partnerships" className="mt-4 inline-block font-bold text-[#002D72] underline underline-offset-4">Start with one property or one appliance problem</Link>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-6 pb-12"><div className="grid gap-6 md:grid-cols-2"><Link href="/commercial-institutional" className="rounded-2xl border border-[#002D72]/20 p-7 hover:bg-[#EEF4FF]"><h2 className="text-2xl font-bold text-[#002D72]">Commercial &amp; institutional supply</h2><p className="mt-3 text-gray-600">Have an appliance requirement or RFQ? Ask about quantities, delivery, installation and ongoing service.</p><p className="mt-4 font-semibold text-[#002D72]">Explore project support →</p></Link><Link href="/commercial-laundry" className="rounded-2xl border border-[#002D72]/20 p-7 hover:bg-[#EEF4FF]"><h2 className="text-2xl font-bold text-[#002D72]">Commercial laundry</h2><p className="mt-3 text-gray-600">Shared laundry rooms and institutional equipment selected around your application and workload.</p><p className="mt-4 font-semibold text-[#002D72]">Discuss your laundry needs →</p></Link></div></section>
      <PromotionsTeaser />

      {/* Brand Logos Carousel Section */}
      <section className="py-12 bg-[#F8FAFF] overflow-hidden">
        <div className="max-w-7xl mx-auto px-6 mb-8 text-center">
          <p className="text-xs font-bold tracking-widest uppercase text-gray-400">Brands We Service</p>
        </div>
        <div className="relative">
          {/* Two-row carousel container */}
          <div className="flex flex-col space-y-6">
            {/* Top Row */}
            <div className="flex animate-scroll space-x-10 hover:pause-animation">
              {/* First set of logos - Top Row */}
              <div className="flex space-x-10 items-center flex-shrink-0">
                <div className="h-16 w-32 bg-white flex items-center justify-center rounded-lg hover:opacity-80 transition-opacity p-2">
                  <Image
                    src="/appliance-logos/Bosch_logo.png"
                    alt="Bosch"
                    width={120}
                    height={48}
                    className="object-contain"
                  />
                </div>
                <div className="h-16 w-32 bg-white flex items-center justify-center rounded-lg hover:opacity-80 transition-opacity p-2">
                  <Image
                    src="/appliance-logos/Frigidaire-Logo.png"
                    alt="Frigidaire"
                    width={120}
                    height={48}
                    className="object-contain"
                  />
                </div>
                <div className="h-16 w-32 bg-white flex items-center justify-center rounded-lg hover:opacity-80 transition-opacity p-2">
                  <Image
                    src="/appliance-logos/Haier_logo.svg.png"
                    alt="Haier"
                    width={120}
                    height={48}
                    className="object-contain"
                  />
                </div>
                <div className="h-16 w-32 bg-white flex items-center justify-center rounded-lg hover:opacity-80 transition-opacity p-2">
                  <Image
                    src="/appliance-logos/jennair.png"
                    alt="JennAir"
                    width={120}
                    height={48}
                    className="object-contain"
                  />
                </div>
                <div className="h-16 w-32 bg-white flex items-center justify-center rounded-lg hover:opacity-80 transition-opacity p-2">
                  <Image
                    src="/appliance-logos/LG_logo_(2014).svg.png"
                    alt="LG"
                    width={120}
                    height={48}
                    className="object-contain"
                  />
                </div>
                <div className="h-16 w-32 bg-white flex items-center justify-center rounded-lg hover:opacity-80 transition-opacity p-2">
                  <Image
                    src="/appliance-logos/Maytag-Logo.png"
                    alt="Maytag"
                    width={120}
                    height={48}
                    className="object-contain"
                  />
                </div>
                <div className="h-16 w-32 bg-white flex items-center justify-center rounded-lg hover:opacity-80 transition-opacity p-2">
                  <Image
                    src="/appliance-logos/hotpoint.svg"
                    alt="Hotpoint"
                    width={120}
                    height={48}
                    className="object-contain"
                  />
                </div>
                <div className="h-16 w-32 bg-white flex items-center justify-center rounded-lg hover:opacity-80 transition-opacity p-2">
                  <Image
                    src="/appliance-logos/Electrolux-Logo.png"
                    alt="Electrolux"
                    width={120}
                    height={48}
                    className="object-contain"
                  />
                </div>
              </div>
              
              {/* Duplicate set for seamless loop - Top Row */}
              <div className="flex space-x-10 items-center flex-shrink-0">
                <div className="h-16 w-32 bg-white flex items-center justify-center rounded-lg hover:opacity-80 transition-opacity p-2">
                  <Image
                    src="/appliance-logos/GE_Appliances_logo.svg.png"
                    alt="GE Appliances"
                    width={120}
                    height={48}
                    className="object-contain"
                  />
                </div>
                <div className="h-16 w-32 bg-white flex items-center justify-center rounded-lg hover:opacity-80 transition-opacity p-2">
                  <Image
                    src="/appliance-logos/samsung.jpg"
                    alt="Samsung"
                    width={120}
                    height={48}
                    className="object-contain"
                  />
                </div>
                <div className="h-16 w-32 bg-white flex items-center justify-center rounded-lg hover:opacity-80 transition-opacity p-2">
                  <Image
                    src="/appliance-logos/Kitchenaid_logo.svg.png"
                    alt="KitchenAid"
                    width={120}
                    height={48}
                    className="object-contain"
                  />
                </div>
                <div className="h-16 w-32 bg-white flex items-center justify-center rounded-lg hover:opacity-80 transition-opacity p-2">
                  <Image
                    src="/appliance-logos/png-transparent-kenmore-hd-logo-thumbnail-removebg-preview.png"
                    alt="Kenmore"
                    width={120}
                    height={48}
                    className="object-contain"
                  />
                </div>
                <div className="h-16 w-32 bg-white flex items-center justify-center rounded-lg hover:opacity-80 transition-opacity p-2">
                  <Image
                    src="/appliance-logos/Whirlpool_Corporation_Logo.png"
                    alt="Whirlpool"
                    width={120}
                    height={48}
                    className="object-contain"
                  />
                </div>
                <div className="h-16 w-32 bg-white flex items-center justify-center rounded-lg hover:opacity-80 transition-opacity p-2">
                  <Image
                    src="/appliance-logos/wolf.png"
                    alt="Wolf"
                    width={120}
                    height={48}
                    className="object-contain"
                  />
                </div>
                <div className="h-16 w-32 bg-white flex items-center justify-center rounded-lg hover:opacity-80 transition-opacity p-2">
                  <Image
                    src="/appliance-logos/viking.png"
                    alt="Viking"
                    width={120}
                    height={48}
                    className="object-contain"
                  />
                </div>
                <div className="h-16 w-32 bg-white flex items-center justify-center rounded-lg hover:opacity-80 transition-opacity p-2">
                  <Image
                    src="/appliance-logos/thermador-logo.webp"
                    alt="Thermador"
                    width={120}
                    height={48}
                    className="object-contain"
                  />
                </div>
              </div>
            </div>

            {/* Bottom Row */}
            <div className="flex animate-scroll-reverse space-x-10 hover:pause-animation">
              {/* First set of logos - Bottom Row */}
              <div className="flex space-x-10 items-center flex-shrink-0">
                <div className="h-16 w-32 bg-white flex items-center justify-center rounded-lg hover:opacity-80 transition-opacity p-2">
                  <Image
                    src="/appliance-logos/GE_Appliances_logo.svg.png"
                    alt="GE Appliances"
                    width={120}
                    height={48}
                    className="object-contain"
                  />
                </div>
                <div className="h-16 w-32 bg-white flex items-center justify-center rounded-lg hover:opacity-80 transition-opacity p-2">
                  <Image
                    src="/appliance-logos/samsung.jpg"
                    alt="Samsung"
                    width={120}
                    height={48}
                    className="object-contain"
                  />
                </div>
                <div className="h-16 w-32 bg-white flex items-center justify-center rounded-lg hover:opacity-80 transition-opacity p-2">
                  <Image
                    src="/appliance-logos/Kitchenaid_logo.svg.png"
                    alt="KitchenAid"
                    width={120}
                    height={48}
                    className="object-contain"
                  />
                </div>
                <div className="h-16 w-32 bg-white flex items-center justify-center rounded-lg hover:opacity-80 transition-opacity p-2">
                  <Image
                    src="/appliance-logos/png-transparent-kenmore-hd-logo-thumbnail-removebg-preview.png"
                    alt="Kenmore"
                    width={120}
                    height={48}
                    className="object-contain"
                  />
                </div>
                <div className="h-16 w-32 bg-white flex items-center justify-center rounded-lg hover:opacity-80 transition-opacity p-2">
                  <Image
                    src="/appliance-logos/Whirlpool_Corporation_Logo.png"
                    alt="Whirlpool"
                    width={120}
                    height={48}
                    className="object-contain"
                  />
                </div>
                <div className="h-16 w-32 bg-white flex items-center justify-center rounded-lg hover:opacity-80 transition-opacity p-2">
                  <Image
                    src="/appliance-logos/wolf.png"
                    alt="Wolf"
                    width={120}
                    height={48}
                    className="object-contain"
                  />
                </div>
                <div className="h-16 w-32 bg-white flex items-center justify-center rounded-lg hover:opacity-80 transition-opacity p-2">
                  <Image
                    src="/appliance-logos/viking.png"
                    alt="Viking"
                    width={120}
                    height={48}
                    className="object-contain"
                  />
                </div>
                <div className="h-16 w-32 bg-white flex items-center justify-center rounded-lg hover:opacity-80 transition-opacity p-2">
                  <Image
                    src="/appliance-logos/thermador-logo.webp"
                    alt="Thermador"
                    width={120}
                    height={48}
                    className="object-contain"
                  />
                </div>
              </div>
              
              {/* Duplicate set for seamless loop - Bottom Row */}
              <div className="flex space-x-10 items-center flex-shrink-0">
                <div className="h-16 w-32 bg-white flex items-center justify-center rounded-lg hover:opacity-80 transition-opacity p-2">
                  <Image
                    src="/appliance-logos/Bosch_logo.png"
                    alt="Bosch"
                    width={120}
                    height={48}
                    className="object-contain"
                  />
                </div>
                <div className="h-16 w-32 bg-white flex items-center justify-center rounded-lg hover:opacity-80 transition-opacity p-2">
                  <Image
                    src="/appliance-logos/Frigidaire-Logo.png"
                    alt="Frigidaire"
                    width={120}
                    height={48}
                    className="object-contain"
                  />
                </div>
                <div className="h-16 w-32 bg-white flex items-center justify-center rounded-lg hover:opacity-80 transition-opacity p-2">
                  <Image
                    src="/appliance-logos/Haier_logo.svg.png"
                    alt="Haier"
                    width={120}
                    height={48}
                    className="object-contain"
                  />
                </div>
                <div className="h-16 w-32 bg-white flex items-center justify-center rounded-lg hover:opacity-80 transition-opacity p-2">
                  <Image
                    src="/appliance-logos/jennair.png"
                    alt="JennAir"
                    width={120}
                    height={48}
                    className="object-contain"
                  />
                </div>
                <div className="h-16 w-32 bg-white flex items-center justify-center rounded-lg hover:opacity-80 transition-opacity p-2">
                  <Image
                    src="/appliance-logos/LG_logo_(2014).svg.png"
                    alt="LG"
                    width={120}
                    height={48}
                    className="object-contain"
                  />
                </div>
                <div className="h-16 w-32 bg-white flex items-center justify-center rounded-lg hover:opacity-80 transition-opacity p-2">
                  <Image
                    src="/appliance-logos/Maytag-Logo.png"
                    alt="Maytag"
                    width={120}
                    height={48}
                    className="object-contain"
                  />
                </div>
                <div className="h-16 w-32 bg-white flex items-center justify-center rounded-lg hover:opacity-80 transition-opacity p-2">
                  <Image
                    src="/appliance-logos/hotpoint.svg"
                    alt="Hotpoint"
                    width={120}
                    height={48}
                    className="object-contain"
                  />
                </div>
                <div className="h-16 w-32 bg-white flex items-center justify-center rounded-lg hover:opacity-80 transition-opacity p-2">
                  <Image
                    src="/appliance-logos/Electrolux-Logo.png"
                    alt="Electrolux"
                    width={120}
                    height={48}
                    className="object-contain"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Shop From Top Categories Section */}
      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex flex-col md:flex-row md:items-end md:justify-between mb-10">
            <div>
              <span className="inline-block bg-[#E6EDFF] text-[#002D72] text-xs font-semibold px-3 py-1 rounded-full uppercase tracking-wider mb-3">Appliances</span>
              <h2 className="text-3xl md:text-4xl font-bold text-gray-900">
                Shop From <span className="text-[#002D72]">Top Categories</span>
              </h2>
              <div className="h-1 w-16 bg-[#002D72] mt-3 rounded-full" />
            </div>
            <Link href="/appliances" className="text-[#002D72] hover:text-[#1e3a8a] font-semibold text-base mt-5 md:mt-0 flex items-center gap-1 group">
              View All
              <svg className="w-4 h-4 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </Link>
          </div>
          
          {/* Categories Grid - Responsive Grid */}
          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7 gap-6">
              {/* Refrigerators */}
              <Link href="/appliances/refrigerators" className="flex flex-col items-center group cursor-pointer">
                <div className="w-20 h-20 sm:w-24 sm:h-24 md:w-28 md:h-28 lg:w-32 lg:h-32 rounded-full bg-white-100 border-2 border-gray-300 group-hover:border-[#002D72] flex items-center justify-center overflow-hidden mb-3 group-hover:scale-110 transition-all duration-300 shadow-md">
                  <Image
                    src="/appliances-images/ref/fri2.jpg"
                    alt="Refrigerators"
                    width={96}
                    height={96}
                    className="w-3/4 h-3/4 object-contain object-center"
                  />
                </div>
                <span className="text-gray-800 font-medium text-center text-xs sm:text-sm">Refrigerators</span>
              </Link>

              {/* Dishwasher */}
              <Link href="/appliances/dishwasher" className="flex flex-col items-center group cursor-pointer">
                <div className="w-20 h-20 sm:w-24 sm:h-24 md:w-28 md:h-28 lg:w-32 lg:h-32 rounded-full bg-white-100 border-2 border-gray-300 group-hover:border-[#002D72] flex items-center justify-center overflow-hidden mb-3 group-hover:scale-110 transition-all duration-300 shadow-md">
                  <Image
                    src="/appliances-images/dishwasher/kitchenaid1.jpg"
                    alt="Dishwasher"
                    width={96}
                    height={96}
                    className="w-3/4 h-3/4 object-contain object-center"
                  />
                </div>
                <span className="text-gray-800 font-medium text-center text-xs sm:text-sm">Dishwasher</span>
              </Link>

              {/* Range */}
              <Link href="/appliances/range" className="flex flex-col items-center group cursor-pointer">
                <div className="w-20 h-20 sm:w-24 sm:h-24 md:w-28 md:h-28 lg:w-32 lg:h-32 rounded-full bg-white-100 border-2 border-gray-300 group-hover:border-[#002D72] flex items-center justify-center overflow-hidden mb-3 group-hover:scale-110 transition-all duration-300 shadow-md">
                  <Image
                    src="/appliances-images/range/kitchenaid1.jpg"
                    alt="Range"
                    width={96}
                    height={96}
                    className="w-3/4 h-3/4 object-contain object-center"
                  />
                </div>
                <span className="text-gray-800 font-medium text-center text-xs sm:text-sm">Range</span>
              </Link>

              {/* Cooktops */}
              <Link href="/appliances/cooktops" className="flex flex-col items-center group cursor-pointer">
                <div className="w-20 h-20 sm:w-24 sm:h-24 md:w-28 md:h-28 lg:w-32 lg:h-32 rounded-full bg-white-100 border-2 border-gray-300 group-hover:border-[#002D72] flex items-center justify-center overflow-hidden mb-3 group-hover:scale-110 transition-all duration-300 shadow-md">
                  <Image
                    src="/appliances-images/cooktop/maytag1.jpg"
                    alt="Cooktops"
                    width={96}
                    height={96}
                    className="w-3/4 h-3/4 object-contain object-center"
                  />
                </div>
                <span className="text-gray-800 font-medium text-center text-xs sm:text-sm">Cooktops</span>
              </Link>

              {/* Microwave */}
              <Link href="/appliances/microwave" className="flex flex-col items-center group cursor-pointer">
                <div className="w-20 h-20 sm:w-24 sm:h-24 md:w-28 md:h-28 lg:w-32 lg:h-32 rounded-full bg-white-100 border-2 border-gray-300 group-hover:border-[#002D72] flex items-center justify-center overflow-hidden mb-3 group-hover:scale-110 transition-all duration-300 shadow-md">
                  <Image
                    src="/appliances-images/microwave/ge1.jpg"
                    alt="Microwave"
                    width={96}
                    height={96}
                    className="w-3/4 h-3/4 object-contain object-center"
                  />
                </div>
                <span className="text-gray-800 font-medium text-center text-xs sm:text-sm">Microwave</span>
              </Link>

              {/* Washers */}
              <Link href="/appliances/washers" className="flex flex-col items-center group cursor-pointer">
                <div className="w-20 h-20 sm:w-24 sm:h-24 md:w-28 md:h-28 lg:w-32 lg:h-32 rounded-full bg-white-100 border-2 border-gray-300 group-hover:border-[#002D72] flex items-center justify-center overflow-hidden mb-3 group-hover:scale-110 transition-all duration-300 shadow-md">
                  <Image
                    src="/appliances-images/washers/ge1.jpg"
                    alt="Washers"
                    width={96}
                    height={96}
                    className="w-3/4 h-3/4 object-contain object-center"
                  />
                </div>
                <span className="text-gray-800 font-medium text-center text-xs sm:text-sm">Washers</span>
              </Link>

              {/* Clothes Dryer */}
              <Link href="/appliances/dryer" className="flex flex-col items-center group cursor-pointer">
                <div className="w-20 h-20 sm:w-24 sm:h-24 md:w-28 md:h-28 lg:w-32 lg:h-32 rounded-full bg-white-100 border-2 border-gray-300 group-hover:border-[#002D72] flex items-center justify-center overflow-hidden mb-3 group-hover:scale-110 transition-all duration-300 shadow-md">
                  <Image
                    src="/appliances-images/dryer/maytag1.png"
                    alt="Clothes Dryer"
                    width={96}
                    height={96}
                    className="w-3/4 h-3/4 object-contain object-center"
                  />
                </div>
                <span className="text-gray-800 font-medium text-center text-xs sm:text-sm">Clothes Dryer</span>
              </Link>
          </div>
        </div>
      </section>

      {/* Best Deals on Appliances Section - Firebase Powered */}
      <section className="py-16 bg-[#F8FAFF]">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex flex-col md:flex-row md:items-end md:justify-between mb-10">
            <div>
              <span className="inline-block bg-[#E6EDFF] text-[#002D72] text-xs font-semibold px-3 py-1 rounded-full uppercase tracking-wider mb-3">Featured Deals</span>
              <h2 className="text-3xl md:text-4xl font-bold text-gray-900">
                Grab the Best Deal on <span className="text-[#002D72]">Appliances</span>
              </h2>
              <div className="h-1 w-16 bg-[#002D72] mt-3 rounded-full" />
            </div>
            <Link href="/appliances" className="text-[#002D72] hover:text-[#1e3a8a] font-semibold text-base mt-5 md:mt-0 flex items-center gap-1 group">
              View All
              <svg className="w-4 h-4 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </Link>
          </div>
          
          {/* Deals Grid - Firebase Powered */}
          {loadingAppliances ? (
            <p className="text-gray-600 text-center py-8">Loading appliances…</p>
          ) : appliances.length === 0 ? (
            <p className="text-gray-600 text-center py-8">
              No appliances available at the moment.
            </p>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4 sm:gap-6">
              {appliances.map((item) => (
                <Link 
                  key={item.id}
                  href={`/appliances/${item.id}`}
                  className="bg-white rounded-lg shadow-md hover:shadow-xl transition-all duration-300 overflow-hidden group"
                >
                  <div className="relative">
                    {item.discountPercent && (
                      <div className="absolute top-2 right-2 z-10 bg-[#002D72] text-white px-3 py-1 rounded-lg text-xs font-semibold">
                        {item.discountPercent}% OFF
                      </div>
                    )}
                    <div className="h-48 bg-gray-100 flex items-center justify-center p-4 relative">
                      {item.imageUrl ? (
                      <Image
                        src={item.imageUrl}
                        alt={item.name}
                        width={220}
                        height={192}
                        className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-300"
                          onError={(e) => {
                            const target = e.target as HTMLImageElement;
                            target.style.display = 'none';
                            const parent = target.parentElement;
                            if (parent && !parent.querySelector('.placeholder-icon')) {
                              const placeholder = document.createElement('div');
                              placeholder.className = 'placeholder-icon text-gray-400 text-center';
                              placeholder.innerHTML = '<div class="text-4xl mb-2">📦</div><div class="text-sm">No Image Available</div>';
                              parent.appendChild(placeholder);
                            }
                          }}
                        />
                      ) : (
                        <div className="text-gray-400 text-center">
                          <div className="text-4xl mb-2">📦</div>
                          <div className="text-sm">No Image Available</div>
                        </div>
                      )}
                      {item.images && item.images.length > 0 && (
                        <div className="absolute bottom-2 right-2 bg-[#002D72] text-white text-xs px-2 py-1 rounded-full font-semibold">
                          +{item.images.length} more
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="p-4">
                    {item.modelNumber && (
                      <p className="text-xs text-gray-400 mb-1">
                        {item.modelNumber}
                      </p>
                    )}
                    <h3 className="text-gray-800 font-semibold mb-2 line-clamp-2">
                      {item.name}
                    </h3>
                    <p className="text-xs text-gray-500 mb-1">
                      {item.brand} • {item.category}
                    </p>
                    <div className="flex items-baseline gap-2 mb-1">
                      <span className="text-2xl font-bold text-[#002D72]">
                        ${item.priceFrom.toLocaleString()}
                      </span>
                      {item.priceOld && (
                        <span className="text-gray-500 line-through text-sm">
                          ${item.priceOld.toLocaleString()}
                        </span>
                      )}
                    </div>
                    {item.discountPercent && (
                      <p className="text-green-600 font-medium text-xs">
                        Save {item.discountPercent}% on this model
                      </p>
                    )}
                    {item.shortDescription && (
                      <p className="text-gray-600 text-sm line-clamp-2 mt-1">
                        {item.shortDescription}
                      </p>
                    )}
                    {item.inStock === false && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          window.location.href = "tel:301-949-2500";
                        }}
                        className="text-[#002D72] font-medium text-xs mt-1 underline underline-offset-2 hover:text-[#001F5C] text-left"
                      >
                        Call for Availability
                      </button>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Appliance Sales Section */}
      <section className="py-12 bg-white">
        <div className="max-w-7xl mx-auto px-6">
          <div className="bg-white rounded-[20px] shadow-lg overflow-hidden hover:shadow-2xl hover:-translate-y-1 transition-all duration-300">
            <div className="grid md:grid-cols-2">
              {/* Left Side - Appliances Image */}
              <div className="h-96 md:h-auto relative">
                <Image
                  src="/bettarnew.jpeg"
                  alt="Bettar Appliance showroom and service vans in Kensington, MD"
                  fill
                  sizes="(max-width: 768px) 100vw, 50vw"
                  className="object-cover object-center"
                />
              </div>

              {/* Right Side - Content Card */}
              <div className="bg-[#002D72] p-10 md:p-16 text-white">
                <div className="h-full flex flex-col justify-between">
                  <div>
                      <div className="flex items-center space-x-3 mb-4">
            <Image
                          src="/bettarlogo.png"
                          alt="Bettar Logo"
                          width={40}
                          height={40}
                          className="w-10 h-10"
                        />
                        <span className="text-[#E0E0E0] text-1xl font-medium tracking-[2px] uppercase">BETTAR APPLIANCE MASTER</span>
                      </div>
                    <h2 className="text-4xl md:text-5xl font-bold mb-6">
                      Sales and Services
                    </h2>
                    <div className="space-y-4 mb-8">
                      <p className="text-white text-lg leading-relaxed">
                        Discover our wide selection of quality appliances for your home. From refrigerators and washers to ovens and dishwashers, we offer top brands at competitive prices with professional installation and warranty coverage. Bettar appliance sales and service since 1945.
                      </p>
                      <p className="text-white text-lg leading-relaxed">
                        Our experienced technicians provide expert installation, maintenance, and repair services for all major appliance brands. We&apos;re committed to keeping your appliances running efficiently for years to come. Trust Bettar for all your appliance needs in Kensington, MD.
                      </p>
                    </div>
                  </div>
                  
                  <div className="flex justify-end md:justify-end">
                    <Link href="/appliances" className="bg-[#D32F2F] text-white px-8 py-3 rounded-lg hover:bg-[#b91c1c] transition-colors font-bold text-lg">
                      Shop Now
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Services Section */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-14">
            <span className="inline-block bg-[#E6EDFF] text-[#002D72] text-xs font-semibold px-3 py-1 rounded-full uppercase tracking-wider mb-4">What We Do</span>
            <h2 className="text-4xl sm:text-5xl md:text-6xl font-extrabold text-gray-900 leading-tight">
              Services That Fit<br />
              <span className="text-[#002D72]">Your Needs</span>
            </h2>
            <div className="h-1 w-16 bg-[#002D72] mx-auto mt-4 rounded-full" />
          </div>
          
          <div className="grid md:grid-cols-3 gap-8">
            {/* Service Card 1 */}
            <div className="bg-white rounded-[20px] shadow-lg overflow-hidden hover:shadow-2xl hover:-translate-y-1 transition-all duration-300 flex flex-col">
              <div className="h-48 relative">
                <Image
                  src="/renovations.jpg"
                  alt="Kitchen remodel by Bettar Appliance Master in Montgomery County MD - kitchen island and stainless steel appliances"
                  fill
                  className="object-cover"
                />
                {/* Blue overlay */}
                <div className="absolute inset-0 bg-[rgba(0,45,114,0.3)]"></div>
                {/* Overlapping icon circle */}
                <div className="absolute -bottom-6 left-6 w-12 h-12 bg-[#002D72] rounded-full flex items-center justify-center shadow-lg">
                  <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                  </svg>
                </div>
              </div>
              <div className="p-6 pt-10 flex flex-col flex-grow">
                <h2 className="text-xl font-bold text-[#002D72] mb-3">Renovations and Remodeling</h2>
                <p className="text-gray-600 mb-4 flex-grow">
                  Transform your home with our expert renovation and remodeling services. From kitchen makeovers to bathroom upgrades, we bring your vision to life with quality craftsmanship and attention to detail.
                </p>
                <Link href="/services/renovations" className="text-[#002D72] font-bold hover:underline inline-block mt-auto">View Service →</Link>
              </div>
            </div>

            {/* Service Card 2 */}
            <div className="bg-white rounded-[20px] shadow-lg overflow-hidden hover:shadow-2xl hover:-translate-y-1 transition-all duration-300 flex flex-col">
              <div className="h-48 relative">
                <Image
                  src="/plumbing.jpeg"
                  alt="Bettar Appliance Master service van for plumbing and heating calls in Kensington MD"
                  fill
                  className="object-cover"
                />
                {/* Blue overlay */}
                <div className="absolute inset-0 bg-[rgba(0,45,114,0.3)]"></div>
                {/* Overlapping icon circle */}
                <div className="absolute -bottom-6 left-6 w-12 h-12 bg-[#002D72] rounded-full flex items-center justify-center shadow-lg">
                  <svg className="w-6 h-6" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 640">
                  <path fill="#ffffff" d="M541.4 162.6C549 155 561.7 156.9 565.5 166.9C572.3 184.6 576 203.9 576 224C576 312.4 504.4 384 416 384C398.5 384 381.6 381.2 365.8 376L178.9 562.9C150.8 591 105.2 591 77.1 562.9C49 534.8 49 489.2 77.1 461.1L264 274.2C258.8 258.4 256 241.6 256 224C256 135.6 327.6 64 416 64C436.1 64 455.4 67.7 473.1 74.5C483.1 78.3 484.9 91 477.4 98.6L388.7 187.3C385.7 190.3 384 194.4 384 198.6L384 240C384 248.8 391.2 256 400 256L441.4 256C445.6 256 449.7 254.3 452.7 251.3L541.4 162.6z"/></svg>
                </div>
              </div>
              <div className="p-6 pt-10 flex flex-col flex-grow">
                <h2 className="text-xl font-bold text-[#002D72] mb-3">Plumbing and Heating</h2>
                <p className="text-gray-600 mb-4 flex-grow">
                  Keep your home comfortable year-round with our professional plumbing and heating services. From emergency repairs to system installations, we ensure your home&apos;s comfort and safety. Expert heating maintenance in Kensington, MD and surrounding areas. Professional plumbing company in Kensington, MD providing water heater service and heating services.
                </p>
                <Link href="/services/plumbing" className="text-[#002D72] font-bold hover:underline inline-block mt-auto">Plumbing Company Kensington MD →</Link>
              </div>
            </div>

            {/* Service Card 3 */}
            <div className="bg-white rounded-[20px] shadow-lg overflow-hidden hover:shadow-2xl hover:-translate-y-1 transition-all duration-300 flex flex-col">
              <div className="h-48 relative">
                <Image
                  src="/handyman.jpg"
                  alt="Bettar Appliance Master team member with a company truck in Kensington MD"
                  fill
                  className="object-cover"
                />
                {/* Blue overlay */}
                <div className="absolute inset-0 bg-[rgba(0,45,114,0.3)]"></div>
                {/* Overlapping icon circle */}
                <div className="absolute -bottom-6 left-6 w-12 h-12 bg-[#002D72] rounded-full flex items-center justify-center shadow-lg">
                  <svg className="w-6 h-6" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 640">
                  <path fill="#ffffff" d="M102.8 57.3C108.2 51.9 116.6 51.1 123 55.3L241.9 134.5C250.8 140.4 256.1 150.4 256.1 161.1L256.1 210.7L346.9 301.5C380.2 286.5 420.8 292.6 448.1 320L574.2 446.1C592.9 464.8 592.9 495.2 574.2 514L514.1 574.1C495.4 592.8 465 592.8 446.2 574.1L320.1 448C292.7 420.6 286.6 380.1 301.6 346.8L210.8 256L161.2 256C150.5 256 140.5 250.7 134.6 241.8L55.4 122.9C51.2 116.6 52 108.1 57.4 102.7L102.8 57.3zM247.8 360.8C241.5 397.7 250.1 436.7 274 468L179.1 563C151 591.1 105.4 591.1 77.3 563C49.2 534.9 49.2 489.3 77.3 461.2L212.7 325.7L247.9 360.8zM416.1 64C436.2 64 455.5 67.7 473.2 74.5C483.2 78.3 485 91 477.5 98.6L420.8 155.3C417.8 158.3 416.1 162.4 416.1 166.6L416.1 208C416.1 216.8 423.3 224 432.1 224L473.5 224C477.7 224 481.8 222.3 484.8 219.3L541.5 162.6C549.1 155.1 561.8 156.9 565.6 166.9C572.4 184.6 576.1 203.9 576.1 224C576.1 267.2 558.9 306.3 531.1 335.1L482 286C448.9 253 403.5 240.3 360.9 247.6L304.1 190.8L304.1 161.1L303.9 156.1C303.1 143.7 299.5 131.8 293.4 121.2C322.8 86.2 366.8 64 416.1 63.9z"/></svg>
                </div>
              </div>
              <div className="p-6 pt-10 flex flex-col flex-grow">
                <h2 className="text-xl font-bold text-[#002D72] mb-3">Handyman Repair and Services</h2>
                <p className="text-gray-600 mb-4 flex-grow">
                  From small repairs to major installations, our skilled handyman services handle all your home maintenance needs. Trust our experienced team to get the job done right the first time. Serving Upper Northwest DC, Bethesda, Chevy Chase, Rockville, Kensington, Potomac, Olney, Brookville, Gaithersburg, and Germantown with professional and commercial handyman services.
                </p>
                <Link href="/services/handyman" className="text-[#002D72] font-bold hover:underline inline-block mt-auto">Handyman Services Kensington MD →</Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How BETTAR Works Section */}
      <section className="py-20 bg-[#F4F7FF]">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-14">
            <span className="inline-block bg-[#E6EDFF] text-[#002D72] text-xs font-semibold px-3 py-1 rounded-full uppercase tracking-wider mb-4">
              Everything For Your Home
            </span>
            <h2 className="text-4xl md:text-5xl font-extrabold text-gray-900">
              How <span className="text-[#002D72]">BETTAR</span> Works
            </h2>
            <div className="h-1 w-16 bg-[#002D72] mx-auto mt-4 rounded-full" />
          </div>

          <div className="grid md:grid-cols-3 gap-8 relative">
            {/* Dashed connector line — desktop only */}
            <div className="hidden md:block absolute top-10 left-[calc(33.33%+1rem)] right-[calc(33.33%+1rem)] h-px border-t-2 border-dashed border-[#002D72]/20" />

            {/* Step 1 */}
            <div className="bg-white rounded-2xl p-8 shadow-sm hover:shadow-md transition-shadow duration-200 text-center relative">
              <div className="w-16 h-16 bg-[#002D72] rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg shadow-[#002D72]/20">
                <span className="text-xl font-extrabold text-white">01</span>
              </div>
              <h3 className="text-lg font-bold mb-3 text-gray-900">Request Service &amp; Consultation</h3>
              <p className="text-gray-500 leading-relaxed text-sm">
                Fill out our <a href="/request-service" className="text-[#002D72] font-semibold hover:underline">request service form</a> or call us at <a href="tel:301-949-2500" className="text-[#002D72] font-semibold hover:underline">301-949-2500</a>, and we&apos;ll take care of the rest.
              </p>
            </div>

            {/* Step 2 */}
            <div className="bg-white rounded-2xl p-8 shadow-sm hover:shadow-md transition-shadow duration-200 text-center relative">
              <div className="w-16 h-16 bg-[#002D72] rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg shadow-[#002D72]/20">
                <span className="text-xl font-extrabold text-white">02</span>
              </div>
              <h3 className="text-lg font-bold mb-3 text-gray-900">We Schedule &amp; Assess</h3>
              <p className="text-gray-500 leading-relaxed text-sm">
                Our team confirms your request, schedules a convenient visit, assesses the work, and provides a clear, transparent quote.
              </p>
            </div>

            {/* Step 3 */}
            <div className="bg-white rounded-2xl p-8 shadow-sm hover:shadow-md transition-shadow duration-200 text-center">
              <div className="w-16 h-16 bg-[#dc2626] rounded-full flex items-center justify-center mx-auto mb-6 shadow-lg shadow-red-700/20">
                <span className="text-xl font-extrabold text-white">03</span>
              </div>
              <h3 className="text-lg font-bold mb-3 text-gray-900">We Get the Job Done the Bettar Way</h3>
              <p className="text-gray-500 leading-relaxed text-sm">
                Our skilled team completes the job safely, efficiently, and to the highest standard — the Bettar way.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* About Us Section */}
      <section className="py-20 bg-white border-t border-gray-100">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid md:grid-cols-2 gap-12 items-center">
            {/* Left Side - Image Carousel */}
            <div className="relative">
              <div className="h-96 bg-gray-200 rounded-[20px] overflow-hidden relative">
                {/* Current Image */}
                <div className="absolute inset-0 transition-opacity duration-500">
                  <Image
                    src={historyImages[currentImageIndex]}
                    alt={`Bettar History ${currentImageIndex + 1}`}
                    fill
                    className="object-cover"
                  />
                </div>
                
                {/* Navigation Arrows */}
                <button
                  onClick={goToPrevious}
                  className="absolute left-4 top-1/2 transform -translate-y-1/2 bg-white/80 hover:bg-white text-gray-800 rounded-full p-2 shadow-lg transition-all duration-200 hover:scale-110"
                  aria-label="Previous image"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                  </svg>
                </button>
                
                <button
                  onClick={goToNext}
                  className="absolute right-4 top-1/2 transform -translate-y-1/2 bg-white/80 hover:bg-white text-gray-800 rounded-full p-2 shadow-lg transition-all duration-200 hover:scale-110"
                  aria-label="Next image"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              </div>
              
              {/* Dots indicator */}
              <div className="flex justify-center mt-4 space-x-2">
                {historyImages.map((_, index) => (
                  <button
                    key={index}
                    onClick={() => goToImage(index)}
                    className={`w-2 h-2 rounded-full transition-all duration-200 ${
                      index === currentImageIndex 
                        ? 'bg-[#002D72] scale-125' 
                        : 'bg-gray-400 hover:bg-gray-600'
                    }`}
                    aria-label={`Go to image ${index + 1}`}
                  />
                ))}
              </div>
            </div>

            {/* Right Side - Content */}
            <div>
              <div className="inline-block bg-[#E6EDFF] text-gray-600 px-4 py-1.5 rounded-full text-sm font-medium mb-6">
                About Us
              </div>
              
              <h2 className="text-4xl md:text-5xl font-bold text-black mb-4">
                We have worked for you since <span className="text-[#D32F2F]">1945.</span>
              </h2>
              
              <div className="w-16 h-px bg-gray-300 mb-6"></div>
              
              <p className="text-[#333] text-lg leading-relaxed mb-8">
                At Bettar, our story is woven into the fabric of the Maryland and DC communities. Since our humble beginnings in 1945, our family has dedicated itself to providing the highest quality home services for our neighbors across Upper Northwest DC, Bethesda, Chevy Chase, Rockville, Kensington, Potomac, Olney, Brookville, Gaithersburg, and Germantown. What started as a commitment to honest appliance repair has blossomed into a comprehensive suite of solutions designed to make your home life easier and more comfortable.
              </p>
              
              <div className="space-y-4 mb-8">
                <div className="flex items-center">
                  <div className="w-6 h-6 bg-[#002D72] rounded-full flex items-center justify-center mr-3">
                    <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                  <span className="text-[#002D72] font-bold">Treat every home as if it were our own</span>
                </div>
                <div className="flex items-center">
                  <div className="w-6 h-6 bg-[#002D72] rounded-full flex items-center justify-center mr-3">
                    <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                  <span className="text-[#002D72] font-bold">Built our reputation on trust</span>
                </div>
                <div className="flex items-center">
                  <div className="w-6 h-6 bg-[#002D72] rounded-full flex items-center justify-center mr-3">
                    <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                  <span className="text-[#002D72] font-bold">Transparent communication</span>
                </div>
                <div className="flex items-center">
                  <div className="w-6 h-6 bg-[#002D72] rounded-full flex items-center justify-center mr-3">
                    <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                  <span className="text-[#002D72] font-bold">Genuine Care</span>
                </div>
              </div>
              
              <div className="flex justify-end">
                <a href="/about" className="bg-white border border-black text-black px-8 py-3 rounded-full hover:bg-[#002D72] hover:text-white hover:border-[#002D72] transition-all duration-300 font-semibold flex items-center">
                  Know More
                  <div className="w-6 h-6 bg-[#D32F2F] rounded-full flex items-center justify-center ml-3">
                    <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </div>
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Recent Projects Section */}
      <section id="projects" className="py-20 bg-[#F8FAFF]">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex flex-col md:flex-row md:justify-between md:items-end mb-12">
            <div>
              <span className="inline-block bg-[#E6EDFF] text-[#002D72] text-xs font-semibold px-3 py-1 rounded-full uppercase tracking-wider mb-3">
                Gallery
              </span>
              <h2 className="text-4xl md:text-5xl font-extrabold text-gray-900">
                Explore Our Recent Projects
              </h2>
              <div className="h-1 w-16 bg-[#002D72] mt-3 rounded-full" />
            </div>
            <Link href="/gallery" className="text-[#002D72] hover:text-[#1e3a8a] font-semibold text-base mt-5 md:mt-0 flex items-center gap-1 group">
              View More
              <svg className="w-4 h-4 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </Link>
          </div>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {/* Project 1 - Windows & Doors */}
            <Link href="/gallery" className="group cursor-pointer block">
              <div className="relative h-70 rounded-2xl overflow-hidden">
          <Image
                  src="/projects/Windows & Doors 1.jpg"
                  alt="Windows & Doors Project"
                  fill
                  className="object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-[rgba(0,45,114,0.2)]"></div>
                <div className="absolute bottom-4 left-4 text-white font-bold text-lg">
                  Windows & Doors
                </div>
              </div>
            </Link>
            
            {/* Project 2 - Windows & Doors */}
            <Link href="/gallery" className="group cursor-pointer block">
              <div className="relative h-70 rounded-2xl overflow-hidden">
          <Image
                  src="/projects/Windows & Doors 6.jpg"
                  alt="Windows & Doors Project"
                  fill
                  className="object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-[rgba(0,45,114,0.2)]"></div>
                <div className="absolute bottom-4 left-4 text-white font-bold text-lg">
                  Windows & Doors
                </div>
              </div>
            </Link>
            
            {/* Project 3 - Kitchen Remodeling */}
            <Link href="/gallery" className="group cursor-pointer block">
              <div className="relative h-70 rounded-2xl overflow-hidden">
          <Image
                  src="/projects/Kitchen remodelling 3.jpg"
                  alt="Kitchen Remodeling Project"
                  fill
                  className="object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-[rgba(0,45,114,0.2)]"></div>
                <div className="absolute bottom-4 left-4 text-white font-bold text-lg">
                  Kitchen Remodeling
                </div>
              </div>
            </Link>
            
            {/* Project 4 - Landscaping & Lawn */}
            <Link href="/gallery" className="group cursor-pointer block">
              <div className="relative h-70 rounded-2xl overflow-hidden">
                <Image
                  src="/projects/Landscaping & Lawn Maint 1.jpg"
                  alt="Landscaping & Lawn Project"
                  fill
                  className="object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-[rgba(0,45,114,0.2)]"></div>
                <div className="absolute bottom-4 left-4 text-white font-bold text-lg">
                  Landscaping & Lawn
                </div>
              </div>
            </Link>
            
            {/* Project 5 - Cabinet Installation */}
            <Link href="/gallery" className="group cursor-pointer block">
              <div className="relative h-70 rounded-2xl overflow-hidden">
                <Image
                  src="/projects/Cabinet installation 2.jpg"
                  alt="Cabinet Installation Project"
                  fill
                  className="object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-[rgba(0,45,114,0.2)]"></div>
                <div className="absolute bottom-4 left-4 text-white font-bold text-lg">
                  Cabinet Installation
                </div>
              </div>
            </Link>
            
            {/* Project 6 - Concrete Work */}
            <Link href="/gallery" className="group cursor-pointer block">
              <div className="relative h-70 rounded-2xl overflow-hidden">
                <Image
                  src="/projects/Concrete work 3.jpg"
                  alt="Concrete Work Project"
                  fill
                  className="object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-[rgba(0,45,114,0.2)]"></div>
                <div className="absolute bottom-4 left-4 text-white font-bold text-lg">
                  Concrete Work
                </div>
              </div>
            </Link>
            
            {/* Project 7 - Deck */}
            <Link href="/gallery" className="group cursor-pointer block">
              <div className="relative h-70 rounded-2xl overflow-hidden">
                <Image
                  src="/projects/Deck 7.jpg"
                  alt="Deck Project"
                  fill
                  className="object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-[rgba(0,45,114,0.2)]"></div>
                <div className="absolute bottom-4 left-4 text-white font-bold text-lg">
                  Deck
                </div>
              </div>
            </Link>
            
            {/* Project 8 - Windows */}
            <Link href="/gallery" className="group cursor-pointer block">
              <div className="relative h-70 rounded-2xl overflow-hidden">
                <Image
                  src="/projects/Windows & Doors 7.jpg"
                  alt="Windows Project"
                  fill
                  className="object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-[rgba(0,45,114,0.2)]"></div>
                <div className="absolute bottom-4 left-4 text-white font-bold text-lg">
                  Windows
                </div>
              </div>
            </Link>
          </div>

          
          {/* Pagination Dots */}
          <div className="flex justify-center mt-12 space-x-2">
            <div className="w-2 h-2 bg-gray-400 rounded-full"></div>
            <div className="w-2 h-2 bg-gray-400 rounded-full"></div>
            <div className="w-2 h-2 bg-gray-400 rounded-full"></div>
          </div>
        </div>
      </section>

      {/* Better Services & Better Appliances Section - Targeting Typo Queries */}
      <section className="py-20 bg-white border-t border-gray-100">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-14">
            <span className="inline-block bg-[#E6EDFF] text-[#002D72] text-xs font-semibold px-3 py-1 rounded-full uppercase tracking-wider mb-4">Why Bettar</span>
            <h2 className="text-4xl md:text-5xl font-extrabold text-gray-900 mb-6">
              Looking for <span className="text-[#002D72]">Better Services</span>?<br className="hidden sm:block" /> You Found <span className="text-[#dc2626]">Bettar</span>
            </h2>
            <div className="h-1 w-16 bg-[#002D72] mx-auto rounded-full mb-8" />
            <div className="max-w-5xl mx-auto space-y-6">
              {/* <p className="text-lg text-[#333] leading-relaxed">
                When you search for &quot;better services&quot; or &quot;better appliances,&quot; you&apos;re looking for quality, reliability, and expertise. That&apos;s exactly what Bettar Services delivers.
              </p> */}
              <p className="text-xl font-semibold text-gray-800">
                <span className="text-[#1e3a8a]">Better services</span> for your home, <span className="text-[#1e3a8a]">better appliances</span> for your family, and <span className="text-[#1e3a8a]">better results</span> you can trust.
                <br />
                Better services, better appliances, better results — that&apos;s the <span className="text-[#dc2626]">Bettar difference</span>.
              </p>
              <p className="text-lg text-[#333] leading-relaxed">
                Serving Upper Northwest DC, Bethesda, Chevy Chase, Rockville, Kensington, Potomac, Olney, Brookville, Gaithersburg, and Germantown, MD since 1945.
              </p>
            </div>
          </div>
          
          <div className="grid md:grid-cols-2 gap-8">
            <div className="bg-white p-10 rounded-2xl shadow-lg hover:shadow-xl transition-shadow duration-300 border border-gray-100">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-12 h-12 bg-[#1e3a8a] rounded-lg flex items-center justify-center">
                  <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                  </svg>
                </div>
                <h3 className="text-2xl font-bold text-[#1e3a8a]">
                  Better Services - Professional Home Solutions
                </h3>
              </div>
              <p className="text-gray-600 mb-6 leading-relaxed">
                Family-owned since 1945, Bettar Services delivers professional home improvement, renovation, plumbing, handyman, and appliance repair services. With decades of experience serving the DC and Maryland area, we provide quality workmanship and reliable service you can trust.
              </p>
              <ul className="space-y-3 text-gray-700">
                <li className="flex items-center gap-3">
                  <div className="w-1.5 h-1.5 bg-[#dc2626] rounded-full"></div>
                  <span className="font-semibold">Better home repair services</span>
                </li>
                <li className="flex items-center gap-3">
                  <div className="w-1.5 h-1.5 bg-[#dc2626] rounded-full"></div>
                  <span className="font-semibold">Better plumbing and heating services</span>
                </li>
                <li className="flex items-center gap-3">
                  <div className="w-1.5 h-1.5 bg-[#dc2626] rounded-full"></div>
                  <span className="font-semibold">Better handyman services</span>
                </li>
                <li className="flex items-center gap-3">
                  <div className="w-1.5 h-1.5 bg-[#dc2626] rounded-full"></div>
                  <span className="font-semibold">Better renovation and remodeling</span>
                </li>
              </ul>
            </div>
            
            <div className="bg-white p-10 rounded-2xl shadow-lg hover:shadow-xl transition-shadow duration-300 border border-gray-100">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-12 h-12 bg-[#1e3a8a] rounded-lg flex items-center justify-center">
                  <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z" />
                  </svg>
                </div>
                <h3 className="text-2xl font-bold text-[#1e3a8a]">
                  Better Appliances - Quality & Service
                </h3>
              </div>
              <p className="text-gray-600 mb-6 leading-relaxed">
                Bettar Appliances offers quality products from top brands with professional installation, repair, and maintenance. As your local appliance store since 1945, we provide expert service and trusted solutions for all your home appliance needs.
              </p>
              <ul className="space-y-3 text-gray-700">
                <li className="flex items-center gap-3">
                  <div className="w-1.5 h-1.5 bg-[#dc2626] rounded-full"></div>
                  <span className="font-semibold">Better appliance sales and selection</span>
                </li>
                <li className="flex items-center gap-3">
                  <div className="w-1.5 h-1.5 bg-[#dc2626] rounded-full"></div>
                  <span className="font-semibold">Better appliance repair service</span>
                </li>
                <li className="flex items-center gap-3">
                  <div className="w-1.5 h-1.5 bg-[#dc2626] rounded-full"></div>
                  <span className="font-semibold">Better appliance installation</span>
                </li>
                <li className="flex items-center gap-3">
                  <div className="w-1.5 h-1.5 bg-[#dc2626] rounded-full"></div>
                  <span className="font-semibold">Better appliance near me - local service</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Why Choose BETTAR Section */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="text-4xl md:text-5xl font-bold text-black">
              Why Choose <span className="text-[#002D72]">BETTAR</span>?
            </h2>
          </div>
          
          <div className="grid md:grid-cols-2 gap-0 items-stretch">
            {/* Left Side - Google Maps */}
            <div className="relative">
              <div className="h-full bg-white rounded-l-[20px] overflow-hidden shadow-lg">
                <iframe 
                  src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3099.474143684913!2d-77.07329152458799!3d39.0273075390294!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x89b7cec489ef279d%3A0xb948d82f2aeb2eb0!2sBettar%20Appliance%20Service!5e0!3m2!1sen!2sph!4v1760628835724!5m2!1sen!2sph" 
                  width="100%" 
                  height="100%" 
                  style={{border: 0}} 
                  allowFullScreen 
                  loading="lazy" 
                  referrerPolicy="no-referrer-when-downgrade"
                  className="rounded-l-[20px]"
                ></iframe>
              </div>
            </div>

            {/* Right Side - Benefits Card */}
            <div className="bg-[#002D72] rounded-r-[20px] p-10 text-white">
              <div className="space-y-6">
                {/* Benefit 1 */}
                <div className="flex items-start">
                  <div className="w-6 h-6 bg-white rounded-full flex items-center justify-center mr-4 mt-1 flex-shrink-0">
                    <svg className="w-4 h-4 text-[#002D72]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                  <div>
                    <h3 className="font-bold text-2xl mb-2">A Rich History</h3>
                    <p className="text-gray-200 text-sm leading-relaxed">
                      Our longevity is a testament to our reliability and consistent customer satisfaction. We&apos;ve adapted and grown with the times, but our core values remain unchanged.
                    </p>
                  </div>
                </div>

                {/* Benefit 2 */}
                <div className="flex items-start">
                  <div className="w-6 h-6 bg-white rounded-full flex items-center justify-center mr-4 mt-1 flex-shrink-0">
                    <svg className="w-4 h-4 text-[#002D72]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                  <div>
                    <h3 className="font-bold text-lg mb-2">Family-Owned & Operated</h3>
                    <p className="text-gray-200 text-sm leading-relaxed">
                      Experience the personalized, one-on-one service you won&apos;t find with larger corporations. We&apos;re your neighbors, deeply invested in our community.
                    </p>
                  </div>
                </div>

                {/* Benefit 3 */}
                <div className="flex items-start">
                  <div className="w-6 h-6 bg-white rounded-full flex items-center justify-center mr-4 mt-1 flex-shrink-0">
                    <svg className="w-4 h-4 text-[#002D72]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                  <div>
                    <h3 className="font-bold text-lg mb-2">Quality Workmanship, Always Insured</h3>
                    <p className="text-gray-200 text-sm leading-relaxed">
                      We stand behind our work across all divisions. For your complete peace of mind, all our services are fully insured.
                    </p>
                  </div>
                </div>

                {/* Benefit 4 */}
                <div className="flex items-start">
                  <div className="w-6 h-6 bg-white rounded-full flex items-center justify-center mr-4 mt-1 flex-shrink-0">
                    <svg className="w-4 h-4 text-[#002D72]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                  <div>
                    <h3 className="font-bold text-lg mb-2">Value-driven solutions for every customer</h3>
                    <p className="text-gray-200 text-sm leading-relaxed">
                      We understand the importance of value. We strive to provide top-tier services and products at prices that fit your budget, without compromising on quality.
                    </p>
                  </div>
                </div>

                {/* Benefit 5 */}
                <div className="flex items-start">
                  <div className="w-6 h-6 bg-white rounded-full flex items-center justify-center mr-4 mt-1 flex-shrink-0">
                    <svg className="w-4 h-4 text-[#002D72]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                  <div>
                    <h3 className="font-bold text-lg mb-2">Four Specialized Divisions, One Trusted Name</h3>
                    <p className="text-gray-200 text-sm leading-relaxed">
                      Representing our continued commitment to excellence across all services.
                    </p>
                  </div>
                </div>
              </div>
              
              <div className="mt-8 flex justify-end">
                <a 
                  href="/request-service"
                  className="bg-[#D32F2F] hover:bg-[#B71C1C] text-white px-8 py-3 rounded-[10px] font-bold transition-colors"
                >
                  Request Service
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Awards & Recognition Section */}
      <section className="py-16 sm:py-20 md:py-24 lg:py-28 bg-[#001233] relative overflow-hidden">
        {/* Decorative background glows */}
        <div className="absolute top-0 left-1/4 w-[28rem] h-[28rem] bg-[#002D72] opacity-25 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 right-1/4 w-80 h-80 bg-[#1e3a8a] opacity-20 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-6xl mx-auto px-4 sm:px-6 relative z-10">
          {/* Header */}
          <div className="text-center mb-10 sm:mb-14 lg:mb-16">
            <span className="inline-block text-xs sm:text-sm font-semibold tracking-widest uppercase text-[#FFB800] mb-3 sm:mb-4">
              Industry Recognition
            </span>
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold text-white mb-4">
              Awards &amp; <span className="text-[#FFB800]">Recognition</span>
            </h2>
            <p className="text-blue-200 text-sm sm:text-base md:text-lg max-w-2xl mx-auto">
              Our commitment to excellence has been recognized by industry leaders and our valued customers
            </p>
          </div>

          {/* Award Badge — centered hero card */}
          <div className="flex justify-center mb-12 sm:mb-16">
            <div className="relative">
              <div className="absolute -inset-6 sm:-inset-10 bg-gradient-to-r from-[#FFB800]/20 to-[#002D72]/30 rounded-full blur-3xl" />
              <div className="relative bg-white/10 backdrop-blur-sm border border-white/20 rounded-3xl p-8 sm:p-10 md:p-12 text-center w-72 sm:w-80 md:w-96 shadow-2xl">
                <div className="w-16 h-1 bg-gradient-to-r from-[#FFB800] to-[#FFF0A0] rounded-full mx-auto mb-6" />
                <Image
                  src="/angi.png"
                  alt="Angi Super Service Award 2025"
                  width={220}
                  height={220}
                  className="object-contain mx-auto w-36 h-36 sm:w-48 sm:h-48 md:w-52 md:h-52"
                />
                <h3 className="text-xl sm:text-2xl font-bold text-white mt-6 mb-2">
                  2025 Super Service Award
                </h3>
                <p className="text-blue-200 text-sm sm:text-base leading-relaxed">
                  Recognized by Angi for outstanding customer service and quality workmanship
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 max-w-3xl mx-auto text-center">
            {['Local roots since 1945', 'Kensington showroom', 'Sales, installation & service'].map(proof => <p key={proof} className="border-t-2 border-[#FFB800] pt-5 text-lg font-bold text-white">{proof}</p>)}
          </div>
        </div>
      </section>

      {/* Our Partnerships Section */}
      <section className="py-16 md:py-20 bg-white border-t border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="text-center max-w-2xl mx-auto mb-10 md:mb-12">
            <div className="inline-block bg-[#E6EDFF] text-[#002D72] text-xs font-semibold uppercase tracking-wide px-3 py-1 rounded-full mb-4">
              Bettar Partner Network
            </div>
            <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-3">
              Our Partnerships
            </h2>
            <p className="text-gray-600">
              We work alongside property managers, landlords, realtors, condo associations, and local businesses across the DMV — one trusted team for appliance repair, replacement, and installation.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 lg:gap-5 mb-10">
            {[
              {
                label: "Property Managers",
                icon: (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                ),
              },
              {
                label: "Landlords",
                icon: (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
                ),
              },
              {
                label: "Realtors",
                icon: (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                ),
              },
              {
                label: "Condo Associations",
                icon: (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 21V7a2 2 0 012-2h6a2 2 0 012 2v14M4 21V11a2 2 0 012-2h2a2 2 0 012 2v10M3 21h18M9 9h.01M9 13h.01M9 17h.01M16 9h.01M16 13h.01M16 17h.01" />
                ),
              },
              {
                label: "Local Businesses",
                icon: (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                ),
              },
            ].map((partner) => (
              <div
                key={partner.label}
                className="flex flex-col items-center text-center gap-3 bg-[#F8FAFF] rounded-2xl border border-gray-100 py-6 px-3 hover:border-[#002D72]/30 hover:shadow-md transition-all duration-300"
              >
                <div className="w-12 h-12 rounded-full bg-[#E6EDFF] flex items-center justify-center">
                  <svg className="w-6 h-6 text-[#002D72]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    {partner.icon}
                  </svg>
                </div>
                <span className="text-sm font-semibold text-gray-800">{partner.label}</span>
              </div>
            ))}
          </div>

          <div className="text-center">
            <Link
              href="/partnerships"
              className="inline-flex items-center justify-center px-7 py-3.5 rounded-full bg-[#D32F2F] text-white font-semibold hover:bg-[#B71C1C] transition-colors shadow-md"
            >
              Explore Partnerships
            </Link>
          </div>
        </div>
      </section>

      {/* What Our Customers Say Section */}
      <section className="bg-[#F0F5FF] overflow-x-hidden overflow-y-hidden">
        <div className="max-w-7xl mx-auto px-6 overflow-x-hidden">
          <GoogleReviews />
        </div>
      </section>

      {/* Frequently Asked Questions Section */}
      <section className="py-20 bg-white border-t border-gray-100">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-12">
            <span className="inline-block bg-[#E6EDFF] text-[#002D72] text-xs font-semibold px-3 py-1 rounded-full uppercase tracking-wider mb-4">FAQs</span>
            <h2 className="text-4xl md:text-5xl font-extrabold text-gray-900">
              Frequently Asked <span className="text-[#002D72]">Questions</span>
            </h2>
            <div className="h-1 w-16 bg-[#002D72] mx-auto mt-4 rounded-full" />
          </div>
          
          <div className="grid md:grid-cols-2 gap-8">
            {/* Left Column - FAQ Accordion */}
            <div className="space-y-4">
              {/* FAQ Item 1 */}
              <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100 hover:shadow-md hover:border-l-4 hover:border-l-[#002D72] transition-all duration-200 group">
                <div className="flex justify-between items-center w-full text-left font-bold text-lg text-[#111827] group-hover:text-[#002D72] transition-colors duration-200 mb-3">
                  What type of appliances do you service?
                  <svg 
                    className="w-5 h-5 text-[#002D72] transition-transform duration-200 group-hover:rotate-180" 
                    fill="none" 
                    stroke="currentColor" 
                    viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </div>
                <div className="text-[#6B7280] leading-relaxed transition-all duration-300 overflow-hidden max-h-0 opacity-0 group-hover:max-h-96 group-hover:opacity-100">
                  We handle all major home appliances — refrigerators, ovens, dishwashers, washers, dryers, and more. Our technicians work on many major brands; contact us about your model.
                </div>
              </div>

              {/* FAQ Item 2 */}
              <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100 hover:shadow-md hover:border-l-4 hover:border-l-[#002D72] transition-all duration-200 group">
                <div className="flex justify-between items-center w-full text-left font-bold text-lg text-[#111827] group-hover:text-[#002D72] transition-colors duration-200">
                  What areas do you cover?
                  <svg 
                    className="w-5 h-5 text-[#002D72] transition-transform duration-200 group-hover:rotate-180" 
                    fill="none" 
                    stroke="currentColor" 
                    viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </div>
                <div className="text-[#6B7280] leading-relaxed transition-all duration-300 overflow-hidden max-h-0 opacity-0 group-hover:max-h-96 group-hover:opacity-100">
                  We proudly serve Upper Northwest DC, Bethesda, Chevy Chase, Rockville, Kensington, Potomac, Olney, Brookville, Gaithersburg, Germantown, and surrounding Maryland areas.
                </div>
              </div>

              {/* FAQ Item 3 */}
              <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100 hover:shadow-md hover:border-l-4 hover:border-l-[#002D72] transition-all duration-200 group">
                <div className="flex justify-between items-center w-full text-left font-bold text-lg text-[#111827] group-hover:text-[#002D72] transition-colors duration-200">
                  Why should I choose Bettar Services?
                  <svg 
                    className="w-5 h-5 text-[#002D72] transition-transform duration-200 group-hover:rotate-180" 
                    fill="none" 
                    stroke="currentColor" 
                    viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </div>
                <div className="text-[#6B7280] leading-relaxed transition-all duration-300 overflow-hidden max-h-0 opacity-0 group-hover:max-h-96 group-hover:opacity-100">
                  We&apos;re family-owned, fully insured, and have been serving the community since 1945 with quality workmanship and trustworthy service.
                </div>
              </div>

              {/* FAQ Item 4 */}
              <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100 hover:shadow-md hover:border-l-4 hover:border-l-[#002D72] transition-all duration-200 group">
                <div className="flex justify-between items-center w-full text-left font-bold text-lg text-[#111827] group-hover:text-[#002D72] transition-colors duration-200">
                  Do you offer same-day appointments?
                  <svg 
                    className="w-5 h-5 text-[#002D72] transition-transform duration-200 group-hover:rotate-180" 
                    fill="none" 
                    stroke="currentColor" 
                    viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </div>
                <div className="text-[#6B7280] leading-relaxed transition-all duration-300 overflow-hidden max-h-0 opacity-0 group-hover:max-h-96 group-hover:opacity-100">
                  Yes, same-day service is available for most appliance repairs depending on availability.
                </div>
              </div>

              {/* FAQ Item 5 */}
              <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100 hover:shadow-md hover:border-l-4 hover:border-l-[#002D72] transition-all duration-200 group">
                <div className="flex justify-between items-center w-full text-left font-bold text-lg text-[#111827] group-hover:text-[#002D72] transition-colors duration-200">
                  Are your services insured and guaranteed?
                  <svg 
                    className="w-5 h-5 text-[#002D72] transition-transform duration-200 group-hover:rotate-180" 
                    fill="none" 
                    stroke="currentColor" 
                    viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </div>
                <div className="text-[#6B7280] leading-relaxed transition-all duration-300 overflow-hidden max-h-0 opacity-0 group-hover:max-h-96 group-hover:opacity-100">
                  Absolutely. All our services come with full insurance coverage and a satisfaction guarantee.
                </div>
              </div>
            </div>

            {/* Right Column - Contact Card */}
            <div className="bg-[#002D72] rounded-[20px] p-10 text-white shadow-lg" style={{boxShadow: '0 8px 25px rgba(0,45,114,0.25)'}}>
              <div className="flex flex-col items-center text-center h-full justify-center">
                {/* Speech Bubble Icon */}
                <div className="w-16 h-16 bg-white bg-opacity-20 rounded-full flex items-center justify-center mb-6">
          <Image
                    src="/comments-question (1).svg"
                    alt="Question Icon"
                    width={32}
                    height={32}
                    className="text-white"
                  />
                </div>

                <h3 className="text-2xl font-bold mb-4">You have different questions?</h3>
                
                <p className="text-[#E5E7EB] mb-8 leading-relaxed">
                  Our team will answer all your questions.<br />
                  We ensure a quick response.
                </p>

                {/* Phone Number */}
                <a href="tel:301-949-2500" className="flex items-center mb-8 hover:opacity-90 transition-opacity">
                  <svg className="w-6 h-6 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                  </svg>
                  <span className="text-xl font-bold">Call 301-949-2500</span>
                </a>

                {/* Contact Button */}
                <Link href="/contact" className="inline-block bg-[#D32F2F] hover:bg-[#B71C1C] text-white font-bold py-3 px-8 rounded-lg transition-colors">
                  Contact Us
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Latest Insights & Tips Section */}
      <section className="py-20 bg-gray-100">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid md:grid-cols-4 gap-8">
            {/* Call to Action Card */}
            <div className="bg-[#002D72] text-white p-8 rounded-lg shadow-lg flex flex-col justify-between">
              <h3 className="text-5xl font-bold mb-8">Latest insights & tips</h3>
              <Link href="/insights" className="bg-white text-[#002D72] font-bold py-3 px-6 rounded-full hover:bg-gray-100 transition-colors self-start text-center">
                View All
              </Link>
            </div>

            {/* Article Card 1 */}
            <Link 
              href="/insights/water-heater-repair-gaithersburg-md"
              className="bg-white rounded-lg shadow-lg hover:shadow-2xl transition-shadow duration-300 overflow-hidden group cursor-pointer block"
            >
              <div className="h-48 relative overflow-hidden">
                <Image
                  src="/insights/water-heater.jpg"
                  alt="Water Heater Repair"
                  fill
                  className="object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent"></div>
              </div>
              <div className="p-6">
                <p className="text-gray-500 text-sm mb-2">Plumbing Services</p>
                <h4 className="text-xl font-bold text-gray-800 mb-3 group-hover:text-[#002D72] transition-colors">Water Heater Repair Gaithersburg MD</h4>
                <p className="text-gray-600 text-sm mb-4">Expert water heater repair and replacement services in Gaithersburg. Same-day service available.</p>
                <p className="text-gray-500 text-xs">05 Feb 2026</p>
              </div>
            </Link>

            {/* Article Card 2 */}
            <Link 
              href="/insights/dishwasher-repair-buying-guide"
              className="bg-white rounded-lg shadow-lg hover:shadow-2xl transition-shadow duration-300 overflow-hidden group cursor-pointer block"
            >
              <div className="h-48 relative overflow-hidden">
                <Image
                  src="/insights/dishwasher.jpg"
                  alt="Dishwasher Repair Guide"
                  fill
                  className="object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent"></div>
              </div>
              <div className="p-6">
                <p className="text-gray-500 text-sm mb-2">Appliance Service</p>
                <h4 className="text-xl font-bold text-gray-800 mb-3 group-hover:text-[#002D72] transition-colors">Dishwasher Repair & Buying Guide</h4>
                <p className="text-gray-600 text-sm mb-4">Complete guide to dishwasher problems, repairs, and buying advice from local experts.</p>
                <p className="text-gray-500 text-xs">05 Feb 2026</p>
              </div>
            </Link>

            {/* Article Card 3 */}
            <Link 
              href="/insights/handyman-services-gaithersburg-bethesda"
              className="bg-white rounded-lg shadow-lg hover:shadow-2xl transition-shadow duration-300 overflow-hidden group cursor-pointer block"
            >
              <div className="h-48 relative overflow-hidden">
                <Image
                  src="/insights/handyman.jpg"
                  alt="Handyman Services"
                  fill
                  className="object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent"></div>
              </div>
              <div className="p-6">
                <p className="text-gray-500 text-sm mb-2">Home Improvement</p>
                <h4 className="text-xl font-bold text-gray-800 mb-3 group-hover:text-[#002D72] transition-colors">Professional Handyman Services</h4>
                <p className="text-gray-600 text-sm mb-4">Expert home repair and improvement services throughout Montgomery County.</p>
                <p className="text-gray-500 text-xs">07 Mar 2026</p>
              </div>
            </Link>
          </div>
        </div>
      </section>

      {/* Get In Touch Section */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-6">
          <h2 className="text-4xl md:text-5xl font-bold text-center text-black mb-12">
            Get In Touch
          </h2>
          
          {/* Main Container with Shadow */}
          <div className="bg-white rounded-[20px] shadow-lg overflow-hidden" style={{boxShadow: '0px 8px 25px rgba(0,0,0,0.05)'}}>
            <div className="grid md:grid-cols-2">
              {/* Left Column - Contact Info Card */}
              <div className="bg-[#002D72] text-white p-12 rounded-l-[20px]">
                <h3 className="text-2xl font-bold mb-6">Contact Us</h3>
                <p className="text-[#E5E7EB] mb-8 leading-relaxed">
                  We are committed to processing the information in order to contact you and talk.
                </p>
                
                <div className="space-y-6">
                  {/* Phone */}
                  <a href="tel:301-949-2500" className="flex items-center hover:opacity-90 transition-opacity">
                    <svg className="w-6 h-6 mr-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                    </svg>
                    <span className="text-lg font-bold">301-949-2500</span>
                  </a>
                  
                  {/* Email */}
                  <div className="flex items-center">
                    <svg className="w-6 h-6 mr-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 4.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                    </svg>
                    <a href="mailto:Info@bettarservices.com" className="text-lg hover:underline">Info@bettarservices.com</a>
                  </div>
                  
                  {/* Address */}
                  <div className="flex items-start">
                    <svg className="w-6 h-6 mr-4 mt-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                    <a href="https://www.google.com/maps/dir/?api=1&destination=10503+Wheatley+St,+Kensington,+MD+20895" target="_blank" rel="noopener noreferrer" className="text-lg hover:underline">
                      10503 Wheatley St, Kensington, MD 20895, United States
                    </a>
                  </div>

                  {/* Store Hours */}
                  <div className="flex items-center">
                    <svg className="w-6 h-6 mr-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <span className="text-lg">Mon–Fri: 8:00 AM – 5:00 PM</span>
                  </div>
                </div>
              </div>

              {/* Right Column - Contact Form */}
              <div className="bg-white p-12">
                <ContactForm />
              </div>
            </div>
          </div>
        </div>
      </section>

      <Footer />


    </div>
  );
}
