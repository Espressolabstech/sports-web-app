import { useState } from "react";
import { Check, ChevronRight } from "lucide-react";
import { cn } from "../../utils/twMerge";
import { SYSTEMS, equivalents, nextSteps, officialLevel, tierFor } from "./padel-rating";
import { saveCoachingInterest, type RatedPlayer, type Verification } from "./rating-api";
import { ink, inkSoft, onInk, onInkMuted, accentBg } from "../events/manual/lib/event-theme";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "../../components/ui/sheet";
import type { RatingLayer } from "./RatingBadge";
import { RATING_COPY } from "./rating-copy";

export type Layer = RatingLayer | "retake" | null;

// The four skill answers shown in the skill-levels layer.
const SKILLS = [
  { q: "q3", name: "Rallies" }, { q: "q4", name: "Walls" }, { q: "q5", name: "Net and overhead" }, { q: "q6", name: "Match play" },
] as const;
const SKILL_VALUES = [1, 2, 3, 4, 5.5];

const line = { borderColor: "hsl(var(--event-on-ink) / 0.12)" };
const accent = "hsl(var(--event-accent))";
const ghostBtn = "flex h-12 w-full items-center justify-center gap-1 rounded-2xl border text-base font-semibold active:scale-[0.99]";
const primaryBtn = "flex h-14 w-full items-center justify-center gap-2 rounded-2xl text-base font-bold transition-transform active:scale-[0.98]";

/**
 * The layers behind the rating report card. Display-only: every value is
 * derived from the saved rating through the shared rating helper.
 */
export function RatingLayers({ layer, onLayer, player, verifications, onRetake }: {
  layer: Layer; onLayer: (l: Layer) => void; player?: RatedPlayer; verifications: Verification[]; onRetake: () => void;
}) {
  // Coaching interest is saved on PlayPass (once per device) so the team can pass it to Padel Duo.
  const [coaching, setCoaching] = useState<"idle" | "saving" | "done" | "error">("idle");
  const noteCoaching = () => { setCoaching("saving"); saveCoachingInterest().then(() => setCoaching("done"), () => setCoaching("error")); };
  if (!player) return null;
  const levels = verifications.filter((v) => v.playerId === player.id).map((v) => v.level);
  const official = officialLevel(levels);
  const shown = official ?? player.rating.level;
  const band = tierFor(shown).name;
  const tips = nextSteps(official ? { level: shown, fine: null } : player.rating);
  const eq = equivalents(shown);
  const given = player.rating.external;

  const head = {
    systems: { title: "How your level compares", text: `Where ${band} sits on other padel rating systems.` },
    next: { title: `To reach ${tips?.next ?? "the next level"}`, text: "Players one level up say these are true in most matches." },
    skills: { title: "Your skill levels", text: "From your own answers. Your weakest area holds your level back the most." },
    retake: { title: "Retake the questionnaire?", text: "It takes about two minutes. Your current level stays until you finish the new one." },
  }[layer ?? "skills"];

  const rows = SKILLS.map((k) => ({ ...k, value: player.rating.answers[k.q] }));
  const answered = rows.filter((r) => r.value !== undefined);
  const lowest = answered.length ? Math.min(...answered.map((r) => r.value as number)) : null;

  return (
    <Sheet open={layer !== null} onOpenChange={(o) => !o && onLayer(null)}>
      <SheetContent side="bottom" className="mx-auto max-h-[92dvh] max-w-md overflow-y-auto rounded-t-3xl border-0 px-5 pb-8 pt-6 [&>button:last-child]:flex [&>button:last-child]:h-11 [&>button:last-child]:w-11 [&>button:last-child]:items-center [&>button:last-child]:justify-center" style={{ ...ink, ...onInk }}>
        <SheetHeader className="pr-12 text-left">
          <SheetTitle className="text-2xl font-extrabold" style={onInk}>{head.title}</SheetTitle>
          <SheetDescription style={onInkMuted}>{head.text}</SheetDescription>
        </SheetHeader>

        {layer === "systems" && (
          <div className="mt-5 space-y-4">
            <ul className="divide-y rounded-2xl border" style={{ ...inkSoft, ...line }}>
              <li className="flex items-center justify-between gap-3 px-4 py-3.5" style={line}>
                <span className="text-[15px] font-bold" style={onInk}>PlayPass</span>
                <span className="text-[15px] font-bold" style={{ color: accent }}>{band}</span>
              </li>
              {[
                { name: "Playtomic", range: eq.playtomic, scale: "0 to 7" },
                { name: "Padel Mates", range: eq.playtomic, scale: "0 to 7" },
                { name: "LTA", range: eq.lta, scale: "1.0 to 7.0" },
                { name: "MATCHi", range: eq.matchi, scale: "1 to 10" },
              ].map((r) => (
                <li key={r.name} className="flex items-center justify-between gap-3 px-4 py-3.5" style={line}>
                  <span className="min-w-0">
                    <span className="block text-[15px] font-semibold" style={onInk}>{r.name}</span>
                    <span className="block text-xs" style={onInkMuted}>Scale {r.scale}</span>
                  </span>
                  <span className="shrink-0 text-[15px] font-semibold tabular-nums" style={onInk}>about {r.range}</span>
                </li>
              ))}
            </ul>
            {given && (
              <p className="text-sm" style={onInk}>
                <span style={onInkMuted}>You told us: </span>{SYSTEMS.find((x) => x.id === given.system)?.name} {given.value}
              </p>
            )}
            <p className="text-sm leading-relaxed" style={onInkMuted}>No official conversion exists between these systems, so treat every range as approximate.</p>
          </div>
        )}

        {layer === "next" && tips && (
          <div className="mt-5 space-y-5">
            <ol className="divide-y" style={line}>
              {tips.hints.map((h, i) => (
                <li key={h} className="flex gap-3 py-3.5" style={line}>
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold tabular-nums" style={{ background: "hsl(var(--event-accent) / 0.16)", color: accent }}>{i + 1}</span>
                  <span className="text-[15px] leading-snug" style={onInk}>{h}</span>
                </li>
              ))}
            </ol>
            <button className={ghostBtn} style={{ ...line, ...onInk }} onClick={() => onLayer("skills")}>See my skill levels <ChevronRight className="h-4 w-4" /></button>
          </div>
        )}

        {layer === "skills" && (
          <div className="mt-5 space-y-5">
            {!answered.length ? (
              <p className="text-sm leading-relaxed" style={onInkMuted}>You haven't played yet, so there are no skill levels to show. Get a few games in, then retake the questionnaire.</p>
            ) : (
              <ul className="divide-y" style={line}>
                {answered.map((r) => {
                  const idx = SKILL_VALUES.indexOf(r.value as number);
                  const copy = RATING_COPY[r.q]?.[String(r.value)];
                  return (
                    <li key={r.q} className="py-3.5" style={line}>
                      <div className="flex items-baseline justify-between gap-3">
                        <p className="text-[15px] font-bold" style={onInk}>{r.name}</p>
                        <p className="text-sm font-semibold" style={onInkMuted}>{tierFor(r.value as number).name}</p>
                      </div>
                      <div className="mt-2 grid grid-cols-5 gap-1.5" aria-hidden>
                        {SKILL_VALUES.map((_, i) => <div key={i} className="h-1.5 rounded-full" style={{ backgroundColor: i <= idx ? accent : "hsl(var(--event-on-ink) / 0.14)" }} />)}
                      </div>
                      <p className="mt-2 text-sm" style={onInkMuted}>{copy?.head}{r.value === lowest && answered.some((x) => x.value !== lowest) ? " · work on this first" : ""}</p>
                    </li>
                  );
                })}
              </ul>
            )}
            {tips && (
              <button className={ghostBtn} style={{ ...line, ...onInk }} onClick={() => onLayer("next")}>What it takes to reach {tips.next} <ChevronRight className="h-4 w-4 shrink-0" /></button>
            )}
            <div className="rounded-2xl border px-4 py-4" style={{ ...inkSoft, ...line }}>
              <p className="text-[15px] font-bold" style={onInk}>Interested in coaching?</p>
              <p className="mt-1 text-sm leading-relaxed" style={onInkMuted}>Our partnership with Padel Duo gets you 5% off your first session with them.</p>
              {coaching !== "done" ? (
                <>
                  <button className={cn(primaryBtn, "mt-4")} style={accentBg} disabled={coaching === "saving"} onClick={noteCoaching}>I'm interested in coaching</button>
                  {coaching === "error" ? <p role="status" className="mt-2 text-sm" style={onInkMuted}>Could not save. Try again.</p> : null}
                </>
              ) : (
                <p role="status" className="mt-4 flex items-start gap-2 text-sm" style={onInk}><Check className="mt-0.5 h-4 w-4 shrink-0" style={{ color: accent }} />Noted. We'll pass your interest to Padel Duo with your 5% off.</p>
              )}
            </div>
          </div>
        )}

        {layer === "retake" && (
          <div className="mt-6 space-y-3">
            <button className={primaryBtn} style={accentBg} onClick={onRetake}>Yes, retake it</button>
            <button className={cn(ghostBtn, "h-14")} style={{ ...line, ...onInk }} onClick={() => onLayer(null)}>Keep my rating</button>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
