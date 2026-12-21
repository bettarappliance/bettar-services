import { ADDITIONAL_APPLIANCE_FEE_LABEL } from "@/lib/pricing";

type Props = {
  className?: string;
};

// Same-visit savings on a second appliance diagnostic. The discount amount is
// set by the technician at the visit, so no fixed coupon value is shown here.
export default function SecondApplianceOffer({ className = "" }: Props) {
  return (
    <section
      aria-labelledby="second-appliance-offer-heading"
      className={`relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#002D72] to-[#001233] p-6 sm:p-8 ${className}`}
    >
      <div className="absolute -top-20 -right-20 h-56 w-56 rounded-full bg-[#dc2626]/20 blur-3xl" aria-hidden="true" />

      <div className="relative z-10 flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
        <div className="max-w-2xl">
          <span className="mb-3 inline-block rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-white">
            Same-visit savings
          </span>
          <h3 id="second-appliance-offer-heading" className="mb-3 text-2xl font-bold text-white sm:text-3xl">
            Your second appliance could be diagnosed free
          </h3>
          <p className="text-blue-100">
            While our technician is at your home, have a second appliance checked too. The second appliance diagnostic is
            normally {ADDITIONAL_APPLIANCE_FEE_LABEL}, and your technician can take some or all of it off during the visit.
          </p>
          <p className="mt-3 font-semibold text-white">Just ask your technician during your visit.</p>
        </div>

        <div className="shrink-0 rounded-xl bg-[#D32F2F] px-6 py-4 text-center shadow-md">
          <p className="text-xs font-semibold uppercase tracking-wide text-white/85">Save up to</p>
          <p className="text-4xl font-extrabold text-white">{ADDITIONAL_APPLIANCE_FEE_LABEL}</p>
          <p className="text-xs text-white/85">on the 2nd appliance</p>
        </div>
      </div>

      <p className="relative z-10 mt-6 border-t border-white/15 pt-4 text-xs leading-relaxed text-blue-100/80">
        The discount amount is set by your technician at the visit. Applies only to a second appliance diagnosed on the
        same visit. One discount per diagnosis, single use, no cash value. Any diagnostic fee you pay is credited once
        toward that appliance&apos;s approved repair. A waived fee carries no repair credit.
      </p>
    </section>
  );
}
