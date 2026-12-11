import type { ReactNode } from "react";
import { cn } from "../../utils/twMerge";
import { onInk, onInkMuted, accentBg } from "../events/manual/lib/event-theme";

export const line = { borderColor: "hsl(var(--event-on-ink) / 0.12)" };
// Surfaces shared by the profile screens: frosted glass over the backdrop, and solid white for emphasis.
export const glass = { backgroundColor: "hsl(var(--event-on-ink) / 0.1)", borderColor: "hsl(var(--event-on-ink) / 0.2)" };
/** Liquid glass: a clear, blurred pane with a bright top edge. Needs the Backdrop behind it to have something to refract. */
export const liquid = {
  backgroundImage: "linear-gradient(140deg, hsl(var(--event-on-ink) / 0.17), hsl(var(--event-on-ink) / 0.05) 42%, hsl(var(--event-on-ink) / 0.1))",
  borderColor: "hsl(var(--event-on-ink) / 0.2)",
  boxShadow: "inset 0 1px 0 hsl(var(--event-on-ink) / 0.38), inset 0 -1px 0 hsl(var(--event-on-ink) / 0.06), 0 22px 44px -24px hsl(var(--event-ink))",
};
export const liquidCls = "rounded-[1.75rem] border backdrop-blur-2xl backdrop-saturate-150";
export const solidLight = { backgroundColor: "hsl(var(--event-on-ink))", borderColor: "hsl(var(--event-on-ink))", color: "hsl(var(--event-ink))" };
export const glassBtn = "flex h-11 w-11 items-center justify-center rounded-full border backdrop-blur-xl active:opacity-70";
export const heading = "text-[1.75rem] font-extrabold leading-none tracking-tight";
export const accent = "hsl(var(--event-accent))";
export const primaryBtn = "flex h-14 w-full items-center justify-center gap-2 rounded-2xl text-base font-bold transition-transform active:scale-[0.98]";
export const ghostBtn = "flex h-12 w-full items-center justify-center gap-1.5 rounded-2xl border text-[15px] font-semibold active:scale-[0.99]";
/** A filled glass field: soft fill, hairline edge, lime edge when focused. Pair with style={field}. */
export const inputCls = "h-[52px] w-full rounded-2xl border px-4 text-base font-medium outline-none transition-colors placeholder:font-normal placeholder:opacity-40 focus:border-[hsl(var(--event-accent))]";
export const field = { backgroundColor: "hsl(var(--event-on-ink) / 0.07)", borderColor: "hsl(var(--event-on-ink) / 0.14)" };

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-2 block text-[13px] font-semibold" style={onInkMuted}>{label}</span>
      {children}
      {hint && <span className="mt-1.5 block text-xs" style={onInkMuted}>{hint}</span>}
    </label>
  );
}

/** Small option sets as tappable pills instead of a dropdown; tapping the chosen one clears it when allowed. */
export function Chips({ label, options, value, onChange, clearable = false }: {
  label: string; options: readonly string[]; value: string; onChange: (v: string) => void; clearable?: boolean;
}) {
  return (
    <div role="group" aria-label={label}>
      <span className="mb-2 block text-[13px] font-semibold" style={onInkMuted}>{label}</span>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => {
          const on = o === value;
          return (
            <button key={o} type="button" aria-pressed={on} onClick={() => onChange(on && clearable ? "" : o)}
              className="min-h-[44px] rounded-full border px-4 text-sm font-semibold transition-colors active:scale-[0.97]"
              style={on ? { ...accentBg, borderColor: accent } : { ...field, ...onInk }}>{o}</button>
          );
        })}
      </div>
    </div>
  );
}

/**
 * The atmosphere behind every profile screen. A photo is only ever shown here heavily blurred, so any crop
 * or resolution gives the same mood; without one, the brand colours and court lines stand in.
 */
export function Backdrop({ photo }: { photo?: string }) {
  const blob = "absolute rounded-full blur-3xl";
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      <div className="absolute inset-x-0 top-0 h-[36rem] overflow-hidden" style={{ maskImage: "linear-gradient(to bottom, black 60%, transparent)", WebkitMaskImage: "linear-gradient(to bottom, black 60%, transparent)" }}>
        {photo ? (
          <img src={photo} alt="" className="absolute inset-0 h-full w-full scale-150 object-cover opacity-80 blur-3xl saturate-150" />
        ) : (
          <div className="absolute inset-0" style={{ background: "linear-gradient(160deg, hsl(var(--event-teal)), hsl(var(--event-ink-soft)) 55%, hsl(var(--event-ink)))" }} />
        )}
        <div className="absolute inset-0" style={{ background: "linear-gradient(to bottom, hsl(var(--event-ink) / 0.35), hsl(var(--event-ink) / 0.1) 30%, hsl(var(--event-ink) / 0.7) 80%, hsl(var(--event-ink)))" }} />
      </div>
      <div className={cn(blob, "-right-24 -top-24 h-80 w-80")} style={{ backgroundColor: "hsl(var(--event-accent) / 0.28)" }} />
      <div className={cn(blob, "-left-28 top-56 h-72 w-72")} style={{ backgroundColor: "hsl(var(--event-teal) / 0.55)" }} />
      {/* Colour further down the page, so the glass panels there have something to pick up. */}
      <div className={cn(blob, "-right-20 top-[30rem] h-72 w-72")} style={{ backgroundColor: "hsl(var(--event-teal) / 0.6)" }} />
      <div className={cn(blob, "-left-24 top-[40rem] h-64 w-64")} style={{ backgroundColor: "hsl(var(--event-accent) / 0.16)" }} />
      <div className={cn(blob, "-right-16 top-[52rem] h-64 w-64")} style={{ backgroundColor: "hsl(var(--event-teal) / 0.35)" }} />
      <svg viewBox="0 0 200 300" preserveAspectRatio="xMidYMid slice" className="absolute inset-x-0 top-0 h-[36rem] w-full" style={{ color: "hsl(var(--event-on-ink) / 0.07)" }}>
        <g fill="none" stroke="currentColor" strokeWidth="1" transform="rotate(-14 100 150)"><rect x="30" y="-20" width="140" height="300" /><path d="M30 130h140M100 50v160M30 50h140M30 210h140" /></g>
      </svg>
    </div>
  );
}
