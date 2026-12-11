import { useState, type ReactNode } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowLeft, ArrowUpRight, ChevronRight, ClipboardCheck, Pencil, Plus, Settings, Trophy, UserRound, Wallet, type LucideIcon } from "lucide-react";
import { cn } from "../../utils/twMerge";
import { SPORTS, initials, isVerified, nameLines, profileStats, type SportSummary } from "./player-profile";
import { ink, onInk, onInkMuted, accentBg } from "../events/manual/lib/event-theme";
import playPassLogo from "../../assets/playpass-logo-white.png";
import { EditProfileSheet, SportSheet } from "./ProfileSheets";
import { Backdrop, accent, glass, glassBtn, line, liquid, liquidCls } from "./profile-ui";
import { useProfileView } from "./use-profile-view";

const eyebrow = "text-[10px] font-bold uppercase tracking-[0.16em]";
const rise = "motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-4 motion-safe:duration-500 motion-safe:fill-mode-both";

/**
 * The one frame at the top of the profile, with two designed fills: the photo, or the player's initials
 * as poster artwork. The name and facts sit in the same place over the lower edge either way.
 */
function HeroFrame({ name, photo, facts, onAdd, children }: { name: string; photo?: string; facts: string[]; onAdd: () => void; children: ReactNode }) {
  const [first, rest] = nameLines(name);
  const longest = Math.max(1, ...name.split(/\s+/).map((w) => w.length));
  return (
    <div className="relative aspect-[10/11] overflow-hidden rounded-[2.25rem] border shadow-2xl" style={{ ...ink, borderColor: "hsl(var(--event-on-ink) / 0.16)" }}>
      {photo ? (
        <img src={photo} alt={name} className="absolute inset-0 h-full w-full object-cover object-top" />
      ) : (
        <div className="absolute inset-0" aria-hidden>
          <div className="absolute inset-0" style={{ background: "linear-gradient(150deg, hsl(var(--event-teal)), hsl(var(--event-ink-soft)) 60%, hsl(var(--event-ink)))" }} />
          <div className="absolute -right-20 -top-20 h-72 w-72 rounded-full blur-3xl" style={{ backgroundColor: "hsl(var(--event-accent) / 0.4)" }} />
          <svg viewBox="0 0 200 220" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full" style={{ color: "hsl(var(--event-on-ink) / 0.14)" }}>
            <g fill="none" stroke="currentColor" strokeWidth="1" transform="rotate(-14 100 110)"><rect x="20" y="-40" width="160" height="300" /><path d="M20 110h160M100 30v160M20 30h160M20 190h160" /></g>
          </svg>
          <span className="absolute inset-x-0 top-[16%] text-center text-[clamp(7rem,44vw,12rem)] font-black leading-none tracking-tighter"
            style={{ backgroundImage: "linear-gradient(to bottom, hsl(var(--event-on-ink)), hsl(var(--event-on-ink) / 0.25))", WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent" }}>{initials(name)}</span>
        </div>
      )}
      {/* Darkens the top for the buttons and the lower part for the name, whatever the picture. */}
      <div className="pointer-events-none absolute inset-0" style={{ background: "linear-gradient(to bottom, hsl(var(--event-ink) / 0.45), transparent 22%, transparent 42%, hsl(var(--event-ink) / 0.7) 68%, hsl(var(--event-ink) / 0.96))" }} aria-hidden />

      <div className="absolute inset-x-0 top-0 px-3">{children}</div>
      {!photo && (
        <button type="button" onClick={onAdd} className="absolute right-3 top-[4.75rem] flex h-11 items-center gap-1.5 rounded-full border px-4 text-[13px] font-bold backdrop-blur-xl active:opacity-70" style={glass}><Plus className="h-4 w-4" aria-hidden />Add photo</button>
      )}

      <div className={cn("absolute inset-x-0 bottom-0 px-5 pb-5", rise)}>
        {/* The size steps down for a long word so a name never breaks mid-word. */}
        <h2 className="font-extrabold leading-[0.98] tracking-tight [overflow-wrap:anywhere]" style={{ fontSize: `min(clamp(2.1rem, 11vw, 2.9rem), calc((min(100vw, 28rem) - 4rem) / ${longest * 0.64}))` }}>
          <span className="block">{first}</span>
          {rest && <span className="block">{rest}</span>}
        </h2>
        {facts.length > 0 && <p className="mt-2.5 text-sm font-semibold" style={{ color: "hsl(var(--event-on-ink) / 0.8)" }}>{facts.join(" · ")}</p>}
      </div>
    </div>
  );
}

const tile = "relative flex text-left transition-transform active:scale-[0.98]";
const go = <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full" style={accentBg} aria-hidden><ArrowUpRight className="h-4 w-4" /></span>;

/** One sport as a widget under the hero; tapping it opens that sport's details. Every sport looks the same. */
function SportTile({ s, wide, onOpen }: { s: SportSummary; wide: boolean; onOpen: () => void }) {
  const number = s.rating !== null && (
    <span className={cn("font-black leading-[0.85] tracking-tighter tabular-nums", wide ? "text-[3.25rem]" : "text-[3rem]")}>{s.rating.toFixed(1)}</span>
  );
  // On its own a sport spans the row, so it reads across: number, then what it means, then the way in.
  if (wide) {
    return (
      <button type="button" onClick={onOpen} aria-label={`${s.name} details`} className={cn(tile, liquidCls, "col-span-2 min-h-[104px] items-center gap-4 px-5 py-4")} style={{ ...liquid, ...onInk }}>
        {number}
        {number && <span className="h-12 w-px shrink-0" style={{ backgroundColor: "hsl(var(--event-on-ink) / 0.18)" }} aria-hidden />}
        <span className="min-w-0 flex-1">
          <span className={cn("block", eyebrow)} style={onInkMuted}>{s.name}</span>
          <span className={cn("mt-1 block font-extrabold leading-tight tracking-tight", number ? "text-lg" : "text-2xl")}>{s.level ?? "No level set"}</span>
          <span className="mt-0.5 block text-xs font-semibold" style={onInkMuted}>{s.source}</span>
        </span>
        {go}
      </button>
    );
  }
  return (
    <button type="button" onClick={onOpen} aria-label={`${s.name} details`} className={cn(tile, liquidCls, "min-h-[132px] flex-col p-4")} style={{ ...liquid, ...onInk }}>
      <span className="flex w-full items-center justify-between gap-2">
        <span className={eyebrow} style={onInkMuted}>{s.name}</span>
        {go}
      </span>
      <span className="mt-auto flex flex-col gap-1.5 pt-3">
        {number}
        <span className="min-w-0">
          <span className={cn("block font-extrabold leading-tight", number ? "text-[15px]" : "text-xl")}>{s.level ?? "No level set"}</span>
          <span className="mt-0.5 block text-xs font-semibold" style={onInkMuted}>{s.source}</span>
        </span>
      </span>
    </button>
  );
}

/** A thin ring showing how complete the profile is. */
function Ring({ percent }: { percent: number }) {
  const r = 17, c = 2 * Math.PI * r;
  return (
    <svg viewBox="0 0 40 40" className="absolute inset-0 h-full w-full -rotate-90" aria-hidden>
      <circle cx="20" cy="20" r={r} fill="none" strokeWidth="2.5" stroke="hsl(var(--event-on-ink) / 0.16)" />
      <circle cx="20" cy="20" r={r} fill="none" strokeWidth="2.5" strokeLinecap="round" stroke={accent} strokeDasharray={c} strokeDashoffset={c * (1 - percent / 100)} />
    </svg>
  );
}

/** One destination in the glass card under the sports: every row has the same weight. */
function NavRow({ to, icon: Icon, title, text, percent }: { to: string; icon: LucideIcon; title: string; text: string; percent?: number }) {
  return (
    <Link to={to} className="flex min-h-[72px] w-full items-center gap-4 px-4 py-3 text-left active:opacity-70" style={line}>
      <span className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full" style={percent === undefined ? { backgroundColor: "hsl(var(--event-on-ink) / 0.1)" } : undefined}>
        {percent !== undefined && <Ring percent={percent} />}
        <Icon className="h-[18px] w-[18px]" style={onInk} aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-bold" style={onInk}>{title}</span>
        {text && <span className="mt-0.5 block text-[13px] leading-snug" style={onInkMuted}>{text}</span>}
      </span>
      <ChevronRight className="h-5 w-5 shrink-0" style={onInkMuted} aria-hidden />
    </Link>
  );
}

export default function ProfilePage() {
  const { profile, sports, completion, isLoading } = useProfileView();
  const [editing, setEditing] = useState<{ open: boolean; focus?: "sports" }>({ open: false });
  const [sportSheet, setSportSheet] = useState<{ open: boolean; sport: string | null }>({ open: false, sport: null });
  const edit = () => setEditing({ open: true });
  // A player arriving straight from Create profile is asked to finish it; the prompt goes once answered.
  const [params, setParams] = useSearchParams();
  const welcome = params.get("welcome") === "1";
  const endWelcome = () => setParams((p) => { p.delete("welcome"); return p; }, { replace: true });
  const editSports = () => { setSportSheet((s) => ({ ...s, open: false })); setEditing({ open: true, focus: "sports" }); };

  const canAddSport = SPORTS.some((d) => !sports.some((s) => s.sport === d.id));
  const stats = profileStats(profile);
  const verified = profile.events.filter(isVerified).length;

  if (isLoading) return <div className="rating-rater flex min-h-screen items-center justify-center text-sm" style={{ ...ink, ...onInkMuted }}>Loading your profile…</div>;

  return (
    <div className="rating-rater relative min-h-screen overflow-hidden pb-12" style={{ ...ink, ...onInk }}>
      <Backdrop photo={profile.photo} />

      {/* The hero: the frame with the name over it, then the sport widgets. */}
      <section aria-label="Player card" className="relative mx-auto max-w-md px-3 pt-3">
        <HeroFrame name={profile.name} photo={profile.photo} facts={stats.map((x) => x.value)} onAdd={edit}>
          <header className="flex h-[4.5rem] items-center justify-between gap-3">
            <Link to="/events" aria-label="Back to events" className={glassBtn} style={glass}><ArrowLeft className="h-5 w-5" /></Link>
            <h1 className="sr-only">Profile</h1>
            <img src={playPassLogo} alt="PlayPass" className="h-5 w-auto" />
            <button type="button" onClick={edit} aria-label="Edit profile" className={glassBtn} style={glass}><Pencil className="h-[18px] w-[18px]" /></button>
          </header>
        </HeroFrame>

        {/* Sport widgets: one per sport; an odd one out stretches across. */}
        {sports.length > 0 && (
          <div role="group" aria-label="Sports" className={cn("relative mx-2 mt-3 grid grid-cols-2 gap-3", rise)} style={{ animationDelay: "100ms" }}>
            {sports.map((s, i) => (
              <SportTile key={s.sport} s={s} wide={sports.length % 2 === 1 && i === sports.length - 1} onOpen={() => setSportSheet({ open: true, sport: s.sport })} />
            ))}
          </div>
        )}
      </section>

      <main className="relative mx-auto max-w-md px-5 pt-3">
        {welcome && (
          <section aria-label="Complete your profile" className={cn(liquidCls, "mb-3 p-5", rise)} style={liquid}>
            <h2 className="text-lg font-extrabold leading-tight">Your profile is ready</h2>
            <p className="mt-1.5 text-sm leading-relaxed" style={onInkMuted}>Players are more likely to get selected with a complete profile. Finish yours now.</p>
            <div className="mt-4 flex items-center gap-2">
              <button type="button" onClick={() => { endWelcome(); edit(); }} className="h-12 flex-1 rounded-2xl text-[15px] font-bold active:scale-[0.98]" style={accentBg}>Complete your profile</button>
              <button type="button" onClick={endWelcome} className="h-12 px-4 text-sm font-semibold active:opacity-70" style={onInkMuted}>Later</button>
            </div>
          </section>
        )}
        <nav aria-label="Profile" className={cn(liquidCls, "divide-y px-1")} style={liquid}>
          {/* The padel self-assessment: easy to find, not only inside the Sports section of the profile editor. */}
          {(() => {
            const padel = sports.find((x) => x.sport === "padel");
            const rated = padel && (padel.level || padel.rating !== undefined);
            return <NavRow to="/rating" icon={ClipboardCheck} title="Padel self-assessment" text={rated ? [padel.level, padel.rating?.toFixed(1)].filter(Boolean).join(" · ") + " · retake or see details" : "Find your padel level in two minutes"} />;
          })()}
          <NavRow to="/profile/details" icon={UserRound} title="Full profile details" text={`${completion}% complete`} percent={completion} />
          <NavRow to="/profile/events" icon={Trophy} title="Past events" text={profile.events.length ? `${profile.events.length} played${verified ? ` · ${verified} PlayPass Verified` : ""}` : "Add the events you've played"} />
          <NavRow to="/profile/wallets" icon={Wallet} title="Wallets, points and memberships" text="Your venue credits and packages" />
          <NavRow to="/profile/account" icon={Settings} title="Account" text={profile.phone} />
        </nav>

        {/* Adding a sport stays quiet: a profile with one sport or none is not unfinished. */}
        {canAddSport && (
          <button type="button" onClick={editSports} className="mx-auto mt-2 flex h-11 items-center gap-1.5 px-4 text-[13px] font-semibold active:opacity-70" style={onInkMuted}><Plus className="h-4 w-4" aria-hidden />Add a sport</button>
        )}

      </main>

      <EditProfileSheet open={editing.open} onClose={() => setEditing((s) => ({ ...s, open: false }))} profile={profile} sports={sports} focus={editing.focus} />
      <SportSheet open={sportSheet.open} onClose={() => setSportSheet((s) => ({ ...s, open: false }))} sport={sports.find((s) => s.sport === sportSheet.sport) ?? null} events={profile.events} onEdit={editSports} />
    </div>
  );
}
