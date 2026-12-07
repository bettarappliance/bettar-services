"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useEffect, useRef } from "react";

export default function Header() {
  const pathname = usePathname();

  const currentLink = (href: string, section = false) => {
    const matches = (root: string) => pathname === root || pathname?.startsWith(`${root}/`);

    if (pathname === href) return "page";
    if (href === "/services/appliances" && matches("/request-service")) return "location";
    if (href === "/services") {
      return !matches("/services/appliances") &&
        (matches(href) || (section && (matches("/gallery") || matches("/service-pricing"))))
        ? "location"
        : undefined;
    }
    if (section && href === "/partnerships" &&
      (matches("/commercial-institutional") || matches("/commercial-laundry"))) return "location";

    return href !== "/" && matches(href) ? "location" : undefined;
  };

  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const menuButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isMobileMenuOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsMobileMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [isMobileMenuOpen]);

  // Close mobile menu on resize to desktop (xl = 1280px)
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1280px)");
    const handler = () => setIsMobileMenuOpen(false);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  // Prevent body scroll when mobile menu is open
  useEffect(() => {
    if (isMobileMenuOpen) document.body.style.overflow = "hidden";
    else document.body.style.overflow = "";
    return () => { document.body.style.overflow = ""; };
  }, [isMobileMenuOpen]);

  const closeMobileMenu = () => setIsMobileMenuOpen(false);

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-[#002D72] text-white shadow-lg">
      <div className="max-w-[1600px] mx-auto relative flex items-center justify-between px-4 sm:px-6 xl:px-6 2xl:px-8 py-3 sm:py-4 xl:py-3 2xl:py-4 flex-nowrap min-h-[56px] sm:min-h-[64px]">

        {/* Logo — always left */}
        <Link href="/" className="flex items-center gap-2 sm:gap-3 hover:opacity-80 transition-opacity shrink-0" onClick={closeMobileMenu}>
          <Image
            src="/bettarlogo.png"
            alt="Bettar Logo"
            width={40}
            height={40}
            className="w-9 h-9 2xl:w-10 2xl:h-10"
          />
          <div className="flex flex-col leading-none">
            <span className="text-white font-bold text-xl sm:text-2xl xl:text-xl 2xl:text-2xl tracking-[0.28em] mr-[-0.28em]">BETTAR</span>
            <span className="text-white/90 font-medium text-[9px] sm:text-[10px] tracking-[0.18em] mt-0.5 whitespace-nowrap">APPLIANCE MASTER</span>
          </div>
        </Link>

        {/* Navigation — centered, only on xl+ (compact until 2xl) */}
        <nav aria-label="Main navigation" className="font-semibold hidden xl:flex items-center gap-0 2xl:gap-1 flex-nowrap text-sm mx-2 2xl:mx-4">
          <div className="relative group">
            <div className="flex items-center">
              <Link href="/appliances" aria-current={currentLink("/appliances")} className="text-white hover:text-gray-300 transition-colors flex items-center px-1.5 py-1.5 rounded whitespace-nowrap 2xl:px-2 [&[aria-current]]:bg-white/20 [&[aria-current]]:text-white">
                Appliances
              </Link>
              <svg className="w-4 h-4 ml-0.5 text-white shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </div>
            <div className="absolute top-full left-0 pt-2 w-64 opacity-0 invisible group-hover:opacity-100 group-hover:visible group-focus-within:opacity-100 group-focus-within:visible transition-all duration-200 z-50">
              <div className="bg-white rounded-lg shadow-lg py-2">
                <Link href="/appliances/refrigerators" aria-current={currentLink("/appliances/refrigerators")} className="block px-4 py-3 text-gray-700 hover:bg-gray-100 hover:text-[#1e3a8a] transition-colors [&[aria-current]]:bg-blue-50 [&[aria-current]]:text-[#002D72]">Refrigerators</Link>
                <Link href="/appliances/ice-makers" aria-current={currentLink("/appliances/ice-makers")} className="block px-4 py-3 text-gray-700 hover:bg-gray-100 hover:text-[#1e3a8a] transition-colors [&[aria-current]]:bg-blue-50 [&[aria-current]]:text-[#002D72]">Ice Maker</Link>
                <Link href="/appliances/dishwasher" aria-current={currentLink("/appliances/dishwasher")} className="block px-4 py-3 text-gray-700 hover:bg-gray-100 hover:text-[#1e3a8a] transition-colors [&[aria-current]]:bg-blue-50 [&[aria-current]]:text-[#002D72]">Dishwasher</Link>
                <Link href="/appliances/garbage-disposers" aria-current={currentLink("/appliances/garbage-disposers")} className="block px-4 py-3 text-gray-700 hover:bg-gray-100 hover:text-[#1e3a8a] transition-colors [&[aria-current]]:bg-blue-50 [&[aria-current]]:text-[#002D72]">Garbage Disposer</Link>
                <Link href="/appliances/trash-compactors" aria-current={currentLink("/appliances/trash-compactors")} className="block px-4 py-3 text-gray-700 hover:bg-gray-100 hover:text-[#1e3a8a] transition-colors [&[aria-current]]:bg-blue-50 [&[aria-current]]:text-[#002D72]">Trash Compactor</Link>
                <Link href="/appliances/range" aria-current={currentLink("/appliances/range")} className="block px-4 py-3 text-gray-700 hover:bg-gray-100 hover:text-[#1e3a8a] transition-colors [&[aria-current]]:bg-blue-50 [&[aria-current]]:text-[#002D72]">Range</Link>
                <Link href="/appliances/cooktops" aria-current={currentLink("/appliances/cooktops")} className="block px-4 py-3 text-gray-700 hover:bg-gray-100 hover:text-[#1e3a8a] transition-colors [&[aria-current]]:bg-blue-50 [&[aria-current]]:text-[#002D72]">Cooktops</Link>
                <Link href="/appliances/microwave" aria-current={currentLink("/appliances/microwave")} className="block px-4 py-3 text-gray-700 hover:bg-gray-100 hover:text-[#1e3a8a] transition-colors [&[aria-current]]:bg-blue-50 [&[aria-current]]:text-[#002D72]">Microwave</Link>
                <Link href="/appliances/washers" aria-current={currentLink("/appliances/washers")} className="block px-4 py-3 text-gray-700 hover:bg-gray-100 hover:text-[#1e3a8a] transition-colors [&[aria-current]]:bg-blue-50 [&[aria-current]]:text-[#002D72]">Washers</Link>
                <Link href="/appliances/dryer" aria-current={currentLink("/appliances/dryer")} className="block px-4 py-3 text-gray-700 hover:bg-gray-100 hover:text-[#1e3a8a] transition-colors [&[aria-current]]:bg-blue-50 [&[aria-current]]:text-[#002D72]">Clothes Dryer</Link>
                <Link href="/appliances/washer-dryer" aria-current={currentLink("/appliances/washer-dryer")} className="block px-4 py-3 text-gray-700 hover:bg-gray-100 hover:text-[#1e3a8a] transition-colors [&[aria-current]]:bg-blue-50 [&[aria-current]]:text-[#002D72]">Washer-Dryer</Link>
              </div>
            </div>
          </div>
          <Link href="/services/appliances" aria-current={currentLink("/services/appliances")} className="text-white hover:text-gray-300 transition-colors px-1.5 py-1.5 rounded whitespace-nowrap 2xl:px-2 [&[aria-current]]:bg-white/20 [&[aria-current]]:text-white">Repair</Link>
          <div className="relative group">
            <div className="flex items-center">
              <Link href="/services" aria-current={currentLink("/services", true)} className="text-white hover:text-gray-300 transition-colors flex items-center px-1.5 py-1.5 rounded whitespace-nowrap 2xl:px-2 [&[aria-current]]:bg-white/20 [&[aria-current]]:text-white">
                Home Services
              </Link>
              <svg className="w-4 h-4 ml-0.5 text-white shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </div>
            <div className="absolute top-full left-0 pt-2 w-64 opacity-0 invisible group-hover:opacity-100 group-hover:visible group-focus-within:opacity-100 group-focus-within:visible transition-all duration-200 z-50">
              <div className="bg-white rounded-lg shadow-lg py-2">
                <Link href="/services/renovations" aria-current={currentLink("/services/renovations")} className="block px-4 py-3 text-gray-700 hover:bg-gray-100 hover:text-[#1e3a8a] transition-colors [&[aria-current]]:bg-blue-50 [&[aria-current]]:text-[#002D72]">Renovations and Remodeling</Link>
                <Link href="/services/plumbing" aria-current={currentLink("/services/plumbing")} className="block px-4 py-3 text-gray-700 hover:bg-gray-100 hover:text-[#1e3a8a] transition-colors [&[aria-current]]:bg-blue-50 [&[aria-current]]:text-[#002D72]">Plumbing and Heating</Link>
                <Link href="/services/handyman" aria-current={currentLink("/services/handyman")} className="block px-4 py-3 text-gray-700 hover:bg-gray-100 hover:text-[#1e3a8a] transition-colors [&[aria-current]]:bg-blue-50 [&[aria-current]]:text-[#002D72]">Handyman Repair and Services</Link>
                <Link href="/gallery" aria-current={currentLink("/gallery")} className="block px-4 py-3 text-gray-700 hover:bg-gray-100 hover:text-[#1e3a8a] transition-colors [&[aria-current]]:bg-blue-50 [&[aria-current]]:text-[#002D72]">Project Gallery</Link>
                <Link href="/service-pricing" aria-current={currentLink("/service-pricing")} className="block px-4 py-3 text-gray-700 hover:bg-gray-100 hover:text-[#1e3a8a] transition-colors [&[aria-current]]:bg-blue-50 [&[aria-current]]:text-[#002D72]">Service Pricing</Link>
              </div>
            </div>
          </div>
          <Link href="/showroom" aria-current={currentLink("/showroom")} className="text-white hover:text-gray-300 transition-colors px-1.5 py-1.5 rounded whitespace-nowrap 2xl:px-2 [&[aria-current]]:bg-white/20 [&[aria-current]]:text-white">Showroom</Link>
          <Link href="/promotions" aria-current={currentLink("/promotions")} className="text-white hover:text-gray-300 transition-colors px-1.5 py-1.5 rounded whitespace-nowrap 2xl:px-2 [&[aria-current]]:bg-white/20 [&[aria-current]]:text-white">Promotions</Link>
          <div className="relative group">
            <div className="flex items-center">
              <Link href="/partnerships" aria-current={currentLink("/partnerships", true)} className="text-white hover:text-gray-300 transition-colors flex items-center px-1.5 py-1.5 rounded whitespace-nowrap 2xl:px-2 [&[aria-current]]:bg-white/20 [&[aria-current]]:text-white">
                For Business
              </Link>
              <svg className="w-4 h-4 ml-0.5 text-white shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </div>
            <div className="absolute top-full left-0 pt-2 w-64 opacity-0 invisible group-hover:opacity-100 group-hover:visible group-focus-within:opacity-100 group-focus-within:visible transition-all duration-200 z-50">
              <div className="bg-white rounded-lg shadow-lg py-2">
                <Link href="/partnerships" aria-current={currentLink("/partnerships")} className="block px-4 py-3 text-gray-700 hover:bg-gray-100 hover:text-[#1e3a8a] transition-colors [&[aria-current]]:bg-blue-50 [&[aria-current]]:text-[#002D72]">Property Managers</Link>
                <Link href="/commercial-institutional" aria-current={currentLink("/commercial-institutional")} className="block px-4 py-3 text-gray-700 hover:bg-gray-100 hover:text-[#1e3a8a] transition-colors [&[aria-current]]:bg-blue-50 [&[aria-current]]:text-[#002D72]">Institutional Supply &amp; RFQs</Link>
                <Link href="/commercial-laundry" aria-current={currentLink("/commercial-laundry")} className="block px-4 py-3 text-gray-700 hover:bg-gray-100 hover:text-[#1e3a8a] transition-colors [&[aria-current]]:bg-blue-50 [&[aria-current]]:text-[#002D72]">Commercial Laundry</Link>
              </div>
            </div>
          </div>
          <Link href="/about" aria-current={currentLink("/about")} className="text-white hover:text-gray-300 transition-colors px-1.5 py-1.5 rounded whitespace-nowrap 2xl:px-2 [&[aria-current]]:bg-white/20 [&[aria-current]]:text-white">About Us</Link>
          <Link href="/contact" aria-current={currentLink("/contact")} className="text-white hover:text-gray-300 transition-colors px-1.5 py-1.5 rounded whitespace-nowrap 2xl:px-2 [&[aria-current]]:bg-white/20 [&[aria-current]]:text-white">Contact Us</Link>
        </nav>

        {/* CTA — always right, only on xl+ */}
        <div className="hidden xl:flex items-center gap-2 2xl:gap-3 flex-nowrap shrink-0 pl-2 border-l border-white/30">
          <a href="tel:301-949-2500" aria-label="Call 301-949-2500" className="flex items-center gap-1.5 text-white hover:text-gray-200 transition-colors whitespace-nowrap text-sm 2xl:text-base">
            <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
            </svg>
            <span className="hidden 2xl:inline">301-949-2500</span>
          </a>
          <Link
            href="/request-service"
            className="bg-[#D32F2F] text-white px-3 py-1.5 2xl:px-5 2xl:py-2 rounded-lg hover:bg-[#B71C1C] transition-colors font-semibold whitespace-nowrap shrink-0 text-sm 2xl:text-base"
          >
            Schedule Repair
          </Link>
        </div>

        <a href="tel:301-949-2500" className="xl:hidden ml-auto mr-5 rounded-lg border border-white/40 px-3 py-2 text-sm font-semibold">Call us</a>

        {/* Mobile Menu Button */}
        <button
          type="button"
          className="xl:hidden text-white p-2 -m-2 rounded-lg hover:bg-white/10 transition-colors shrink-0"
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          aria-expanded={isMobileMenuOpen}
          ref={menuButtonRef}
          aria-controls="mobile-menu"
          aria-label={isMobileMenuOpen ? "Close menu" : "Open menu"}
        >
          {isMobileMenuOpen ? (
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          ) : (
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          )}
        </button>
      </div>

      {/* Mobile Menu */}
      {isMobileMenuOpen && (
        <div id="mobile-menu" className="xl:hidden px-4 sm:px-6 pb-6 pt-2 border-t border-white/20 bg-[#001a4d]">
          <nav aria-label="Main navigation" className="font-semibold flex flex-col gap-1 max-h-[calc(100vh-8rem)] overflow-y-auto">
            <Link href="/" aria-current={currentLink("/")} className="text-white hover:bg-white/10 py-3 px-3 rounded-lg transition-colors [&[aria-current]]:bg-white/20 [&[aria-current]]:text-white" onClick={closeMobileMenu}>Home</Link>
            <Link href="/appliances" aria-current={currentLink("/appliances")} className="text-white hover:bg-white/10 py-3 px-3 rounded-lg transition-colors [&[aria-current]]:bg-white/20 [&[aria-current]]:text-white" onClick={closeMobileMenu}>Appliances</Link>
            <Link href="/services/appliances" aria-current={currentLink("/services/appliances")} className="text-white hover:bg-white/10 py-3 px-3 rounded-lg transition-colors [&[aria-current]]:bg-white/20 [&[aria-current]]:text-white" onClick={closeMobileMenu}>Appliance Repair</Link>
            <Link href="/services" aria-current={currentLink("/services")} className="text-white hover:bg-white/10 py-3 px-3 rounded-lg transition-colors [&[aria-current]]:bg-white/20 [&[aria-current]]:text-white" onClick={closeMobileMenu}>Home Services</Link>
            <Link href="/service-pricing" aria-current={currentLink("/service-pricing")} className="text-white hover:bg-white/10 py-3 px-3 rounded-lg transition-colors [&[aria-current]]:bg-white/20 [&[aria-current]]:text-white" onClick={closeMobileMenu}>Service Pricing</Link>
            <Link href="/gallery" aria-current={currentLink("/gallery")} className="text-white hover:bg-white/10 py-3 px-3 rounded-lg transition-colors [&[aria-current]]:bg-white/20 [&[aria-current]]:text-white" onClick={closeMobileMenu}>Project Gallery</Link>
            <Link href="/showroom" aria-current={currentLink("/showroom")} className="text-white hover:bg-white/10 py-3 px-3 rounded-lg transition-colors [&[aria-current]]:bg-white/20 [&[aria-current]]:text-white" onClick={closeMobileMenu}>Showroom</Link>
            <Link href="/promotions" aria-current={currentLink("/promotions")} className="text-white hover:bg-white/10 py-3 px-3 rounded-lg transition-colors [&[aria-current]]:bg-white/20 [&[aria-current]]:text-white" onClick={closeMobileMenu}>Promotions</Link>
            <Link href="/partnerships" aria-current={currentLink("/partnerships")} className="text-white hover:bg-white/10 py-3 px-3 rounded-lg transition-colors [&[aria-current]]:bg-white/20 [&[aria-current]]:text-white" onClick={closeMobileMenu}>Property Managers</Link>
            <Link href="/commercial-institutional" aria-current={currentLink("/commercial-institutional")} className="text-white hover:bg-white/10 py-3 px-3 rounded-lg transition-colors [&[aria-current]]:bg-white/20 [&[aria-current]]:text-white" onClick={closeMobileMenu}>Institutional Supply &amp; RFQs</Link>
            <Link href="/commercial-laundry" aria-current={currentLink("/commercial-laundry")} className="text-white hover:bg-white/10 py-3 px-3 rounded-lg transition-colors [&[aria-current]]:bg-white/20 [&[aria-current]]:text-white" onClick={closeMobileMenu}>Commercial Laundry</Link>
            <Link href="/about" aria-current={currentLink("/about")} className="text-white hover:bg-white/10 py-3 px-3 rounded-lg transition-colors [&[aria-current]]:bg-white/20 [&[aria-current]]:text-white" onClick={closeMobileMenu}>About Us</Link>
            <Link href="/contact" aria-current={currentLink("/contact")} className="text-white hover:bg-white/10 py-3 px-3 rounded-lg transition-colors [&[aria-current]]:bg-white/20 [&[aria-current]]:text-white" onClick={closeMobileMenu}>Contact Us</Link>
            <div className="pt-4 mt-2 border-t border-white/20 space-y-3">
              <a href="tel:301-949-2500" className="flex items-center gap-2 py-3 px-3 text-white hover:bg-white/10 rounded-lg transition-colors" onClick={closeMobileMenu}>
                <svg className="w-5 h-5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                </svg>
                <span className="text-sm">301-949-2500</span>
              </a>
              <div className="flex items-center gap-2 py-2 px-3 text-white/90 text-sm">
                <svg className="w-5 h-5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
                <span>Kensington, MD</span>
              </div>
              <Link 
                href="/request-service"
                className="block w-full text-center bg-[#D32F2F] text-white py-3 px-6 rounded-lg hover:bg-[#B71C1C] transition-colors font-semibold"
                onClick={closeMobileMenu}
              >
                Schedule Repair
              </Link>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
