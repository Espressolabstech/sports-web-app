// Shared pieces for the Manual tournament live page (copied from the organiser app): sheet, small controls and the page context.
import { createContext, useContext, useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { Link } from "react-router-dom";
import * as Dialog from "@radix-ui/react-dialog";
import { Minus, Plus, X } from "lucide-react";
import { format } from "date-fns";
import { roundName, seedLabel, sidePlaces, type League, type LeagueTeam, type LeagueTie, type TieSide } from "./lib/team-league";
import type { CardEvent, CardPlayer, SportKey } from "./player-cards/types";
import { accentBg, onInk, onInkMuted } from "./lib/event-theme";
import { glass, roundButton } from "./host-dashboard-ui";

export { accentBg, glass, onInk, onInkMuted, roundButton };

export type LeagueEntry = { player: CardPlayer; event: CardEvent };

/** What the live page and its table read. Read-only: nothing here changes the league. */
export type LeagueCtx = {
  league: League;
  sports: SportKey[];
  entryOf: (playerId: string) => LeagueEntry | undefined;
  teamOfPlayer: (playerId: string) => LeagueTeam | undefined;
  teamById: (teamId: string | null) => LeagueTeam | undefined;
};

export const LeagueContext = createContext<LeagueCtx | null>(null);
export const useLeague = () => {
  const ctx = useContext(LeagueContext);
  if (!ctx) throw new Error("useLeague needs a LeagueContext provider");
  return ctx;
};

export const soft: CSSProperties = { backgroundColor: "hsl(var(--event-on-ink) / 0.06)", border: "1px solid hsl(var(--event-on-ink) / 0.1)" };
export const hairline: CSSProperties = { borderColor: "hsl(var(--event-on-ink) / 0.1)" };
export const accentText: CSSProperties = { color: "hsl(var(--event-accent))" };
const sheetBg: CSSProperties = {
  backgroundColor: "hsl(var(--event-ink))",
  backgroundImage: "radial-gradient(120% 320px at 100% 0%, hsl(var(--event-teal) / 0.3), transparent 70%)",
  border: "1px solid hsl(var(--event-on-ink) / 0.12)",
  color: "hsl(var(--event-on-ink))",
};

export const fieldClass =
  "h-12 w-full rounded-2xl px-4 text-[16px] outline-none placeholder:text-[hsl(var(--event-on-ink-muted))] focus-visible:ring-2 focus-visible:ring-[hsl(var(--event-accent))]";
export const fieldStyle: CSSProperties = { ...soft, color: "hsl(var(--event-on-ink))" };

/** The current time, refreshed often enough for lock-in countdowns. */
export function useNow(everyMs = 20_000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const id = window.setInterval(() => setNow(Date.now()), everyMs); return () => window.clearInterval(id); }, [everyMs]);
  return now;
}
/** "Sat 12 Dec, 6:00 PM" */
export const lockTime = (at: number) => format(at, "EEE d MMM, h:mm a");
/** "2h 14m" until a time; empty once it has passed. */
export const timeLeft = (at: number, now: number) => {
  const mins = Math.ceil((at - now) / 60_000);
  if (mins <= 0) return "";
  const d = Math.floor(mins / 1440), h = Math.floor((mins % 1440) / 60), m = mins % 60;
  return d ? `${d}d ${h}h` : h ? `${h}h ${m}m` : `${m}m`;
};

/** A tie side as a picker value and back: a team, or a finishing place. */
export const sideValue = (side: TieSide | null | undefined): string =>
  (!side ? "" : typeof side === "string" ? `team:${side}` : side.kind === "group" ? `g:${side.group}:${side.pos}` : side.kind === "table" ? `t:${side.pos}` : "");
export const sideFromValue = (value: string): TieSide | null => {
  const [kind, x, y] = value.split(":");
  if (kind === "team" && x) return value.slice(5);
  if (kind === "g") return { kind: "group", group: Number(x), pos: Number(y) };
  if (kind === "t") return { kind: "table", pos: Number(x) };
  return null;
};
/** What a tie's side currently is, as the host set it. */
export const tieSide = (tie: LeagueTie, which: "a" | "b"): TieSide | null => (which === "a" ? tie.seedA : tie.seedB) ?? tie[which];

/** One side of a tie: a large native picker listing the teams, then the finishing places. */
export function SideSelect({ label, value, onChange, league, teams, places = true }: {
  label: string; value: string; onChange: (value: string) => void; league: League; teams?: LeagueTeam[]; places?: boolean;
}) {
  const spots = places ? sidePlaces(league) : [];
  return (
    <label className="block">
      <span className="mb-2 block text-[13px] font-semibold" style={onInkMuted}>{label}</span>
      <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} className={`${fieldClass} h-[52px] appearance-none`} style={{ ...fieldStyle, colorScheme: "dark" }}>
        <option value="">Choose…</option>
        <optgroup label="Teams">{(teams ?? league.teams).map((team) => <option key={team.id} value={sideValue(team.id)}>{team.name}</option>)}</optgroup>
        {spots.length ? <optgroup label="Finishing place">{spots.map((seed) => <option key={sideValue(seed)} value={sideValue(seed)}>{seedLabel(seed, league)}</option>)}</optgroup> : null}
      </select>
    </label>
  );
}

/** The team's colour dot, or its logo (larger, so it stays readable) when the team has one. */
export function TeamDot({ colour, size = 10, logo }: { colour: string; size?: number; logo?: string | null }) {
  if (logo) {
    const px = Math.max(size * 2, 22);
    return <img src={logo} alt="" aria-hidden className="inline-block shrink-0 rounded-full object-cover" style={{ width: px, height: px, backgroundColor: "hsl(var(--event-on-ink) / 0.08)", boxShadow: `0 0 0 1.5px hsl(${colour})` }} />;
  }
  return <span aria-hidden className="inline-block shrink-0 rounded-full" style={{ width: size, height: size, backgroundColor: `hsl(${colour})` }} />;
}

/** A bottom sheet in the league's dark glass. Slides up on phones and stays centred in a column on wide screens. */
export function LeagueSheet({ open, onClose, title, note, children, footer }: {
  open: boolean; onClose: () => void; title: string; note?: string; children: ReactNode; footer?: ReactNode;
}) {
  return (
    <Dialog.Root open={open} onOpenChange={(next) => { if (!next) onClose(); }}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm data-[state=open]:animate-in data-[state=open]:fade-in-0 motion-reduce:animate-none" />
        <Dialog.Content
          aria-describedby={undefined}
          className="fixed inset-x-0 bottom-0 z-50 mx-auto flex max-h-[92dvh] w-full max-w-[520px] flex-col rounded-t-[28px] outline-none data-[state=open]:animate-in data-[state=open]:slide-in-from-bottom-10 motion-reduce:animate-none"
          style={sheetBg}
        >
          <div aria-hidden className="mx-auto mt-2.5 h-1 w-10 shrink-0 rounded-full" style={{ backgroundColor: "hsl(var(--event-on-ink) / 0.25)" }} />
          <div className="flex shrink-0 items-start gap-3 px-5 pb-3 pt-3">
            <div className="min-w-0 flex-1">
              <Dialog.Title className="text-[19px] font-semibold leading-tight">{title}</Dialog.Title>
              {note ? <p className="mt-1 text-[13px] leading-snug" style={onInkMuted}>{note}</p> : null}
            </div>
            <Dialog.Close aria-label="Close" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full" style={roundButton}>
              <X className="h-5 w-5" />
            </Dialog.Close>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-5">{children}</div>
          {footer ? <div className="shrink-0 border-t px-5 pb-[max(16px,env(safe-area-inset-bottom))] pt-3" style={hairline}>{footer}</div> : null}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/** A row in a menu sheet. */
export function SheetAction({ icon, label, note, onClick, danger, disabled }: {
  icon: ReactNode; label: string; note?: string; onClick: () => void; danger?: boolean; disabled?: boolean;
}) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} className="flex min-h-[60px] w-full items-center gap-3 rounded-2xl px-4 py-3 text-left disabled:opacity-45" style={soft}>
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full" style={{ backgroundColor: "hsl(var(--event-on-ink) / 0.08)", color: danger ? "hsl(var(--event-full))" : "hsl(var(--event-on-ink))" }}>{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-semibold" style={danger ? { color: "hsl(var(--event-full))" } : onInk}>{label}</span>
        {note ? <span className="mt-0.5 block text-[12.5px] leading-snug" style={onInkMuted}>{note}</span> : null}
      </span>
    </button>
  );
}

export function PrimaryButton({ children, onClick, disabled, type = "button" }: { children: ReactNode; onClick?: () => void; disabled?: boolean; type?: "button" | "submit" }) {
  return (
    <button type={type} onClick={onClick} disabled={disabled} className="flex h-[52px] w-full items-center justify-center gap-2 rounded-full text-[16px] font-semibold transition-opacity active:opacity-85 disabled:opacity-40" style={accentBg}>
      {children}
    </button>
  );
}
export function QuietButton({ children, onClick, disabled }: { children: ReactNode; onClick?: () => void; disabled?: boolean }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} className="flex h-11 items-center justify-center gap-2 rounded-full px-4 text-[14px] font-semibold disabled:opacity-40" style={{ ...soft, color: "hsl(var(--event-on-ink))" }}>
      {children}
    </button>
  );
}

/** Pills that pick one of a few options. */
export function Seg<T extends string | number>({ value, options, onChange, disabled, label }: {
  value: T; options: [T, string][]; onChange: (value: T) => void; disabled?: boolean; label: string;
}) {
  return (
    <div role="group" aria-label={label} className="inline-flex rounded-full p-1" style={soft}>
      {options.map(([v, text]) => (
        <button key={String(v)} type="button" disabled={disabled} aria-pressed={v === value} onClick={() => onChange(v)}
          className="h-9 rounded-full px-3.5 text-[13.5px] font-semibold disabled:opacity-60"
          style={v === value ? accentBg : { color: "hsl(var(--event-on-ink-muted))" }}>
          {text}
        </button>
      ))}
    </div>
  );
}

export function Stepper({ value, min, max, onChange, disabled, label }: { value: number; min: number; max: number; onChange: (value: number) => void; disabled?: boolean; label: string }) {
  const btn = "flex h-11 w-11 items-center justify-center rounded-full disabled:opacity-35";
  return (
    <div role="group" aria-label={label} className="inline-flex items-center gap-1 rounded-full p-1" style={soft}>
      <button type="button" aria-label={`Fewer: ${label}`} className={btn} style={roundButton} disabled={disabled || value <= min} onClick={() => onChange(value - 1)}><Minus className="h-4 w-4" /></button>
      <span className="min-w-[2.25rem] text-center text-[18px] font-semibold tabular-nums" aria-live="polite">{value}</span>
      <button type="button" aria-label={`More: ${label}`} className={btn} style={roundButton} disabled={disabled || value >= max} onClick={() => onChange(value + 1)}><Plus className="h-4 w-4" /></button>
    </div>
  );
}

export function Panel({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-[22px] p-4 ${className}`} style={glass}>{children}</section>;
}
export function Label({ children }: { children: ReactNode }) {
  return <p className="text-[11px] font-semibold uppercase tracking-[0.14em]" style={onInkMuted}>{children}</p>;
}

/** Which round a list of ties is showing. */
export type RoundPick = "all" | number;
const roundShort = (name: string) => name.replace(/^Round (\d+)$/i, "R$1").replace(/^Semi-finals?$/i, "SF");
/** Round tabs, as on The Court Collective: All, R1, R2 … SF, Final in one row that scrolls sideways. */
export function RoundChips({ league, value, onChange, href }: { league: League; value: RoundPick; onChange?: (round: RoundPick) => void; href?: (round: RoundPick) => string }) {
  const rounds = [...new Set(league.ties.map((t) => t.round))].sort((a, b) => a - b);
  if (!rounds.length) return null;
  const chips: [RoundPick, string, string][] = [["all", "All", "All rounds"], ...rounds.map((r): [RoundPick, string, string] => {
    const name = roundName(league, league.ties.find((t) => t.round === r)!);
    return [r, roundShort(name), name];
  })];
  return (
    <div role="group" aria-label="Round" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:-mx-6 sm:px-6 [&::-webkit-scrollbar]:hidden">
      {chips.map(([id, text, full]) => (
        href ? <Link key={String(id)} to={href(id)} aria-current={value === id ? "page" : undefined} aria-label={full}
          className="flex h-11 min-w-[52px] shrink-0 items-center justify-center whitespace-nowrap rounded-full px-4 text-[14px] font-semibold" style={value === id ? accentBg : { ...soft, ...onInkMuted }}>{text}</Link> :
        <button key={String(id)} type="button" aria-pressed={value === id} aria-label={full} onClick={() => onChange?.(id)}
          className="h-11 min-w-[52px] shrink-0 whitespace-nowrap rounded-full px-4 text-[14px] font-semibold" style={value === id ? accentBg : { ...soft, ...onInkMuted }}>{text}</button>
      ))}
    </div>
  );
}
