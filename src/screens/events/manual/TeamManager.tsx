// The team contact's screens at /events/:slug/team, modelled on The Court Collective's team flow:
// sign in with the mobile number the host saved for the team (OTP), then Home → fixtures → one tie's line-up, plus the squad.
// The rules for what a contact may change live in lib/team-league; the server applies the same ones (saveTeamLineup) and has the last word.
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight, ArrowUpRight, Check, ChevronRight, ClipboardList, Clock, Loader2, Lock, LogOut, Pencil, Phone, TriangleAlert, Users, Wand2 } from "lucide-react";
import { toast } from "sonner";
import { AnimatedLoader } from "../../../components/AnimatedLoader";
import { useEventLive } from "../../../lib/auction-live";
import { leagueTeamToken } from "../../../lib/league-api";
import { CardsScope, PlayerCard, cardSportFromLevel, shortName, type SportKey } from "./player-cards";
import { CardsContext } from "./player-cards/parts";
import {
  autoFillLineup, canViewLineups, playsElsewhere, formatSports, isLocked, lineupComplete, lineupOf, lineupProblems, lockAt, normalisePhone, seatProblem, whoLabel, roundName, saveTeamLineup, seedLabel, sideOfTeam, teamLineupState, tickLocks,
  type Discipline, type FactsOf, type League, type LeagueSport, type LeagueTeam, type LeagueTie, type TeamLineupState,
} from "./lib/team-league";
import { fetchTeamView, saveTeamLineupRequest, sendTeamCode, signOutTeam, verifyTeamCode, type ManualTeamView } from "./team-api";
import { dashBg } from "./host-dashboard-ui";
import { LeagueSheet, Panel, PrimaryButton, QuietButton, Seg, TeamDot, accentBg, accentText, fieldClass, fieldStyle, hairline, lockTime, onInk, onInkMuted, roundButton, soft, useNow, type LeagueEntry } from "./league-ui";

const formatPhone = (phone: string) => `+91 ${phone.slice(0, 5)} ${phone.slice(5)}`;
const cleanGender = (raw?: string | null) => { const g = (raw ?? "").trim().toLowerCase(); return g === "m" || g === "male" ? "Male" : g === "f" || g === "female" ? "Female" : g ? "Other" : undefined; };
type SaveLineup = (tieId: string, spots: Record<string, string[]>, confirm: boolean) => Promise<boolean>;

type Tab = "home" | "fixtures" | "squad";
type Side = "a" | "b";
const gold = { color: "hsl(var(--event-medal-gold))" };
const seatsOf = (d: Discipline) => (d.kind === "singles" ? 1 : 2);
const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((word) => word[0]).join("").toUpperCase() || "?";

/** "3h 20m 14s" until a time, ticking by the second; days drop the seconds. */
export function countdown(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const d = Math.floor(total / 86_400), h = Math.floor((total % 86_400) / 3600), m = Math.floor((total % 3600) / 60), s = total % 60;
  return d ? `${d}d ${h}h ${m}m` : h ? `${h}h ${m}m ${s}s` : `${m}m ${s}s`;
}

const CHIP: Record<TeamLineupState, [string, "muted" | "accent" | "gold"]> = {
  closed: ["Opponent to be decided", "muted"], empty: ["To be locked in", "muted"], progress: ["In progress", "gold"], complete: ["Complete", "accent"],
  confirmed: ["Confirmed", "accent"], locked: ["Locked", "accent"], auto: ["Auto-filled", "gold"], changed: ["Changed after lock", "gold"],
};
function StateChip({ state, label }: { state: TeamLineupState; label?: string }) {
  const [own, tone] = CHIP[state];
  const text = label ?? own;
  const colour = tone === "accent" ? "var(--event-accent)" : tone === "gold" ? "var(--event-medal-gold)" : "var(--event-on-ink-muted)";
  return <span className="inline-flex h-6 shrink-0 items-center rounded-full px-2.5 text-[11px] font-bold uppercase tracking-[0.08em]" style={{ color: `hsl(${colour})`, backgroundColor: `hsl(${colour} / 0.14)` }}>{text}</span>;
}

/** The lock-in line: the deadline with a live countdown, a nudge to confirm early when the host hasn't set one, or Locked. */
function LockLine({ league, tie, now }: { league: League; tie: LeagueTie; now: number }) {
  const at = lockAt(league, tie);
  const base = "flex flex-wrap items-center gap-x-2 gap-y-1 text-[13.5px] font-semibold";
  if (isLocked(league, tie, now)) return <p className={base} style={accentText}><Lock aria-hidden className="h-4 w-4" /> Locked</p>;
  if (at === null || at <= now) return <p className={base} style={gold}><Clock aria-hidden className="h-4 w-4" /> Deadline to be announced · confirm early</p>;
  const soon = at - now < 3_600_000;
  return (
    <p className={base} style={soon ? gold : onInk}>
      <Clock aria-hidden className="h-4 w-4" /> <span>{`Lock in by ${lockTime(at)}`}</span>
      <span role="timer" aria-label="Time left to lock in" className="rounded-full px-2.5 py-1 text-[12.5px] tabular-nums" style={{ backgroundColor: soon ? "hsl(var(--event-medal-gold) / 0.16)" : "hsl(var(--event-on-ink) / 0.08)" }}>{countdown(at - now)}</span>
    </p>
  );
}

function Badge({ team, size = 44 }: { team?: LeagueTeam; size?: number }) {
  return (
    <span aria-hidden className="flex shrink-0 items-center justify-center overflow-hidden rounded-full font-extrabold tracking-tight"
      style={team ? { width: size, height: size, fontSize: size * 0.34, backgroundColor: `hsl(${team.colour} / 0.2)`, border: `1.5px solid hsl(${team.colour})`, color: "hsl(var(--event-on-ink))" }
        : { width: size, height: size, fontSize: size * 0.34, border: "1.5px dashed hsl(var(--event-on-ink) / 0.3)", color: "hsl(var(--event-on-ink-muted))" }}>
      {team?.logo ? <img src={team.logo} alt="" className="h-full w-full object-cover" /> : team ? initials(team.name) : "?"}
    </span>
  );
}

export default function TeamManager() {
  const { slug = "" } = useParams();
  const [params, setParams] = useSearchParams();
  const queryClient = useQueryClient();
  const [signedIn, setSignedIn] = useState(() => Boolean(leagueTeamToken(slug)));
  const key = useMemo(() => ["manual-league-team", slug], [slug]);
  const { data, isLoading, isError } = useQuery({ queryKey: key, queryFn: () => fetchTeamView(slug), enabled: Boolean(slug) && signedIn });
  // Every change on the server signals this event's room: the host's edits and lock-ins show up straight away.
  useEventLive(signedIn ? slug || null : null, () => queryClient.invalidateQueries({ queryKey: key }));
  const now = useNow(1000);

  const sportKey = data ? formatSports(data.league.format).map((sport) => (sport === "Padel" ? "pd" : "pb")).join() : "pd";
  const sports = useMemo(() => sportKey.split(",") as SportKey[], [sportKey]);
  const entries = useMemo(() => toEntries(data, sports), [data, sports]);
  const facts = useMemo(() => factsOf(entries), [entries]);
  // A round whose lock-in time has passed shows as locked here before the server's next tick.
  const league = useMemo(() => (data ? tickLocks(data.league, now, facts) : null), [data, now, facts]);
  const team = league?.teams.find((t) => t.id === data?.me.teamId);
  const logo = data?.event.logoUrl ?? data?.event.host?.logoUrl ?? null;

  const save: SaveLineup = useCallback(async (tieId, spots, confirm) => {
    const current = queryClient.getQueryData<ManualTeamView>(key);
    if (!current) return false;
    // Show the change at once; the server's answer replaces it.
    const local = saveTeamLineup(current.league, tieId, current.me.teamId, spots, Date.now(), confirm, factsOf(toEntries(current, sports)));
    if (local !== current.league) queryClient.setQueryData<ManualTeamView>(key, { ...current, league: local });
    try {
      const out = await saveTeamLineupRequest(slug, tieId, spots, confirm);
      queryClient.setQueryData<ManualTeamView>(key, (prev) => (prev ? { ...prev, league: out.league, version: out.version } : prev));
      return true;
    } catch (error) {
      toast((error as { message?: string })?.message || "Couldn't save the line-up. Try again.");
      void queryClient.invalidateQueries({ queryKey: key });
      return false;
    }
  }, [queryClient, key, slug, sports]);

  const go = (next: { tab?: Tab; tie?: string }) => setParams(() => {
    const p = new URLSearchParams();
    if (next.tab && next.tab !== "home") p.set("tab", next.tab);
    if (next.tie) p.set("tie", next.tie);
    return p;
  });
  const tab: Tab = (["fixtures", "squad"] as const).find((t) => t === params.get("tab")) ?? "home";
  const signOut = () => { signOutTeam(slug); queryClient.removeQueries({ queryKey: key }); setSignedIn(false); go({}); };

  return (
    <div className="min-h-screen pb-24" style={dashBg}>
      <header className="sticky top-0 z-40 backdrop-blur-xl" style={{ backgroundColor: "hsl(var(--event-ink) / 0.82)", borderBottom: "1px solid hsl(var(--event-on-ink) / 0.08)" }}>
        <div className="mx-auto flex min-h-[60px] max-w-[620px] items-center gap-3 px-4 py-2.5 sm:px-6">
          {logo ? <img src={logo} alt="" className="h-9 w-9 shrink-0 rounded-[10px] object-cover" /> : null}
          <div className="min-w-0 flex-1">
            <p className="truncate text-[17px] font-bold leading-tight tracking-tight" style={onInk}>{data?.event.title ?? "Team sign-in"}</p>
            <p className="truncate text-[12.5px] font-semibold" style={onInkMuted}>{team ? team.name : "Team sign-in"}</p>
          </div>
          {signedIn ? <button type="button" aria-label="Sign out" onClick={signOut} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full" style={roundButton}><LogOut className="h-5 w-5" /></button> : null}
        </div>
      </header>

      <main className="mx-auto max-w-[620px] space-y-4 px-4 pt-5 sm:px-6">
        {!signedIn ? (
          <SignIn slug={slug} prefill={params.get("mobile") ?? ""} onDone={() => { setSignedIn(true); go({}); }} />
        ) : isLoading ? (
          <div className="flex justify-center py-16"><AnimatedLoader /></div>
        ) : isError || !data || !league ? (
          <Panel className="text-center">
            <p className="text-[16px] font-semibold" style={onInk}>This event has no team sign-in</p>
            <p className="mt-1 text-[13.5px]" style={onInkMuted}>Check the link your host sent you.</p>
          </Panel>
        ) : !team ? (
          <Panel className="text-center">
            <p className="text-[16px] font-semibold" style={onInk}>Your team isn't in this tournament any more</p>
            <p className="mt-1 text-[13.5px]" style={onInkMuted}>Ask your host, then sign in again.</p>
          </Panel>
        ) : tab === "home" ? (
          <Home league={league} team={team} contact={data.me.user} now={now} go={go} slug={slug} />
        ) : tab === "squad" ? (
          <>
            <QuietButton onClick={() => go({})}><ArrowLeft className="h-4 w-4" /> Back to home</QuietButton>
            <Squad team={team} entries={entries} sports={sports} />
          </>
        ) : (
          <Fixtures league={league} team={team} now={now} go={go} tieId={params.get("tie")} entries={entries} facts={facts} sports={sports} save={save} />
        )}
      </main>
    </div>
  );
}

/** Every player as a card; the team's own squad also carries their levels (what the match rules check). */
function toEntries(data: ManualTeamView | undefined, sports: SportKey[]): LeagueEntry[] {
  if (!data) return [];
  const levels = new Map(data.squad.map((s) => [s.id, s]));
  return data.players.map((p) => {
    const own = levels.get(p.id);
    const all = own ? { pd: cardSportFromLevel(own.padelLevel, "pd"), pb: cardSportFromLevel(own.pickleballLevel, "pb") } : {};
    // A single-sport event never shows a player's rating in the other sport.
    const shown = Object.fromEntries(sports.map((k) => [k, (all as Record<string, unknown>)[k] ?? null]));
    return { player: { id: p.id, name: p.name, photo: p.photoUrl, gender: p.gender ?? undefined, events: 0, sports: own ? shown : {} }, event: {} } as LeagueEntry;
  });
}
function factsOf(entries: LeagueEntry[]): FactsOf {
  const byId = new Map(entries.map((entry) => [entry.player.id, entry.player]));
  return (id, sport) => {
    const player = byId.get(id), card = player?.sports?.[sport === "Padel" ? "pd" : "pb"];
    return player ? { gender: cleanGender(player.gender), rating: card?.rating, level: card?.level } : undefined;
  };
}

/** Mobile number, then the code sent to it. Only a number the host saved as a team contact gets in. */
function SignIn({ slug, prefill, onDone }: { slug: string; prefill: string; onDone: () => void }) {
  const [phone, setPhone] = useState(prefill);
  const [step, setStep] = useState<"phone" | "code">("phone");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const mobile = normalisePhone(phone);
  const send = async () => {
    if (!mobile) { setError("Enter a valid 10-digit mobile number."); return; }
    setBusy(true);
    try { await sendTeamCode(slug, mobile); setStep("code"); setError(""); }
    catch (e) { setError((e as { message?: string })?.message || "This number is not registered to a team. Ask the host to add it."); }
    finally { setBusy(false); }
  };
  const verify = async () => {
    if (!code.trim() || !mobile) return;
    setBusy(true);
    try { await verifyTeamCode(slug, mobile, code.trim()); onDone(); }
    catch (e) { setError((e as { message?: string })?.message || "That code didn't work. Try again."); }
    finally { setBusy(false); }
  };
  return (
    <Panel className="!p-5">
      <p className="text-[12px] font-semibold uppercase tracking-[0.16em]" style={accentText}>Team managers</p>
      <h1 className="mt-2 text-[28px] font-bold leading-tight tracking-tight" style={onInk}>{step === "phone" ? "Team sign-in" : "Verify your number"}</h1>
      {step === "phone" ? (
        <form className="mt-2 space-y-4" onSubmit={(e) => { e.preventDefault(); void send(); }}>
          <p className="text-[14px] leading-snug" style={onInkMuted}>Use the mobile number your host registered for your team.</p>
          <label className="relative block">
            <Phone aria-hidden className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2" style={onInkMuted} />
            <input type="tel" inputMode="numeric" aria-label="Mobile number" placeholder="Mobile number" value={phone} onChange={(e) => { setPhone(e.target.value.replace(/[^\d+ ]/g, "")); setError(""); }} className={`${fieldClass} h-14 pl-11`} style={fieldStyle} />
          </label>
          {error ? <p role="alert" className="text-[14px] leading-snug" style={gold}>{error}</p> : null}
          <PrimaryButton type="submit" disabled={phone.trim().length < 10 || busy}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null} Send code <ArrowRight className="h-4 w-4" /></PrimaryButton>
        </form>
      ) : (
        <form className="mt-2 space-y-4" onSubmit={(e) => { e.preventDefault(); void verify(); }}>
          <p className="text-[14px] leading-snug" style={onInkMuted}>We sent a 6-digit code to <span className="font-semibold" style={onInk}>{formatPhone(mobile)}</span></p>
          <input type="text" inputMode="numeric" autoComplete="one-time-code" autoFocus maxLength={6} aria-label="Code" placeholder="Enter code" value={code} onChange={(e) => { setCode(e.target.value.replace(/\D/g, "")); setError(""); }} className={`${fieldClass} h-14 text-center text-[20px] font-semibold tracking-[0.4em] placeholder:tracking-normal`} style={fieldStyle} />
          {error ? <p role="alert" className="text-[14px] leading-snug" style={gold}>{error}</p> : null}
          <PrimaryButton type="submit" disabled={!code.trim() || busy}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null} Verify and continue <ArrowRight className="h-4 w-4" /></PrimaryButton>
          <button type="button" onClick={() => { setStep("phone"); setCode(""); setError(""); }} className="mx-auto flex h-11 items-center gap-1.5 text-[13.5px] font-semibold" style={onInkMuted}><ArrowLeft className="h-4 w-4" /> Change number</button>
        </form>
      )}
    </Panel>
  );
}

const mineOf = (league: League, teamId: string) => league.ties.filter((t) => sideOfTeam(t, teamId)).sort((x, y) => x.round - y.round);
const OPEN: TeamLineupState[] = ["empty", "progress", "complete", "confirmed"];

function Home({ league, team, contact, now, go, slug }: { league: League; team: LeagueTeam; contact: string | null; now: number; go: (next: { tab?: Tab; tie?: string }) => void; slug: string }) {
  const mine = mineOf(league, team.id);
  const next = mine.find((t) => OPEN.includes(teamLineupState(league, t, sideOfTeam(t, team.id)!, now)));
  const opponent = next ? league.teams.find((t) => t.id === (next.a === team.id ? next.b : next.a)) : undefined;
  const option = "flex min-h-[68px] w-full items-center gap-3 rounded-[20px] px-4 py-3 text-left transition-opacity active:opacity-80";
  return (
    <>
      <section className="relative overflow-hidden rounded-[26px] p-5" style={{ ...soft, backgroundImage: `radial-gradient(120% 220px at 100% 0%, hsl(${team.colour} / 0.32), transparent 70%)` }}>
        <Badge team={team} size={52} />
        <p className="mt-4 text-[14px] font-semibold" style={onInkMuted}>Welcome,</p>
        <h1 className="break-words text-[30px] font-extrabold leading-[1.05] tracking-tight" style={onInk}>{team.name}</h1>
        {contact ? <p className="mt-1 text-[13px]" style={onInkMuted}>{`Signed in as ${contact}`}</p> : null}
        <div className="mt-4 space-y-2 border-t pt-4" style={hairline}>
          {next ? (
            <>
              <p className="text-[15px] leading-snug" style={onInk}>Next up: <b>{`${roundName(league, next)} vs ${opponent?.name ?? "TBD"}`}</b></p>
              <LockLine league={league} tie={next} now={now} />
            </>
          ) : <p className="text-[15px]" style={onInkMuted}>{mine.length ? "No line-up to set right now." : "Your fixtures will appear here once the host creates them."}</p>}
        </div>
        <button type="button" onClick={() => go({ tab: "fixtures" })} className="mt-5 flex h-14 w-full items-center justify-center gap-2 rounded-full text-[16px] font-semibold transition-opacity active:opacity-85" style={accentBg}>
          <ClipboardList className="h-5 w-5" /> Set my team line-ups <ChevronRight className="h-5 w-5" />
        </button>
      </section>
      <button type="button" onClick={() => go({ tab: "squad" })} className={option} style={soft}>
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full" style={roundButton}><Users className="h-5 w-5" /></span>
        <span className="min-w-0 flex-1"><b className="block text-[15.5px]" style={onInk}>See my squad</b><span className="block text-[13px]" style={onInkMuted}>Your players and their levels</span></span>
        <ChevronRight aria-hidden className="h-5 w-5 shrink-0" style={onInkMuted} />
      </button>
      <Link to={`/events/${slug}/live?tab=table`} className={option} style={soft}>
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full" style={roundButton}><ArrowUpRight className="h-5 w-5" /></span>
        <span className="min-w-0 flex-1"><b className="block text-[15.5px]" style={onInk}>View results and table</b><span className="block text-[13px]" style={onInkMuted}>Opens the public results and standings</span></span>
        <ChevronRight aria-hidden className="h-5 w-5 shrink-0" style={onInkMuted} />
      </Link>
    </>
  );
}

function Squad({ team, entries, sports }: { team: LeagueTeam; entries: LeagueEntry[]; sports: SportKey[] }) {
  const squad = team.playerIds.map((id) => entries.find((e) => e.player.id === id)).filter(Boolean) as LeagueEntry[];
  return (
    <section aria-label="My squad" className="space-y-3">
      <h1 className="text-[22px] font-bold tracking-tight" style={onInk}>{`My squad · ${squad.length}`}</h1>
      {squad.length ? (
        <CardsScope w="min(calc(100vw - 32px), 572px)" sports={sports}>
          <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: 8 }}>{squad.map((e) => <li key={e.player.id}><PlayerCard size="row" variant="player" player={e.player} event={e.event} /></li>)}</ul>
        </CardsScope>
      ) : <Panel><p className="text-[14px]" style={onInkMuted}>The host hasn't added players to your team yet.</p></Panel>}
    </section>
  );
}

type FixturesProps = { league: League; team: LeagueTeam; now: number; go: (next: { tab?: Tab; tie?: string }) => void; tieId: string | null; entries: LeagueEntry[]; facts: FactsOf; sports: SportKey[]; save: SaveLineup };

function Fixtures(props: FixturesProps) {
  const { league, team, now, go, tieId } = props;
  const mine = mineOf(league, team.id);
  const tie = mine.find((t) => t.id === tieId);
  if (tie) return <TieLineup {...props} tie={tie} side={sideOfTeam(tie, team.id)!} />;
  // Later rounds whose teams aren't decided yet are listed as closed, so the manager sees what may still come.
  const pending = [...new Set(league.ties.filter((t) => (!t.a || !t.b) && !mine.some((m) => m.round === t.round)).map((t) => t.round))].sort((x, y) => x - y);
  const sideName = (t: LeagueTie, w: Side) => league.teams.find((x) => x.id === t[w])?.name ?? ((w === "a" ? t.seedA : t.seedB) ? seedLabel((w === "a" ? t.seedA : t.seedB)!, league) : "TBD");
  const card = "flex w-full items-center gap-3 rounded-[20px] px-4 py-3.5 text-left transition-opacity active:opacity-80 disabled:opacity-55";
  return (
    <>
      <QuietButton onClick={() => go({})}><ArrowLeft className="h-4 w-4" /> Back to home</QuietButton>
      <h1 className="text-[22px] font-bold tracking-tight" style={onInk}>All fixtures</h1>
      {!mine.length && !pending.length ? <Panel><p className="text-[14px]" style={onInkMuted}>Your fixtures will appear here once the host creates them.</p></Panel> : null}
      <ul className="space-y-2.5">
        {mine.map((t) => {
          const state = teamLineupState(league, t, sideOfTeam(t, team.id)!, now);
          return (
            <li key={t.id}>
              <button type="button" disabled={state === "closed"} onClick={() => go({ tab: "fixtures", tie: t.id })} aria-label={`${roundName(league, t)}: ${sideName(t, "a")} v ${sideName(t, "b")}`} className={card} style={soft}>
                <span className="min-w-0 flex-1">
                  <span className="block text-[11.5px] font-semibold uppercase tracking-[0.14em]" style={onInkMuted}>{roundName(league, t)}</span>
                  <span className="mt-1 block break-words text-[15.5px] font-semibold leading-snug" style={onInk}>{sideName(t, "a")} <span style={onInkMuted}>v</span> {sideName(t, "b")}</span>
                  <span className="mt-2 block"><StateChip state={state} /></span>
                </span>
                <ChevronRight aria-hidden className="h-5 w-5 shrink-0" style={onInkMuted} />
              </button>
            </li>
          );
        })}
        {pending.map((round) => (
          <li key={`pending-${round}`}>
            <div className={`${card} opacity-55`} style={soft}>
              <span className="min-w-0 flex-1">
                <span className="block text-[11.5px] font-semibold uppercase tracking-[0.14em]" style={onInkMuted}>{roundName(league, league.ties.find((t) => t.round === round)!)}</span>
                <span className="mt-1 block text-[15.5px] font-semibold" style={onInk}>TBD <span style={onInkMuted}>v</span> TBD</span>
                <span className="mt-2 block"><StateChip state="closed" label="Teams to be decided" /></span>
              </span>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}

/** One tie for the signed-in team: the board with the deadline, then each match with its players. Picks save as a draft until confirmed. */
function TieLineup({ league, team, now, go, entries, facts, sports, save: saveLineup, tie, side }: FixturesProps & { tie: LeagueTie; side: Side }) {
  const other: Side = side === "a" ? "b" : "a";
  const opponent = league.teams.find((t) => t.id === tie[other]);
  const rec = lineupOf(league, tie, side);
  const locked = isLocked(league, tie, now);
  const state = teamLineupState(league, tie, side, now);
  const complete = lineupComplete(league, tie, side);
  const [editing, setEditing] = useState(false);
  const [picking, setPicking] = useState<Discipline | null>(null);
  const tieSports = formatSports(league.format);
  const [sport, setSport] = useState<LeagueSport>(tieSports[0]);
  const confirmed = Boolean(rec.confirmedAt) && !editing;
  const readOnly = locked || confirmed || state === "closed";
  const { disciplines } = league.format;
  const seats = disciplines.reduce((sum, d) => sum + seatsOf(d), 0);
  const filled = disciplines.reduce((sum, d) => sum + rec.spots[d.id].length, 0);
  const entryOf = (id: string) => entries.find((e) => e.player.id === id);
  const save = (spots: Record<string, string[]>, confirm = false) => saveLineup(tie.id, spots, confirm);
  const problems = lineupProblems(league, tie, side, facts);
  const ready = complete && !problems.length;
  // Why a player can't be added to a match: checked against the players who would stay beside them.
  const blocked = (d: Discipline, id: string) => { const list = rec.spots[d.id]; return playsElsewhere(league.format, rec.spots, d.id, id) ?? seatProblem(d, list.length < seatsOf(d) ? list : list.slice(1), id, facts); };
  const toggle = (d: Discipline, id: string) => {
    const list = rec.spots[d.id];
    if (!list.includes(id) && blocked(d, id)) return;
    save({ ...rec.spots, [d.id]: list.includes(id) ? list.filter((x) => x !== id) : [...list, id].slice(-seatsOf(d)) });
  };
  // The round locked while the picker was open: close it, the line-up is the host's now.
  useEffect(() => { if (locked) { setPicking(null); setEditing(false); } }, [locked]);
  const usedIn = (id: string, except: string) => disciplines.filter((d) => d.id !== except && rec.spots[d.id].includes(id)).map((d) => d.name);
  const reveal = canViewLineups(league, tie, now);
  const theirs = lineupOf(league, tie, other);
  const pct = seats ? Math.round((filled / seats) * 100) : 0;
  const cardW = "min(calc(100vw - 64px), 540px)";

  return (
    <>
      <QuietButton onClick={() => go({ tab: "fixtures" })}><ArrowLeft className="h-4 w-4" /> All fixtures</QuietButton>
      <Panel>
        <div className="flex items-center justify-between gap-3">
          <p className="text-[12px] font-semibold uppercase tracking-[0.14em]" style={onInkMuted}>{roundName(league, tie)}</p>
          <StateChip state={state} />
        </div>
        <div className="mt-4 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-start gap-2">
          {([[team, "You"], [opponent, "Opponent"]] as const).map(([t, tag], i) => (
            <div key={tag} className={`flex min-w-0 flex-col items-center gap-2 text-center ${i ? "order-3" : ""}`}>
              <Badge team={t} />
              <b className="break-words text-[14.5px] leading-tight" style={onInk}>{t?.name ?? "TBD"}</b>
            </div>
          ))}
          <span className="order-2 pt-3 text-[13px] font-bold tracking-[0.14em]" style={onInkMuted}>VS</span>
        </div>
        <div className="mt-4 border-t pt-3" style={hairline}><LockLine league={league} tie={tie} now={now} /></div>

        {state === "closed" ? <p className="mt-3 text-[13.5px] leading-snug" style={onInkMuted}>This line-up opens once your opponent is known.</p> : null}
        {locked ? (
          <p className="mt-3 text-[13.5px] leading-snug" style={onInkMuted}>
            Only the host can change this line-up after lock-in.{rec.autoFilled ? " Unfinished matches were filled in automatically at lock-in." : ""}{rec.changedAfterLock ? " The host changed it after lock-in." : ""}{rec.hostException ? " The host allowed an exception to a match rule." : ""}
          </p>
        ) : state !== "closed" ? (
          <div className="mt-4 space-y-2">
            {confirmed ? (
              <button type="button" onClick={() => setEditing(true)} className="flex h-[52px] w-full items-center justify-center gap-2 rounded-full text-[16px] font-semibold" style={{ ...soft, ...onInk }}><Pencil className="h-4 w-4" /> Edit squad</button>
            ) : (
              <button type="button" disabled={!ready} onClick={() => { void save(rec.spots, true).then((ok) => { if (ok) { setEditing(false); toast("Squad confirmed."); } }); }}
                className="flex h-[52px] w-full items-center justify-center gap-2 rounded-full text-[16px] font-semibold transition-opacity active:opacity-85"
                style={ready ? accentBg : { ...onInk, border: "1px solid hsl(var(--event-accent) / 0.5)", backgroundImage: `linear-gradient(90deg, hsl(var(--event-accent) / 0.32) ${pct}%, hsl(var(--event-on-ink) / 0.06) ${pct}%)` }}>
                <Check className="h-4 w-4" /> {rec.confirmedAt || rec.reopened ? "Confirm changes" : "Confirm squad"}
                {!complete ? <span className="text-[13px] font-semibold tabular-nums" style={onInkMuted}>{`${filled}/${seats} filled`}</span> : null}
              </button>
            )}
            {!confirmed && !complete && team.playerIds.length ? <div className="flex justify-center"><QuietButton onClick={() => { const spots = autoFillLineup(league, tie, side, facts); save(spots); toast(disciplines.every((d) => spots[d.id].length === seatsOf(d)) ? "Line-up filled in. Check it, then confirm." : "Some places are still empty: nobody left in your squad fits that match's rule. Ask your host."); }}><Wand2 className="h-4 w-4" /> Auto-fill</QuietButton></div> : null}
            {!confirmed && problems.length ? <p role="alert" className="flex items-center justify-center gap-1.5 text-center text-[13px] font-semibold" style={gold}><TriangleAlert className="h-4 w-4 shrink-0" /> {`${problems[0].name}: ${problems[0].problem.toLowerCase()}`}</p> : null}
            <p role="status" className="flex min-h-5 items-center justify-center gap-1.5 text-[13px] font-semibold" style={confirmed ? accentText : gold}>
              {confirmed ? <><Check className="h-4 w-4" /> Squad confirmed</> : rec.reopened || (editing && rec.confirmedAt) ? <><TriangleAlert className="h-4 w-4" /> {rec.reopened ? "Unconfirmed changes" : "Editing a confirmed squad"}</> : null}
            </p>
          </div>
        ) : null}
      </Panel>

      {state !== "closed" ? (
        <>
          {tieSports.length > 1 ? (
            <Seg<LeagueSport> label="Line-up sport" value={sport} onChange={setSport}
              options={tieSports.map((s): [LeagueSport, string] => { const ds = disciplines.filter((d) => d.sport === s); return [s, `${s} ${ds.filter((d) => rec.spots[d.id].length === seatsOf(d)).length}/${ds.length}`]; })} />
          ) : null}
          {/* While the line-up is open a tap on a card opens the picker; once it is read-only the cards open the large card as everywhere else. */}
          <CardsScope sheet={readOnly} w={cardW} sports={sports}>
            <CardsContext.Provider value={readOnly ? { fmt: "number" } : { fmt: "number", open: () => undefined }}>
              <ol className="space-y-3" style={{ listStyle: "none", margin: 0, padding: 0 }}>
                {disciplines.filter((d) => tieSports.length < 2 || d.sport === sport).map((d) => {
                  const list = rec.spots[d.id], need = seatsOf(d);
                  return (
                    <li key={d.id}>
                      <Panel>
                        <div className="flex items-baseline justify-between gap-3">
                          <h2 className="text-[16px] font-semibold" style={onInk}>{d.name}{d.who ? <span className="mt-0.5 block text-[12.5px] font-medium" style={onInkMuted}>{whoLabel(d.who)}</span> : null}</h2>
                          <span className="shrink-0 text-[12.5px] tabular-nums" style={onInkMuted}>{`${d.points} pts · ${list.length} of ${need}`}</span>
                        </div>
                        <div className="relative mt-3 grid gap-2">
                          {list.map((id) => { const e = entryOf(id); return e ? <PlayerCard key={id} size="row" variant="player" player={e.player} event={e.event} /> : null; })}
                          {Array.from({ length: need - list.length }, (_, i) => (
                            <div key={`empty-${i}`} className="flex h-14 items-center justify-center rounded-[18px] text-[14px] font-semibold" style={{ border: "1.5px dashed hsl(var(--event-on-ink) / 0.25)", ...onInkMuted }}>{readOnly ? "Not picked" : "Choose player"}</div>
                          ))}
                          {!readOnly ? <button type="button" aria-label={`Choose players for ${d.name}`} onClick={() => setPicking(d)} className="absolute inset-0 rounded-[18px]" /> : null}
                        </div>
                      </Panel>
                    </li>
                  );
                })}
              </ol>
            </CardsContext.Provider>
          </CardsScope>
        </>
      ) : null}

      {reveal && opponent ? (
        <Panel>
          <p className="flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.14em]" style={onInkMuted}><TeamDot colour={opponent.colour} logo={opponent.logo} /> {`${opponent.name} line-up`}</p>
          <ul className="mt-3 space-y-2.5">
            {disciplines.map((d) => (
              <li key={d.id} className="flex items-baseline justify-between gap-3 text-[14px]">
                <span style={onInkMuted}>{d.name}</span>
                <span className="text-right font-semibold" style={onInk}>{theirs.spots[d.id].map((id) => entryOf(id)).filter(Boolean).map((e) => shortName(e!.player.name)).join(" & ") || "Not picked"}</span>
              </li>
            ))}
          </ul>
        </Panel>
      ) : null}

      <LeagueSheet open={picking !== null && !readOnly} onClose={() => setPicking(null)} title={picking?.name ?? ""} note={picking ? `${picking.who ? `${whoLabel(picking.who)}. ` : ""}Pick ${seatsOf(picking) === 1 ? "1 player" : "2 players"}. Tap a player to add them, tap again to take them off.` : undefined} footer={<PrimaryButton onClick={() => setPicking(null)}>Done</PrimaryButton>}>
        {picking ? (
          <CardsScope sheet={false} w="min(calc(100vw - 40px), 478px)" sports={sports}>
            <CardsContext.Provider value={{ fmt: "number", open: (target) => toggle(picking, target.player.id) }}>
              <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "grid", gap: 8 }}>
                {team.playerIds.map((id) => {
                  const e = entryOf(id);
                  if (!e) return null;
                  const on = rec.spots[picking.id].includes(id), elsewhere = usedIn(id, picking.id), problem = on ? null : blocked(picking, id);
                  return (
                    <li key={id} aria-disabled={problem ? true : undefined} style={on ? { borderRadius: 18, outline: "2px solid hsl(var(--event-accent))", outlineOffset: -1 } : problem ? { opacity: 0.45 } : undefined}>
                      <PlayerCard size="row" variant="player" player={e.player} event={e.event} tag={on ? "Picked" : problem ? problem : elsewhere.length ? `In ${elsewhere.join(", ")}` : undefined} />
                    </li>
                  );
                })}
              </ul>
            </CardsContext.Provider>
          </CardsScope>
        ) : <span />}
      </LeagueSheet>
    </>
  );
}
