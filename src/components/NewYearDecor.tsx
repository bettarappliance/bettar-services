import Link from "next/link";

// New Year 2027 seasonal decor. To remove after the season: delete this file
// and the <NewYearConfetti />, <NewYearBanner />, <NewYearFooter /> and
// <NewYearPill /> lines that use it (and the HideOnTeamPages wrappers around them).

const confetti = ["#d4af37", "#f6d783", "#ffffff", "#D32F2F", "#9fc3ff"];

export function NewYearConfetti() {
  return (
    <div className="bettar-ny-confetti" aria-hidden="true">
      <style>{`
        .bettar-ny-confetti{position:fixed;inset:0;pointer-events:none;overflow:hidden;z-index:101}
        .bettar-ny-confetti span{position:absolute;top:-12px;width:7px;height:11px;border-radius:2px;opacity:.75;animation:bettar-ny-fall var(--d) linear infinite}
        @media (max-width:767px){.bettar-ny-confetti span:nth-child(n+9){display:none}}
        @keyframes bettar-ny-fall{from{top:-12px;transform:rotate(0deg)}to{top:100%;transform:translateX(14px) rotate(320deg)}}
        @media (prefers-reduced-motion:reduce){.bettar-ny-confetti{display:none}}
      `}</style>
      {Array.from({ length: 18 }, (_, i) => (
        <span
          key={i}
          style={{
            left: `${(i + 0.5) / 18 * 100}%`,
            background: confetti[i % confetti.length],
            animationDelay: `-${i * 1.3}s`,
            "--d": `${7 + (i % 4)}s`,
          } as React.CSSProperties}
        />
      ))}
    </div>
  );
}

export function NewYearBanner() {
  return (
    <aside
      aria-label="Happy New Year from Bettar"
      className="relative z-[1] border-b-[3px] border-[#d4af37] bg-gradient-to-r from-[#001233] via-[#002D72] to-[#001233] px-4 py-4 text-center text-sm leading-relaxed text-white"
    >
      <strong className="block text-lg text-[#f6d783]">Happy New Year from Bettar!</strong>
      Here&apos;s to a Bettar 2027. Appliance sales, delivery, installation and repair from your local experts since 1945.{" "}
      <a href="tel:3019492500" className="underline underline-offset-2">Call 301-949-2500</a>
    </aside>
  );
}

export function NewYearFooter() {
  return (
    <aside className="border-t-4 border-[#d4af37] bg-gradient-to-r from-[#001233] via-[#002D72] to-[#001233] px-4 py-6 text-center text-white">
      <strong className="mb-1 block text-xl text-[#f6d783]">Thank you for a wonderful 2026</strong>
      Wishing our neighbors a happy, healthy 2027.
      <div className="mt-1">
        <Link href="/appliances" className="underline">Shop appliances</Link> ·{" "}
        <Link href="/request-service" className="underline">Schedule repair</Link>
      </div>
    </aside>
  );
}

export function NewYearPill() {
  return (
    <div className="inline-flex items-center gap-2 rounded-full border border-[#d4af37] bg-[#001233] px-4 py-2 text-sm font-bold text-[#f6d783]">
      Happy New Year 2027 · Since 1945
    </div>
  );
}
