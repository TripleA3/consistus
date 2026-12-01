import {
  MagnifyingGlass,
  PaperPlaneTilt,
  ShieldCheck,
} from "@phosphor-icons/react/dist/ssr";
import type { Icon } from "@phosphor-icons/react";

const STEPS: { icon: Icon; title: string; text: string }[] = [
  {
    icon: MagnifyingGlass,
    title: "Find your favourites",
    text: "Browse celebrities and events by category, date or price.",
  },
  {
    icon: PaperPlaneTilt,
    title: "Request or book",
    text: "Ask for a personal video, invite a celebrity, or buy tickets in a few taps.",
  },
  {
    icon: ShieldCheck,
    title: "Pay safely",
    text: "Video payments are held until delivery. Event requests are only charged once accepted.",
  },
];

/** The lime explainer panel, with the brand's stripe motif in the corner. */
export function HowItWorks() {
  return (
    <section
      aria-labelledby="how-it-works"
      className="relative flex flex-col gap-7 overflow-hidden rounded-[28px] bg-cta p-[clamp(24px,5vw,48px)] text-indigo-900"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute -right-20 -top-20 size-[280px] rounded-full opacity-[0.12]"
        style={{
          background:
            "repeating-linear-gradient(45deg,var(--indigo-900) 0 10px,transparent 10px 28px)",
        }}
      />
      <h2 id="how-it-works" className="relative text-headline-sm tracking-[-0.02em]">
        How Fannero works
      </h2>
      <div className="relative grid gap-6 [grid-template-columns:repeat(auto-fit,minmax(220px,1fr))]">
        {STEPS.map((step) => (
          <div key={step.title} className="flex flex-col gap-2.5">
            <span className="grid size-12 place-items-center rounded-[14px] bg-indigo-900 text-lime-400">
              <step.icon size={22} weight="bold" />
            </span>
            <span className="text-[17px] font-bold">{step.title}</span>
            <span className="text-sm leading-[1.55] text-indigo-800">{step.text}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
