import { ShieldCheck, ShieldQuestion, BadgeCheck, ChevronRight, TrendingUp, Scale } from "lucide-react";
import { cn } from "../../utils/twMerge";
import { BANDS, CREDIBILITY_LABEL, credibility, officialLevel, tierFor } from "./padel-rating";
import type { RatedPlayer, Verification } from "./rating-api";
import { inkSoft, onInk, onInkMuted, accentBg } from "../events/manual/lib/event-theme";
import playPassLogo from "../../assets/playpass-logo-white.png";

const line = { borderColor: "hsl(var(--event-on-ink) / 0.12)" };

export function CredibilityBadge({ levels, dark = false }: { levels: number[]; dark?: boolean }) {
  const c = credibility(levels);
  const Icon = c === "self_rated" ? ShieldQuestion : c === "verified" ? ShieldCheck : BadgeCheck;
  const darkStyle =
    c === "self_rated"
      ? { background: "hsl(var(--event-on-ink) / 0.08)", color: "hsl(var(--event-on-ink-muted))" }
      : c === "verified"
        ? { background: "hsl(var(--event-info) / 0.16)", color: "hsl(var(--event-info))" }
        : accentBg;
  return (
    <span
      className={cn("inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold",
        !dark && [
          c === "self_rated" && "bg-muted text-muted-foreground",
          c === "verified" && "bg-primary/10 text-primary",
          c === "highly_verified" && "bg-primary text-primary-foreground",
        ])}
      style={dark ? darkStyle : undefined}
    >
      <Icon className="h-3.5 w-3.5" />{CREDIBILITY_LABEL[c]}
    </span>
  );
}

/** Six-step band ladder; display-only, lit up to the band the level falls in. */
export function BandLadder({ level }: { level: number }) {
  const band = tierFor(level).n;
  return (
    <div role="img" aria-label={`${tierFor(level).name}, band ${Math.min(band, 6)} of 6`}>
      <div className="grid grid-cols-6 gap-1.5">
        {BANDS.map((b) => (
          <div key={b.n} className="h-1.5 rounded-full" style={{ backgroundColor: b.n <= band ? "hsl(var(--event-accent))" : "hsl(var(--event-on-ink) / 0.14)" }} />
        ))}
      </div>
      {/* End labels only: letter codes read like school grades. */}
      <div className="mt-1.5 flex justify-between text-[11px] font-semibold" style={onInkMuted}>
        <span>{BANDS[0].name}</span><span>{BANDS[5].name}</span>
      </div>
    </div>
  );
}

export type RatingLayer = "systems" | "next" | "skills";

const accent = "hsl(var(--event-accent))";
const eyebrow = "block text-[11px] font-bold uppercase tracking-[0.16em]";

/**
 * The two headline figures, side by side: Rating (the number) and Level (the
 * band name). Display-only; both come from the same stored level.
 */
export function RatingHero({ level }: { level: number }) {
  return (
    <div className="flex items-stretch gap-4" role="group" aria-label={`Rating ${level.toFixed(1)}, level ${tierFor(level).name}`}>
      <div className="shrink-0">
        <span className={eyebrow} style={onInkMuted}>Rating</span>
        <span className="mt-1 block -skew-x-6 text-[clamp(3.25rem,17vw,4.5rem)] font-black italic leading-[0.9] tracking-tighter tabular-nums"
          style={{ color: accent, textShadow: "0 0 28px hsl(var(--event-accent) / 0.35)" }}>{level.toFixed(1)}</span>
      </div>
      {/* Slanted divider: a small sporty cue, not a column line. */}
      <span aria-hidden className="my-1 w-px shrink-0 -skew-x-12" style={{ background: "hsl(var(--event-on-ink) / 0.18)" }} />
      <div className="flex min-w-0 flex-1 flex-col">
        <span className={eyebrow} style={onInkMuted}>Level</span>
        <span className="mt-auto block break-words pb-1 text-[clamp(0.95rem,5.2vw,1.6rem)] font-black uppercase italic leading-[1.05] tracking-tight" style={onInk}>{tierFor(level).name}</span>
      </div>
    </div>
  );
}

/**
 * The player-facing skill level card in the dark event theme: Rating and Level
 * lead, then the band ladder and the note describing their play. Credibility is
 * display-only: it is derived from verifications here, never stored.
 */
export function RatingCard({ player, verifications, showRaters = false }: { player: RatedPlayer; verifications: Verification[]; showRaters?: boolean }) {
  const levels = verifications.filter((v) => v.playerId === player.id).map((v) => v.level);
  const official = officialLevel(levels);
  const shown = official ?? player.rating.level;
  const rated = new Date(player.updatedAt);
  const named = player.name && player.name !== "You"; // "You" is the store's placeholder name
  return (
    <div className="relative overflow-hidden rounded-3xl border" style={{ ...inkSoft, ...line }}>
      <div className="pointer-events-none absolute -left-12 -top-12 h-44 w-44 rounded-full blur-3xl" style={{ backgroundColor: "hsl(var(--event-accent) / 0.2)" }} />
      <div className="relative px-5 pb-5 pt-5">
        {/* The tag shares a row with the short eyebrow only, so it cannot be pushed off a narrow card. */}
        <div className="flex items-center justify-between gap-3">
          <span className="min-w-0 truncate text-[11px] font-semibold uppercase tracking-[0.1em]" style={onInkMuted}>{named ? player.name : "Padel skill level"}</span>
          <CredibilityBadge levels={levels} dark />
        </div>
        <div className="mt-5"><RatingHero level={shown} /></div>
        <div className="mt-6"><BandLadder level={shown} /></div>
        <p className="mt-4 text-sm leading-relaxed" style={onInk}>{tierFor(shown).desc}</p>
        {/* Rater counts belong on the player's own profile, not the rating screen. */}
        {showRaters && (
          <div className="mt-4 grid grid-cols-2 gap-3 border-t pt-4 text-sm" style={line}>
            <div><p style={onInkMuted}>Self-rated</p><p className="font-semibold" style={onInk}>{player.rating.level.toFixed(1)}</p></div>
            <div><p style={onInkMuted}>Raters</p><p className="font-semibold" style={onInk}>{levels.length}</p></div>
          </div>
        )}
        {player.rating.flags.includes("verify_advanced") && !levels.length && (
          <p className="mt-4 rounded-lg px-3 py-2 text-xs font-medium"
            style={{ background: "hsl(var(--event-on-ink) / 0.06)", color: "hsl(var(--event-filling))" }}>
            Needs verification by a trusted rater
          </p>
        )}
      </div>
      {/* Logo sits inside the card, bottom right, so a screenshot carries the brand. */}
      <div className="relative flex items-center justify-between gap-3 border-t px-5 py-3" style={line}>
        <span className="min-w-0 truncate text-[11px] font-medium" style={onInkMuted}>
          {Number.isNaN(rated.getTime()) ? "" : `Rated ${rated.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}`}
        </span>
        <img src={playPassLogo} alt="PlayPass" className="h-4 w-auto shrink-0" />
      </div>
    </div>
  );
}

/** Two small side-by-side cards under the skill level card; each opens a pop-up layer. */
export function RatingActions({ onOpen }: { onOpen: (layer: RatingLayer) => void }) {
  const items = [
    { layer: "systems" as const, Icon: Scale, label: "Compare with other ratings" },
    { layer: "skills" as const, Icon: TrendingUp, label: "How do I advance my skill?" },
  ];
  return (
    <div className="grid grid-cols-2 gap-3">
      {items.map(({ layer, Icon, label }) => (
        <button key={layer} type="button" onClick={() => onOpen(layer)}
          className="flex min-h-[104px] flex-col justify-between gap-3 rounded-2xl border p-4 text-left transition-transform active:scale-[0.98]" style={{ ...inkSoft, ...line }}>
          <span className="flex w-full items-center justify-between">
            <span className="flex h-9 w-9 items-center justify-center rounded-full" style={{ background: "hsl(var(--event-accent) / 0.14)", color: accent }}><Icon className="h-4 w-4" aria-hidden /></span>
            <ChevronRight className="h-4 w-4" style={onInkMuted} aria-hidden />
          </span>
          <span className="text-sm font-bold leading-snug" style={onInk}>{label}</span>
        </button>
      ))}
    </div>
  );
}
