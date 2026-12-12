// A Manual tournament's public live page, read-only, laid out like The Court Collective's: sponsors under the header,
// then Table, Matches & Results (round tabs, tap a tie for its matches) and Squads. Ported from the prototype's LeagueLive.
import { useMemo } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Check, ChevronRight, ListOrdered, Swords, Users } from "lucide-react";
import { format } from "date-fns";
import { AnimatedLoader } from "../../../components/AnimatedLoader";
import { useEventLive } from "../../../lib/auction-live";
import { canViewLineups, formatSports, lineupOf, matchProblems, roundName, seedLabel, tickLocks, tieMatches, tieScore, tieStatus, type FactsOf, type LeagueTeam, type LeagueTie } from "./lib/team-league";
import { CardsScope, PlayerCard, cardSportFromLevel, type SportKey } from "./player-cards";
import { SponsorRotator } from "./SponsorRotator";
import { dashBg } from "./host-dashboard-ui";
import LeagueTable from "./LeagueTable";
import { LeagueContext, Panel, RoundChips, TeamDot, glass, hairline, onInk, onInkMuted, roundButton, soft, useNow, type LeagueCtx, type LeagueEntry, type RoundPick } from "./league-ui";
import { eventStart, fetchManualLeague, type ManualPublicPlayer } from "./api";

const TABS = [["table", "Table", ListOrdered], ["matches", "Matches & Results", Swords], ["squads", "Squads", Users]] as const;
type Tab = (typeof TABS)[number][0];
type Side = "a" | "b";
const SIDES: Side[] = ["a", "b"];
const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((word) => word[0]).join("").toUpperCase() || "?";
const pill = "inline-flex h-6 items-center rounded-full px-2.5 text-[11px] font-bold uppercase tracking-[0.08em]";

/** The public player as a card: name, photo, gender and their rating in the sports this event plays. */
const toEntry = (p: ManualPublicPlayer, sports: SportKey[]): LeagueEntry => ({
  player: {
    id: p.id, name: p.name, photo: p.photoUrl, gender: p.gender ?? undefined, events: 0,
    sports: Object.fromEntries(sports.map((k) => [k, cardSportFromLevel(k === "pd" ? p.padelLevel : p.pickleballLevel, k)])),
  },
  event: {},
} as LeagueEntry);

/** A team's logo, or its initials in its own colour; a dashed ring while the side is still to be decided. */
function Badge({ team, size = 48 }: { team?: LeagueTeam; size?: number }) {
  if (team?.logo) {
    return (
      <img src={team.logo} alt="" aria-hidden className="shrink-0 rounded-full object-cover"
        style={{ width: size, height: size, backgroundColor: "hsl(var(--event-on-ink) / 0.08)", border: `1.5px solid hsl(${team.colour})` }} />
    );
  }
  return (
    <span aria-hidden className="flex shrink-0 items-center justify-center rounded-full font-extrabold tracking-tight"
      style={team
        ? { width: size, height: size, fontSize: size * 0.34, backgroundColor: `hsl(${team.colour} / 0.2)`, border: `1.5px solid hsl(${team.colour})`, color: "hsl(var(--event-on-ink))" }
        : { width: size, height: size, fontSize: size * 0.34, border: "1.5px dashed hsl(var(--event-on-ink) / 0.3)", color: "hsl(var(--event-on-ink-muted))" }}>
      {team ? initials(team.name) : "?"}
    </span>
  );
}

export default function ManualLive() {
  const { slug = "" } = useParams();
  const [params, setParams] = useSearchParams();
  const queryClient = useQueryClient();
  const { data, isLoading, isError } = useQuery({ queryKey: ["manual-league-public", slug], queryFn: () => fetchManualLeague(slug), enabled: Boolean(slug) });
  // Every score or change on the server signals this event's room; refetch then.
  useEventLive(slug || null, () => queryClient.invalidateQueries({ queryKey: ["manual-league-public", slug] }));
  const now = useNow();
  // Read-only: a round whose lock-in time has passed shows as locked here before the server's next tick.
  // Gender only here: enough for gender rules; the server checks levels with everything it knows.
  const facts = useMemo((): FactsOf => {
    const byId = new Map((data?.players ?? []).map((p) => [p.id, p.gender]));
    return (id) => { const g = (byId.get(id) ?? "").trim().toLowerCase(); return { gender: g === "m" || g === "male" ? "Male" : g === "f" || g === "female" ? "Female" : g ? "Other" : undefined }; };
  }, [data?.players]);
  const league = useMemo(() => (data ? tickLocks(data.league, now, facts) : null), [data, now, facts]);

  const ctx = useMemo((): LeagueCtx | null => {
    if (!data || !league) return null;
    const sports = formatSports(league.format).map((sport): SportKey => (sport === "Padel" ? "pd" : "pb"));
    const entries = new Map(data.players.map((p) => [p.id, toEntry(p, sports)]));
    return {
      league, sports,
      entryOf: (id) => entries.get(id),
      teamOfPlayer: (id) => league.teams.find((team) => team.playerIds.includes(id)),
      teamById: (id) => league.teams.find((team) => team.id === id),
    };
  }, [data, league]);

  if (isLoading) return <div className="flex min-h-screen items-center justify-center" style={dashBg}><AnimatedLoader /></div>;
  if (isError || !data || !league || !ctx) {
    return (
      <div className="flex min-h-screen items-center justify-center px-4" style={dashBg}>
        <Panel className="max-w-sm text-center">
          <p className="text-[17px] font-semibold" style={onInk}>Tournament not found</p>
          <p className="mt-1 text-[13.5px]" style={onInkMuted}>It may not be published yet.</p>
          <Link to="/events" className="mt-4 inline-flex h-11 items-center rounded-full px-5 text-[14px] font-semibold" style={roundButton}>All tournaments</Link>
        </Panel>
      </div>
    );
  }
  const { event, sponsors } = data;

  const set = (changes: Record<string, string | null>, replace = true) => setParams((prev) => {
    const p = new URLSearchParams(prev);
    Object.entries(changes).forEach(([k, v]) => (v === null ? p.delete(k) : p.set(k, v)));
    return p;
  }, { replace });
  const tab: Tab = TABS.find(([id]) => id === params.get("tab"))?.[0] ?? "matches";
  const rounds = [...new Set(league.ties.map((t) => t.round))].sort((a, b) => a - b);
  const askedRound = Number(params.get("round"));
  const round: RoundPick = params.get("round") !== null && rounds.includes(askedRound) ? askedRound : "all";
  const individuals = league.format.participantType === "individuals";
  const logo = event.logoUrl;

  /** A tie opens once its line-ups are locked or any score is in, so no team sees the other's picks early. */
  const viewable = (tie: LeagueTie) => Boolean(tie.a && tie.b) && (canViewLineups(league, tie, now) || tieMatches(league, tie.id).length > 0);
  const openTie = league.ties.find((t) => t.id === params.get("tie") && viewable(t));
  const sideName = (tie: LeagueTie, w: Side) => {
    const seed = w === "a" ? tie.seedA : tie.seedB;
    return ctx.teamById(tie[w])?.name ?? (seed ? seedLabel(seed, league) : "To be decided");
  };
  const tieLabel = (tie: LeagueTie) => {
    const name = roundName(league, tie);
    const group = tie.stage === "group" && !tie.manual && league.format.groups > 1 ? `Group ${(ctx.teamById(tie.a)?.group ?? 0) + 1}` : "";
    return [name, group, tie.name && tie.name !== name ? tie.name : "", tie.stage === "friendly" && name !== "Friendly" ? "Friendly" : ""].filter(Boolean).join(" · ");
  };

  /** The scorecard for one tie: both teams, matches won, and the points in the middle. */
  const resultCard = (tie: LeagueTie, hero = false) => {
    const score = tieScore(league.format, tieMatches(league, tie.id));
    const status = tieStatus(league, tie);
    const ready = Boolean(tie.a && tie.b);
    const lead: Side | null = score.a === score.b ? null : score.a > score.b ? "a" : "b";
    const open = viewable(tie);
    const wins = { a: score.winsA, b: score.winsB };
    const body = (
      <>
        <span className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-start gap-1 px-3 pb-4 pt-5">
          {SIDES.map((w) => (
            <span key={w} className={`flex min-w-0 flex-col items-center gap-2 text-center ${w === "b" ? "order-3" : ""}`} style={{ opacity: lead && lead !== w ? 0.55 : 1 }}>
              <Badge team={ctx.teamById(tie[w])} size={hero ? 56 : 48} />
              <strong className="line-clamp-2 min-h-[2.5em] break-words text-[14.5px] font-semibold leading-tight [text-wrap:balance]" style={onInk}>{sideName(tie, w)}</strong>
              {ready ? <span className="text-[11.5px]" style={onInkMuted}><b className="text-[15px] tabular-nums" style={onInk}>{wins[w]}</b>{` ${wins[w] === 1 ? "match" : "matches"} won`}</span> : null}
            </span>
          ))}
          <span className="order-2 flex min-w-[76px] flex-col items-center gap-1.5 pt-2">
            {ready
              ? <b className={`${hero ? "text-[36px]" : "text-[30px]"} font-extrabold leading-none tabular-nums tracking-tight`} style={onInk}>{score.a}<i className="mx-1 not-italic opacity-40">–</i>{score.b}</b>
              : <b className="text-[18px] font-bold italic" style={onInkMuted}>v</b>}
            {ready ? <small className="text-[10px] font-semibold uppercase tracking-[0.14em]" style={onInkMuted}>Points</small> : null}
            {status === "live" ? <span className={pill} style={{ backgroundColor: "hsl(var(--event-accent) / 0.16)", color: "hsl(var(--event-accent))" }}>Live</span> : null}
            {status === "done" ? <span className={pill} style={{ backgroundColor: "hsl(var(--event-success) / 0.18)", color: "hsl(var(--event-success-text))" }}>Final</span> : null}
          </span>
        </span>
        {ready && !open ? <small className="block px-4 pb-3 text-center text-[12px]" style={onInkMuted}>Line-ups appear when this round locks</small> : null}
        <span className="flex items-center justify-between gap-3 border-t px-4 py-2.5 text-[11.5px] font-medium" style={{ ...hairline, ...onInkMuted }}>
          <span className="truncate">{tieLabel(tie)}</span>
          {open && !hero ? <ChevronRight aria-hidden className="h-4 w-4 shrink-0" style={onInk} /> : null}
        </span>
      </>
    );
    const cls = "block w-full overflow-hidden rounded-[22px] text-left";
    return open && !hero
      ? <button type="button" aria-label={`${sideName(tie, "a")} v ${sideName(tie, "b")}, ${tieLabel(tie)}. Open matches`} onClick={() => { set({ tab: "matches", tie: tie.id }, false); window.scrollTo({ top: 0 }); }} className={`${cls} transition-opacity active:opacity-80`} style={glass}>{body}</button>
      : <div className={cls} style={glass}>{body}</div>;
  };

  /** One tie opened up: each match with who played and the score. */
  const tieDetail = (tie: LeagueTie) => {
    const matches = tieMatches(league, tie.id);
    const reveal = canViewLineups(league, tie, now);
    const decided = (tie.stage === "semi" || tie.stage === "final") && tieScore(league.format, matches).winner !== null;
    const players = (ids: string[] | undefined) => (ids ?? []).map((id) => ctx.entryOf(id)?.player.name ?? "").filter(Boolean);
    return (
      <section aria-label={`${sideName(tie, "a")} v ${sideName(tie, "b")}`} className="space-y-3">
        <button type="button" onClick={() => set({ tie: null })} className="flex h-11 items-center gap-2 rounded-full px-4 text-[14px] font-semibold" style={{ ...soft, ...onInk }}><ArrowLeft className="h-4 w-4" />All matches</button>
        {resultCard(tie, true)}
        <ul className="space-y-2.5">
          {league.format.disciplines.map((d) => {
            const m = matches.find((x) => x.disciplineId === d.id);
            const result = !m ? "–" : m.outcome === "wo" ? "W/O" : m.outcome === "ret" ? "Ret." : `${m.a}–${m.b}`;
            // A knockout tie is over once a team has the wins it needs: the rest are not played.
            const sub = !m ? (decided ? "Not played" : "To play") : m.outcome === "wo" ? "Walkover" : m.outcome === "ret" ? "Retired" : "Final";
            return (
              <li key={d.id} className="rounded-[20px] px-4 py-3.5" style={glass}>
                <div className="flex items-center justify-between gap-3">
                  <strong className="min-w-0 truncate text-[14.5px] font-semibold" style={onInk}>{d.name}</strong>
                  <span className="shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold" style={{ ...soft, ...onInkMuted }}>{`${d.points} pts`}</span>
                </div>
                <div className="mt-3 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3">
                  {SIDES.map((w) => {
                    const rec = lineupOf(league, tie, w);
                    const names = players((w === "a" ? m?.lineupA : m?.lineupB) ?? (reveal ? rec.spots[d.id] : undefined));
                    const won = m?.winner === w;
                    return (
                      <span key={w} className={`min-w-0 ${w === "b" ? "order-3 text-right" : ""}`} style={{ opacity: m && !won ? 0.6 : 1 }}>
                        <small className={`flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] ${w === "b" ? "flex-row-reverse" : ""}`} style={onInkMuted}>
                          <span className="truncate">{sideName(tie, w)}</span>
                          {won ? <Check aria-label="Won this match" className="h-3.5 w-3.5 shrink-0" style={{ color: "hsl(var(--event-success-text))" }} /> : null}
                        </small>
                        {names.length ? names.map((n) => <span key={n} className="mt-0.5 block truncate text-[14px] font-medium" style={onInk}>{n}</span>) : m ? null : <span className="mt-0.5 block text-[13px]" style={onInkMuted}>To be named</span>}
                        {reveal && rec.changedAfterLock ? <span className="mt-1 inline-block text-[11px] font-semibold" style={{ color: "hsl(var(--event-medal-gold))" }}>Changed after lock</span> : null}
                        {reveal && rec.hostException && d.who && (d.who.skill || matchProblems(d, rec.spots[d.id] ?? [], facts).length) ? <span className="ml-1.5 mt-1 inline-block text-[11px] font-semibold" style={{ color: "hsl(var(--event-medal-gold))" }}>Host exception</span> : null}
                      </span>
                    );
                  })}
                  <span className="order-2 flex min-w-[64px] flex-col items-center">
                    <b className="text-[22px] font-extrabold leading-none tabular-nums" style={m ? onInk : onInkMuted}>{result}</b>
                    <small className="mt-1 text-[10.5px] font-semibold uppercase tracking-[0.1em]" style={onInkMuted}>{sub}</small>
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      </section>
    );
  };

  const squad = ctx.teamById(params.get("team")) ?? league.teams[0];
  const shownTies = league.ties.filter((t) => round === "all" || t.round === round);

  return (
    <LeagueContext.Provider value={ctx}>
      <div className="min-h-screen pb-16" style={dashBg}>
        <header className="sticky top-0 z-30 backdrop-blur-xl" style={{ backgroundColor: "hsl(var(--event-ink) / 0.82)", borderBottom: "1px solid hsl(var(--event-on-ink) / 0.08)" }}>
          <div className="mx-auto flex max-w-[720px] items-center gap-3 px-4 py-3 sm:px-6">
            {logo ? <img src={logo} alt="" className="h-10 w-10 shrink-0 rounded-xl object-cover" /> : null}
            <div className="min-w-0 flex-1">
              <h1 className="truncate text-[18px] font-bold leading-tight tracking-tight" style={onInk}>{event.title}</h1>
              <p className="truncate text-[12.5px]" style={onInkMuted}>{[format(eventStart(event), "d MMM yyyy"), [event.venueName, event.venueArea].filter(Boolean).join(", ")].filter(Boolean).join(" · ")}</p>
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-[720px] px-4 pt-3 sm:px-6">
          <SponsorRotator sponsors={sponsors} />

          <nav aria-label="Live page sections" className="mt-3 grid grid-cols-[1fr_1.7fr_1fr] gap-1 border-b" style={hairline}>
            {TABS.map(([id, label, Icon]) => (
              <button key={id} type="button" aria-current={tab === id ? "page" : undefined} onClick={() => set({ tab: id, tie: null })}
                className="-mb-px flex h-[58px] min-w-0 flex-col items-center justify-center gap-1 border-b-2 px-1 text-[12px] font-semibold"
                style={tab === id ? { ...onInk, borderColor: "hsl(var(--event-accent))" } : { ...onInkMuted, borderColor: "transparent" }}>
                <Icon aria-hidden className="h-4 w-4" /><span className="truncate">{id === "squads" && individuals ? "Entries" : label}</span>
              </button>
            ))}
          </nav>

          <div className="pt-5">
            {!league.teams.length || !squad ? (
              <Panel className="text-center">
                <p className="text-[17px] font-semibold" style={onInk}>Nothing to follow yet</p>
                <p className="mx-auto mt-1 max-w-[34ch] text-[13.5px] leading-snug" style={onInkMuted}>Scores and the table appear here once the teams are set and play begins.</p>
              </Panel>
            ) : tab === "table" ? (
              <section aria-label="Table"><LeagueTable /></section>
            ) : tab === "squads" ? (
              <section aria-label={`${squad.name} squad`} className="space-y-4">
                <div role="group" aria-label="Team" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:-mx-6 sm:px-6 [&::-webkit-scrollbar]:hidden">
                  {league.teams.map((team) => (
                    <button key={team.id} type="button" aria-pressed={team.id === squad.id} onClick={() => set({ team: team.id })}
                      className="flex h-11 shrink-0 items-center gap-2 whitespace-nowrap rounded-full px-4 text-[14px] font-semibold"
                      style={team.id === squad.id ? { ...soft, ...onInk, borderColor: `hsl(${team.colour})` } : { ...soft, ...onInkMuted }}>
                      <TeamDot colour={team.colour} logo={team.logo} />{team.name}
                    </button>
                  ))}
                </div>
                {squad.playerIds.length ? (
                  <CardsScope sports={ctx.sports}>
                    <div className="enrows">
                      {squad.playerIds.map((id) => { const entry = ctx.entryOf(id); return entry ? <PlayerCard key={id} size="row" variant="player" player={entry.player} event={entry.event} /> : null; })}
                    </div>
                  </CardsScope>
                ) : <Panel className="text-center"><p className="text-[14px]" style={onInkMuted}>No players in this team yet.</p></Panel>}
              </section>
            ) : openTie ? tieDetail(openTie) : !league.ties.length ? (
              <Panel className="text-center">
                <p className="text-[17px] font-semibold" style={onInk}>No matches yet</p>
                <p className="mx-auto mt-1 max-w-[34ch] text-[13.5px] leading-snug" style={onInkMuted}>Matches appear here once the organiser draws the fixtures.</p>
              </Panel>
            ) : (
              <section aria-label="Matches and results" className="space-y-4">
                <RoundChips league={league} value={round} onChange={(r) => set({ round: r === "all" ? null : String(r) })} />
                <ul className="grid gap-3 sm:grid-cols-2">{shownTies.map((tie) => <li key={tie.id}>{resultCard(tie)}</li>)}</ul>
              </section>
            )}
          </div>
        </main>
      </div>
    </LeagueContext.Provider>
  );
}
