// The padel level questionnaire (from the prototype). Answers go to PlayPass, which scores them; the result shows on the profile.
import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, Check, ChevronRight, Zap, Sprout, Timer, CalendarRange, Flame, Crown, CircleSlash, Smile, Repeat, Medal, Users, Swords, MapPin, Trophy, Star, ShieldCheck, type LucideIcon } from "lucide-react";

// Rating system icon set: Lucide, 1.75 stroke, inside gradient rounded tiles.
const OPTION_ICONS: Record<string, LucideIcon> = {
  never: Sprout, lt3m: Timer, "3to12m": CalendarRange, "1to3y": Flame, gt3y: Crown,
  no: CircleSlash, casual: Smile, regular: Repeat, competitive: Medal,
  friendly: Users, social: Swords, club: MapPin, semis: Trophy, national: Star,
};
import { cn } from "../../utils/twMerge";
import { QUESTIONS, CHECKS, FREQUENCY, SYSTEMS, scoreRating, placement, canGoHigher, canGoLower, tierFor, equivalents, nextSteps, type Answers, type ExternalSystem } from "./padel-rating";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getMyRating, saveMyRating, type MyRating } from "./rating-api";
import { ink, inkSoft, onInk, onInkMuted, accentBg } from "../events/manual/lib/event-theme";
import { RatingCard, RatingActions, RatingHero, BandLadder } from "./RatingBadge";
import { QUESTION_GLYPHS } from "./RatingGlyphs";
import { RATING_COPY, CHECK_COPY, FREQUENCY_COPY } from "./rating-copy";
import { RatingLayers, type Layer } from "./RatingLayers";

type Step = "intro" | number | "result" | "done";

const line = { borderColor: "hsl(var(--event-on-ink) / 0.12)" };
const accent = "hsl(var(--event-accent))";
const pureWhite = "hsl(var(--event-on-ink))";

export default function RatingSurvey() {
  const nav = useNavigate();
  const [params] = useSearchParams();
  // Registration (and other screens) can send the player here and get them back: only paths inside the app.
  const asked = params.get("returnTo");
  const returnTo = asked && asked.startsWith("/") && !asked.startsWith("//") ? asked : null;
  const queryClient = useQueryClient();
  const { data: store, isLoading } = useQuery({ queryKey: ["my-padel-rating"], queryFn: getMyRating });
  const mine = store?.player ?? undefined;
  const [step, setStep] = useState<Step>("intro");
  // A player who already has a rating opens on it, unless another screen sent them to (re)take it.
  const [opened, setOpened] = useState(false);
  useEffect(() => {
    if (opened || isLoading) return;
    setOpened(true);
    if (mine && !returnTo) setStep("done");
  }, [opened, isLoading, mine, returnTo]);
  const [a, setA] = useState<Record<string, string | number>>({});
  const [ck, setCk] = useState<number[]>([]);
  const [pt, setPt] = useState("");
  const [ptOpen, setPtOpen] = useState(false);
  const [sys, setSys] = useState<ExternalSystem>("playtomic");
  const [layer, setLayer] = useState<Layer>(null);

  const never = a.q1 === "never";
  const qCount = never ? 2 : QUESTIONS.length;
  // Fine-tune adds three checks for the one boundary the answers point at.
  const total = never ? 2 : QUESTIONS.length + 3;
  const system = SYSTEMS.find((x) => x.id === sys)!;
  const ptValid = ptOpen && pt.trim() !== "" && !Number.isNaN(Number(pt));
  const external = ptValid ? { system: sys, value: Math.min(system.max, Math.max(system.min, Number(pt))) } : null;
  const answers = a as unknown as Answers;
  const boundary = typeof step === "number" && step >= qCount ? placement(answers, external).boundary : null;
  const result = step === "result" ? scoreRating(answers, external, ck) : null;
  const steps = result ? nextSteps(result) : null;

  const back = () => {
    if (step === "intro" || step === "done") return returnTo ? nav(returnTo) : nav(-1);
    if (step === 0) return setStep("intro");
    if (typeof step === "number") return setStep(step - 1);
    if (step === "result") return setStep(total - 1);
  };

  const pick = (qi: number, v: string | number) => {
    const next = { ...a, [QUESTIONS[qi].id]: v };
    setA(next);
    const len = next.q1 === "never" ? 2 : QUESTIONS.length + 3;
    if (qi + 1 === QUESTIONS.length) setCk([]);
    setTimeout(() => setStep(qi + 1 < len ? qi + 1 : "result"), 160);
  };

  const pickCheck = (i: number, v: number) => {
    const next = [...ck]; next[i] = v; setCk(next);
    setTimeout(() => setStep(i + 1 < 3 ? QUESTIONS.length + i + 1 : "result"), 160);
  };

  const save = useMutation({
    mutationFn: (dir: "same" | "lower" | "higher") => saveMyRating({ answers, external, checks: ck, adjust: dir }),
    onSuccess: ({ player }) => {
      queryClient.setQueryData<MyRating>(["my-padel-rating"], (prev) => ({ player, verifications: prev?.verifications ?? [] }));
      if (returnTo) return nav(returnTo);
      setStep("done");
    },
  });
  const confirm = (dir: "same" | "lower" | "higher") => { if (result && !save.isPending) save.mutate(dir); };

  const ghostBtn = "flex h-14 w-full items-center justify-center rounded-2xl border text-base font-semibold transition-colors active:scale-[0.99] disabled:opacity-40";
  const primaryBtn = "flex h-14 w-full items-center justify-center gap-2 rounded-2xl text-base font-bold transition-transform active:scale-[0.98]";

  return (
    <div className="min-h-screen" style={{ ...ink, ...onInk }}>
      <header className="sticky top-0 z-10 flex h-16 items-center gap-2 border-b px-2" style={{ ...ink, ...line }}>
        <button onClick={back} aria-label="Back" className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-white/10"><ArrowLeft className="h-5 w-5" /></button>
        <h1 className="text-lg font-bold">Padel level</h1>
        {typeof step === "number" && (
          <span className="ml-auto pr-3 text-sm font-semibold tabular-nums" style={onInkMuted}>
            <span style={{ color: accent }}>{step + 1}</span> / {total}
          </span>
        )}
      </header>
      {typeof step === "number" && (
        <div className="flex gap-1 px-5 pt-3">
          {Array.from({ length: total }, (_, i) => (
            <div key={i} className="h-1.5 flex-1 rounded-full transition-colors duration-300"
              style={{ backgroundColor: i <= step ? accent : "hsl(var(--event-on-ink) / 0.12)" }} />
          ))}
        </div>
      )}

      <main className="mx-auto max-w-md px-5 pb-24">
        {isLoading && <p className="pt-16 text-center text-sm" style={onInkMuted}>Loading your rating…</p>}
        {step === "intro" && !isLoading && (
          <div className="space-y-6">
            <div className="relative -mx-5 flex min-h-[340px] items-end overflow-hidden px-5 pb-6">
              <div aria-hidden className="absolute inset-0" style={{ background: "radial-gradient(120% 80% at 85% 0%, hsl(var(--event-accent) / 0.35), transparent 55%), radial-gradient(90% 70% at 0% 60%, hsl(var(--event-teal) / 0.6), transparent 65%), hsl(var(--event-ink-soft))" }} />
              <div className="absolute inset-0" style={{ background: "linear-gradient(to top, hsl(var(--event-ink)) 8%, hsl(var(--event-ink) / 0.55) 55%, hsl(var(--event-ink) / 0.15))" }} />
              <div className="relative">
                <span className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider" style={accentBg}><Zap className="h-3.5 w-3.5" />10 quick questions</span>
                <h2 className="mt-3 text-5xl font-black uppercase italic leading-[0.95] tracking-tight">Find your<br />level</h2>
              </div>
            </div>
            <p className="text-lg" style={onInkMuted}>So you play people at your level. Answer for a normal day on court, not your best one.</p>
            {!ptOpen ? (
              <button onClick={() => setPtOpen(true)} className="flex min-h-[44px] w-full items-center justify-between text-sm font-medium" style={onInkMuted}>
                Already have a level somewhere else? <ChevronRight className="h-4 w-4" />
              </button>
            ) : (
              <div className="space-y-3">
                <p className="text-sm font-medium" style={onInkMuted}>Where is your level from?</p>
                <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Rating system">
                  {SYSTEMS.map((x) => (
                    <button key={x.id} aria-pressed={sys === x.id} onClick={() => { setSys(x.id); setPt(""); }}
                      className="h-11 shrink-0 rounded-full border px-4 text-sm font-semibold"
                      style={sys === x.id ? { borderColor: pureWhite, color: pureWhite, background: "hsl(var(--event-on-ink) / 0.1)" } : { ...line, ...onInkMuted }}>
                      {x.name}
                    </button>
                  ))}
                </div>
                <input type="number" inputMode="decimal" step={system.step} min={system.min} max={system.max} value={pt} onChange={(e) => setPt(e.target.value)}
                  aria-label={`${system.name} level`} placeholder={`${system.name} level, e.g. ${system.example}`}
                  className="h-12 w-full rounded-xl border bg-transparent px-4 text-base outline-none placeholder:opacity-50" style={{ ...inkSoft, ...line }} />
                <p className="text-xs" style={onInkMuted}>Optional. It gives us a starting point; your answers decide your level.</p>
              </div>
            )}
            <button className={primaryBtn} style={accentBg} onClick={() => setStep(0)}>Let's go <ChevronRight className="h-5 w-5" /></button>
          </div>
        )}

        {typeof step === "number" && step >= qCount && boundary !== null && (() => {
          const i = step - QUESTIONS.length;
          const check = CHECKS[boundary][i];
          const copy = CHECK_COPY[check.id];
          return (
            <div key={step} className="space-y-5 pt-5 animate-in fade-in slide-in-from-right-4 duration-300">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.18em]" style={{ color: accent }}>Fine-tune · how often is this true?</p>
                <h2 className="mt-2 text-3xl font-extrabold leading-tight tracking-tight">{check.label}</h2>
                {copy && <p className="mt-2 text-[15px] leading-snug" style={onInkMuted}>{copy}</p>}
              </div>
              <div className="space-y-2.5">
                {FREQUENCY.map((f) => {
                  const sel = ck[i] === f.value;
                  return (
                    <button key={f.value} onClick={() => pickCheck(i, f.value)}
                      className="relative flex min-h-[68px] w-full items-center gap-4 overflow-hidden rounded-2xl border px-4 py-3 text-left transition-all duration-200 active:scale-[0.98]"
                      style={sel
                        ? { borderColor: accent, background: "linear-gradient(135deg, hsl(var(--event-accent) / 0.18), hsl(var(--event-ink-soft)) 80%)" }
                        : { borderColor: "hsl(var(--event-on-ink) / 0.08)", background: "linear-gradient(145deg, hsl(var(--event-ink-soft)), hsl(var(--event-ink)) 90%)" }}>
                      <span className="flex h-11 w-11 shrink-0 items-end justify-center gap-1 pb-2.5" aria-hidden>
                        {[0, 1, 2, 3].map((b) => (
                          <span key={b} className="w-1.5 rounded-full" style={{ height: 6 + b * 5, backgroundColor: b <= f.value ? (sel ? accent : pureWhite) : "hsl(var(--event-on-ink) / 0.18)" }} />
                        ))}
                      </span>
                      <span className="flex-1">
                        <span className="block text-[15px] font-bold leading-snug" style={{ color: pureWhite }}>{f.label}</span>
                        <span className="mt-1 block text-[13px] leading-snug" style={onInkMuted}>{FREQUENCY_COPY[f.value]}</span>
                      </span>
                      {sel && <Check className="h-5 w-5 shrink-0" style={{ color: accent }} />}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })()}

        {typeof step === "number" && step < qCount && (() => {
          const q = QUESTIONS[step];
          return (
            <div key={step} className="space-y-5 pt-5 animate-in fade-in slide-in-from-right-4 duration-300">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.18em]" style={{ color: accent }}>{q.part}</p>
                <h2 className="mt-2 text-3xl font-extrabold leading-tight tracking-tight">{q.title}</h2>
              </div>
              {/* One answer per row: the headline reads first in white, the
                  supporting line stays off-white, so nothing competes. */}
              <div className="space-y-2.5">

                {q.options.map((o, i) => {
                  const v = o.value ?? o.id;
                  const sel = a[q.id] === v;
                  const Icon = OPTION_ICONS[o.id];
                  const glyph = QUESTION_GLYPHS[q.id]?.[o.id];
                  const copy = RATING_COPY[q.id]?.[o.id] ?? { head: o.label };
                  return (
                    <button key={o.id} onClick={() => pick(step, v)}
                      className={cn("relative flex w-full items-center gap-4 overflow-hidden rounded-2xl border px-4 py-3 text-left transition-all duration-200 active:scale-[0.98]",
                        glyph ? "min-h-[86px]" : "min-h-[68px]")}

                      style={sel
                        ? { borderColor: accent, background: "linear-gradient(135deg, hsl(var(--event-accent) / 0.18), hsl(var(--event-ink-soft)) 80%)", boxShadow: "0 10px 28px -16px hsl(var(--event-accent) / 0.55)" }
                        : { borderColor: "hsl(var(--event-on-ink) / 0.08)", background: "linear-gradient(145deg, hsl(var(--event-ink-soft)), hsl(var(--event-ink)) 90%)" }}>
                      {glyph ? (
                        <span className="flex h-16 w-16 shrink-0 items-center justify-center" style={{ color: sel ? accent : pureWhite }}>
                          {glyph}
                        </span>
                      ) : Icon ? (
                        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl"
                          style={sel ? accentBg : { background: "linear-gradient(135deg, hsl(var(--event-on-ink) / 0.14), hsl(var(--event-on-ink) / 0.04))", color: pureWhite }}>
                          <Icon className="h-5 w-5" strokeWidth={1.75} />
                        </span>
                      ) : (
                        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-sm font-bold"
                          style={sel ? accentBg : { background: "linear-gradient(135deg, hsl(var(--event-on-ink) / 0.14), hsl(var(--event-on-ink) / 0.04))", ...onInkMuted }}>
                          {String.fromCharCode(65 + i)}
                        </span>
                      )}
                      <span className="flex-1">
                        <span className="block text-[15px] font-bold leading-snug" style={{ color: pureWhite }}>{copy.head}</span>
                        {copy.detail && <span className="mt-1 block text-[13px] leading-snug" style={onInkMuted}>{copy.detail}</span>}
                      </span>
                      {sel && <Check className="h-5 w-5 shrink-0" style={{ color: accent }} />}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })()}

        {result && (
          <div className="space-y-6 pt-8 animate-in fade-in zoom-in-95 duration-300">
            <div className="relative overflow-hidden rounded-3xl p-6" style={{ ...inkSoft, border: `1px solid hsl(var(--event-accent) / 0.4)` }}>
              <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full blur-3xl" style={{ backgroundColor: "hsl(var(--event-accent) / 0.25)" }} />
              <div className="relative"><RatingHero level={result.level} /></div>
              <div className="relative mt-6"><BandLadder level={result.level} /></div>
              <p className="relative mt-4" style={onInkMuted}>{tierFor(result.level).desc}</p>
              <p className="relative mt-4 border-t pt-3 text-xs" style={{ ...line, ...onInkMuted }}>About {equivalents(result.level).line}</p>
            </div>
            {steps && (
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.18em]" style={onInkMuted}>To reach {steps.next}</p>
                <ul className="mt-2 space-y-1.5 text-sm" style={onInk}>
                  {steps.hints.map((h) => <li key={h} className="flex gap-2"><span style={onInkMuted}>·</span>{h}</li>)}
                </ul>
              </div>
            )}
            {result.flags.includes("external_mismatch") && external && (
              <p className="text-sm" style={onInkMuted}>Your answers and your {system.name} level are more than a band apart, so a rater may take a look.</p>
            )}
            <h3 className="text-xl font-extrabold">Does this sound like you?</h3>
            <div className="space-y-3">
              <button className={primaryBtn} style={accentBg} onClick={() => confirm("same")}>Yes, that's me</button>
              {canGoLower(result) && <button className={ghostBtn} style={line} onClick={() => confirm("lower")}>I'm a level lower</button>}
              {canGoHigher(result) && <button className={ghostBtn} style={line} onClick={() => confirm("higher")}>I'm a level higher</button>}
            </div>
            {save.isError && <p role="alert" className="text-center text-sm" style={{ color: "hsl(var(--event-full))" }}>{(save.error as { message?: string })?.message || "Could not save your rating. Try again."}</p>}
            <p className="text-center text-sm" style={onInkMuted}>Organisers may adjust your level to keep draws fair.</p>
          </div>
        )}

        {step === "done" && mine && (
          <div className="space-y-5 pt-8">
            <h2 className="text-4xl font-black uppercase italic tracking-tight">Your rating</h2>
            <RatingCard player={mine} verifications={store?.verifications ?? []} />
            <RatingActions onOpen={setLayer} />
            <div className="rounded-2xl border px-4 py-4" style={line}>
              <div className="flex items-start gap-3">
                <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0" style={{ color: accent }} />
                <div className="min-w-0">
                  <p className="text-[15px] font-bold" style={onInk}>Get a verified rating</p>
                  <p className="mt-1 text-sm leading-relaxed" style={onInkMuted}>
                    Play in more tournaments and our tournament organizers can verify your level from what they see on court.
                  </p>
                </div>
              </div>
              <button className={cn(ghostBtn, "mt-4 h-12 gap-1")} style={{ ...line, ...onInk }} onClick={() => nav("/events")}>See events <ChevronRight className="h-4 w-4" /></button>
            </div>
            <div className="space-y-2 pt-1">
              <button className={primaryBtn} style={accentBg} onClick={() => nav("/profile")}>Go to my profile <ChevronRight className="h-5 w-5" /></button>
              <p className="text-center text-sm" style={onInkMuted}>Your padel level shows on your PlayPass profile.</p>
            </div>
            <button className="mx-auto flex min-h-[44px] items-center px-3 text-sm font-medium underline underline-offset-4" style={onInkMuted} onClick={() => setLayer("retake")}>
              I don't feel this ranking is right
            </button>
          </div>
        )}
      </main>
      <RatingLayers layer={layer} onLayer={setLayer} player={mine} verifications={store?.verifications ?? []}
        onRetake={() => { setLayer(null); setA({}); setCk([]); setPt(""); setPtOpen(false); setStep("intro"); }} />
    </div>
  );
}
