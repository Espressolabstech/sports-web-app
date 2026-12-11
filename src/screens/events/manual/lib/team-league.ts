// Team league rules: a host-defined format (teams, groups, the matches in a tie and their points),
// fixtures, tie scoring, tables and knockout seeding. Pure: no storage, no React.
// Adapted from The Court Collective's scoring rules, with the fixed constants turned into format data.
import robin from "roundrobin";

/** The shared player level ladder, lowest first (kept in step with the player cards). */
export const LEVELS = ["Beginner", "Beginner+", "Intermediate", "Intermediate+", "Advanced", "Advanced+", "Pro"];
/** Indian mobile numbers: the last ten digits, however the number was typed. Empty when it isn't one. */
export function normalisePhone(input: string): string {
  const digits = input.replace(/\D/g, "").replace(/^(91|0)(?=\d{10}$)/, "");
  return /^[6-9]\d{9}$/.test(digits) ? digits : "";
}

export type LeagueSport = "Padel" | "Pickleball";
export type WhoGender = "men" | "women" | "mixed";
/** by level: max is a position on the shared level ladder (LEVELS), always per player. by rating: max is a rating number, per player or for the pair together. */
export type WhoSkill = { by: "level" | "rating"; max: number; scope: "each" | "pair" };
/** Who may play a match. Absent, or with neither part, means anyone. */
export type Who = { gender?: WhoGender; skill?: WhoSkill };
export type Discipline = { id: string; name: string; sport: LeagueSport; kind: "singles" | "doubles"; points: number; who?: Who };
export type Knockout = "none" | "final" | "semis";
export type ParticipantType = "teams" | "individuals";
/** participantType: teams are squads; individuals are solo players or fixed pairs. meetings: how many times teams in a group play each other (1 when missing). One group means a single table with no group stage. */
/** "win": the tie winner gets the bonus. "sweep": only a team that wins every match in the tie gets it. */
export type BonusRule = "win" | "sweep";
/**
 * Optional rulebook settings (all off unless set, so older events behave as before):
 * onePerTie: each player plays at most one match in a tie.
 * tiebreak "headToHead": level on points and ties won, two teams are split by their own result; three or more stay level for the organisers.
 * fixedPairings: a seeded tie keeps the teams it was drawn with when an earlier score is corrected; the change is flagged instead (pairingChanges).
 * knockoutWinByTwo: pickleball semi-finals and final are won by two points (12-10, 13-11 ...) instead of a golden point at 10-10.
 */
export type LeagueFormat = { participantType?: ParticipantType; teamCount: number; groups: number; disciplines: Discipline[]; tieBonus: number; bonusRule?: BonusRule; crossover: boolean; knockout: Knockout; meetings?: 1 | 2; onePerTie?: boolean; tiebreak?: "headToHead"; fixedPairings?: boolean; knockoutWinByTwo?: boolean };
/** colour is an HSL triplet, e.g. "178 62% 50%". group is 0-based. */
/** The person who sets a team's line-ups: phone is a ten-digit mobile number, unique within the event. */
export type TeamContact = { name: string; phone: string };
/** logo: the team's own image (URL or data URI); screens fall back to initials without one. */
export type LeagueTeam = { id: string; name: string; colour: string; group: number; playerIds: string[]; contact?: TeamContact; logo?: string };
/** friendly: played and scored, but counts in no table and decides nothing. */
export type TieStage = "group" | "cross" | "semi" | "final" | "friendly";
/** Where a team in a later tie comes from, until the earlier results decide it. */
export type Seed = { kind: "group"; group: number; pos: number } | { kind: "table"; pos: number } | { kind: "winner"; tieId: string };
/** manual: added by the host by hand rather than drawn from the format; name is its heading. */
export type LeagueTie = { id: string; stage: TieStage; round: number; a: string | null; b: string | null; seedA?: Seed; seedB?: Seed; manual?: boolean; name?: string };
export type Outcome = "score" | "wo" | "ret";
export type LeagueMatch = { tieId: string; disciplineId: string; a: number; b: number; winner: "a" | "b"; outcome: Outcome; lineupA?: string[]; lineupB?: string[] };
/** The tournament clock and the two numbers its expected length is worked out from. Times are epoch milliseconds. */
export type LeagueTimer = { startedAt?: number; endedAt?: number; courts?: number; matchMinutes?: number };
/** One side of a tie as the host picks it: a team's id, or a finishing place that fills in once results decide it. */
export type TieSide = string | Seed;
/** A tie's line-up lock. lockedAt: when it locked. unlocked: the host reopened it, so the round's time no longer locks it. */
export type TieLock = { lockedAt?: string; unlocked?: boolean };
/** One team's line-up for a tie: the players in each match, by match id. */
/** hostException: the host saved it although it breaks a match's rule. confirmedAt: the team's contact confirmed it. reopened: it was confirmed, then edited and not confirmed again. */
export type LineupRec = { spots: Record<string, string[]>; autoFilled?: boolean; changedAfterLock?: boolean; confirmedAt?: string; reopened?: boolean; hostException?: boolean };
/** roundLocks: the host's lock-in time (ISO) per round number. lineups are keyed by lineupKey(tie, side). */
export type League = {
  format: LeagueFormat; formatSet: boolean; teams: LeagueTeam[]; ties: LeagueTie[]; matches: LeagueMatch[]; timer?: LeagueTimer;
  roundLocks?: Record<number, string>; tieLocks?: Record<string, TieLock>; lineups?: Record<string, LineupRec>;
};

export const TEAM_LIMITS = { min: 2, max: 16 };
export const GROUP_LIMITS = { min: 1, max: 4 };
export const MAX_DISCIPLINES = 12;

/** The Court Collective's seven matches, their points and the tie bonus. */
export const COURT_COLLECTIVE_FORMAT: LeagueFormat = {
  teamCount: 8,
  groups: 2,
  disciplines: [
    { id: "padel_inter", sport: "Padel", kind: "doubles", name: "Intermediate Doubles (GN)", points: 10, who: { skill: { by: "level", max: 2, scope: "each" } } },
    { id: "padel_mixed", sport: "Padel", kind: "doubles", name: "Open Mixed Doubles", points: 15, who: { gender: "mixed" } },
    { id: "padel_mens", sport: "Padel", kind: "doubles", name: "Open Men's Doubles", points: 15, who: { gender: "men" } },
    { id: "pb_singles", sport: "Pickleball", kind: "singles", name: "Open Men's Singles", points: 10, who: { gender: "men" } },
    { id: "pb_inter", sport: "Pickleball", kind: "doubles", name: "Intermediate Doubles (GN)", points: 10, who: { skill: { by: "level", max: 2, scope: "each" } } },
    { id: "pb_mixed", sport: "Pickleball", kind: "doubles", name: "Open Mixed Doubles", points: 15, who: { gender: "mixed" } },
    { id: "pb_mens", sport: "Pickleball", kind: "doubles", name: "Open Men's Doubles", points: 15, who: { gender: "men" } },
  ],
  tieBonus: 10,
  crossover: true,
  knockout: "semis",
};

export const emptyLeague = (): League => ({ format: structuredCloneSafe(COURT_COLLECTIVE_FORMAT), formatSet: false, teams: [], ties: [], matches: [] });
function structuredCloneSafe<T>(value: T): T { return JSON.parse(JSON.stringify(value)) as T; }

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, Math.round(n) || lo));

/** A crossover round needs two groups of the same, even size. */
export const canCrossover = (f: Pick<LeagueFormat, "teamCount" | "groups">) => f.groups === 2 && f.teamCount % 4 === 0;
/** Every group needs at least two teams. */
export const maxGroups = (teamCount: number) => Math.min(GROUP_LIMITS.max, Math.floor(teamCount / 2));

/** Brings a format inside the limits, so a saved format can always produce fixtures. */
export function normaliseFormat(f: LeagueFormat): LeagueFormat {
  const teamCount = clamp(f.teamCount, TEAM_LIMITS.min, TEAM_LIMITS.max);
  const groups = clamp(f.groups, GROUP_LIMITS.min, maxGroups(teamCount));
  return {
    participantType: f.participantType === "individuals" ? "individuals" : "teams",
    teamCount, groups,
    disciplines: f.disciplines.slice(0, MAX_DISCIPLINES).map(({ who: rule, ...d }) => {
      const who = cleanWho(rule, d.kind);
      return { ...d, name: d.name.trim() || "Match", points: clamp(d.points, 1, 100), ...(who ? { who } : {}) };
    }),
    tieBonus: Math.min(100, Math.max(0, Math.round(f.tieBonus) || 0)),
    bonusRule: f.bonusRule === "sweep" ? "sweep" : "win",
    crossover: f.crossover && canCrossover({ teamCount, groups }),
    knockout: f.knockout === "semis" && !canSemis({ teamCount }) ? "final" : f.knockout,
    meetings: f.meetings === 2 ? 2 : 1,
    ...(f.onePerTie ? { onePerTie: true } : {}),
    ...(f.tiebreak === "headToHead" ? { tiebreak: "headToHead" as const } : {}),
    ...(f.fixedPairings ? { fixedPairings: true } : {}),
    ...(f.knockoutWinByTwo ? { knockoutWinByTwo: true } : {}),
  };
}
/** Semi-finals need four teams to qualify. */
export const canSemis = (f: Pick<LeagueFormat, "teamCount">) => f.teamCount >= 4;
/** The sports a format is played in, read from the matches in a tie. Both when no match is set yet. */
export function formatSports(f: Pick<LeagueFormat, "disciplines">): LeagueSport[] {
  const used = (["Padel", "Pickleball"] as const).filter((sport) => f.disciplines.some((d) => d.sport === sport));
  return used.length ? used : ["Padel", "Pickleball"];
}

/* ── Templates: starting points a host can change afterwards ───────── */

export type StructureTemplate = { id: string; name: string; note: string; minTeams: number; apply: Pick<LeagueFormat, "groups" | "crossover" | "knockout" | "meetings"> };
export const STRUCTURE_TEMPLATES: StructureTemplate[] = [
  { id: "table", name: "Everyone plays everyone", note: "One table, no groups. Top of the table wins.", minTeams: 2, apply: { groups: 1, meetings: 1, crossover: false, knockout: "none" } },
  { id: "table-final", name: "Table, then a final", note: "Everyone plays everyone, then the top two play a final.", minTeams: 3, apply: { groups: 1, meetings: 1, crossover: false, knockout: "final" } },
  { id: "twice", name: "Play each other twice", note: "Everyone plays everyone two times. Good for three or four teams.", minTeams: 2, apply: { groups: 1, meetings: 2, crossover: false, knockout: "none" } },
  { id: "groups-semis", name: "Two groups, then knockouts", note: "Two groups, then the top two of each play semi-finals and a final.", minTeams: 4, apply: { groups: 2, meetings: 1, crossover: false, knockout: "semis" } },
  { id: "collective", name: "The Court Collective", note: "Two groups, a crossover round, then semi-finals and a final.", minTeams: 8, apply: { groups: 2, meetings: 1, crossover: true, knockout: "semis" } },
];
/** The template a format currently matches, if any. */
export const templateOf = (f: LeagueFormat) => STRUCTURE_TEMPLATES.find((t) =>
  t.apply.groups === f.groups && (t.apply.meetings ?? 1) === (f.meetings ?? 1) && t.apply.crossover === f.crossover && t.apply.knockout === f.knockout)?.id ?? null;
/** Applies a template's rounds, raising the team count only when the template needs more teams. Matches in a tie are left alone. */
export const applyTemplate = (f: LeagueFormat, t: StructureTemplate): LeagueFormat =>
  normaliseFormat({ ...f, ...t.apply, teamCount: Math.max(f.teamCount, t.id === "collective" ? Math.ceil(Math.max(f.teamCount, t.minTeams) / 4) * 4 : t.minTeams) });

const doubles = (sport: LeagueSport, names: string[], points: number[]): Discipline[] =>
  names.map((name, i) => { const who = suggestWho(name, "doubles"); return { id: `${sport === "Padel" ? "pd" : "pb"}_${i + 1}_${name.toLowerCase().replace(/[^a-z0-9]+/g, "_")}`, sport, kind: "doubles" as const, name, points: points[i], ...(who ? { who } : {}) }; });
/** Ready-made lists of the matches in a tie for one sport. */
export const tiePresets = (sport: LeagueSport): { id: string; name: string; disciplines: Discipline[] }[] => [
  { id: "three", name: "3 matches", disciplines: doubles(sport, ["Men's Doubles", "Women's Doubles", "Mixed Doubles"], [10, 10, 10]) },
  { id: "five", name: "5 matches", disciplines: doubles(sport, ["Men's Doubles 1", "Men's Doubles 2", "Women's Doubles", "Mixed Doubles", "Open Doubles"], [10, 10, 10, 15, 15]) },
];

/** A format in one line, e.g. "8 teams · 2 groups · crossover · semis · 7 matches". */
export function formatSummary(f: LeagueFormat): string {
  const unit = f.participantType === "individuals" ? "entries" : "teams";
  return [
    `${f.teamCount} ${unit}`, f.groups === 1 ? "one table" : `${f.groups} groups`, f.meetings === 2 ? "play twice" : "", f.crossover ? "crossover" : "",
    f.knockout === "semis" ? "semis" : f.knockout === "final" ? "final" : "", `${f.disciplines.length} ${f.disciplines.length === 1 ? "match" : "matches"}`,
  ].filter(Boolean).join(" · ");
}

/* ── Who can play a match ───────────────────────────────── */
// Rules are data on each match. The league only stores player ids, so every check takes a lookup of what is known about a player.

/** What a rule can be checked against: gender is "Male", "Female" or "Other"; rating and level are for the match's sport. */
export type PlayerFacts = { gender?: string; rating?: number; level?: string };
export type FactsOf = (playerId: string, sport: LeagueSport) => PlayerFacts | undefined;
export const RATING_CAP = { min: 1, max: 20 };

/** A rule the checks can rely on: mixed and pair totals need two players, a level is on the ladder, an empty rule is no rule. */
export function cleanWho(who: Who | undefined, kind: Discipline["kind"]): Who | undefined {
  if (!who) return undefined;
  const gender = who.gender === "men" || who.gender === "women" || (who.gender === "mixed" && kind === "doubles") ? who.gender : undefined;
  let skill: WhoSkill | undefined;
  if (who.skill?.by === "level" && Number.isFinite(who.skill.max)) skill = { by: "level", max: Math.min(LEVELS.length - 1, Math.max(0, Math.round(who.skill.max))), scope: "each" };
  if (who.skill?.by === "rating" && Number.isFinite(who.skill.max)) skill = { by: "rating", max: Math.min(RATING_CAP.max, Math.max(RATING_CAP.min, Math.round(who.skill.max * 10) / 10)), scope: who.skill.scope === "pair" && kind === "doubles" ? "pair" : "each" };
  return gender || skill ? { ...(gender ? { gender } : {}), ...(skill ? { skill } : {}) } : undefined;
}
/** The rule in a few words: "Anyone", "Mixed", "Men · pair total up to 7.0". */
export function whoLabel(who?: Who): string {
  const gender = who?.gender === "men" ? "Men" : who?.gender === "women" ? "Women" : who?.gender === "mixed" ? "Mixed" : "";
  const k = who?.skill;
  const skill = !k ? "" : k.by === "level" ? `up to ${LEVELS[k.max]}` : k.scope === "pair" ? `pair total up to ${k.max.toFixed(1)}` : `up to ${k.max.toFixed(1)}`;
  return skill ? `${gender || "Anyone"} · ${skill}` : gender || "Anyone";
}
/** The rule a match's name suggests: "Mixed Doubles" → mixed, "Men's Doubles" → men, "Intermediate Doubles" → up to Intermediate. */
export function suggestWho(name: string, kind: Discipline["kind"]): Who | undefined {
  const text = name.toLowerCase();
  const gender: WhoGender | undefined = /mixed/.test(text) ? "mixed" : /women|ladies|girls/.test(text) ? "women" : /\bmen|\bboys/.test(text) ? "men" : undefined;
  const level = [...LEVELS].sort((a, b) => b.length - a.length).find((l) => text.includes(l.toLowerCase()));
  return cleanWho({ gender, ...(level ? { skill: { by: "level", max: LEVELS.indexOf(level), scope: "each" } } : {}) }, kind);
}
/** Why a player can't take a place in a match beside the players already in it, or null when they can. */
export function seatProblem(d: Discipline, others: string[], playerId: string, facts: FactsOf): string | null {
  const who = d.who;
  if (!who) return null;
  const me = facts(playerId, d.sport) ?? {};
  if (who.gender) {
    if (!me.gender) return "No gender on file";
    if (who.gender === "men" && me.gender !== "Male") return "Men only";
    if (who.gender === "women" && me.gender !== "Female") return "Women only";
    if (who.gender === "mixed") {
      if (me.gender !== "Male" && me.gender !== "Female") return "Mixed needs one man and one woman";
      if (others.some((id) => facts(id, d.sport)?.gender === me.gender)) return `Mixed needs one ${me.gender === "Male" ? "woman" : "man"}`;
    }
  }
  const k = who.skill;
  if (k?.by === "level") {
    const rank = me.level ? LEVELS.indexOf(me.level) : -1;
    if (rank < 0) return "No level on file";
    if (rank > k.max) return `Above ${LEVELS[k.max]}`;
  }
  if (k?.by === "rating") {
    if (typeof me.rating !== "number") return "No rating on file";
    if (k.scope === "each" && me.rating > k.max) return `Above ${k.max.toFixed(1)}`;
    if (k.scope === "pair") {
      const total = me.rating + others.reduce((sum, id) => sum + (facts(id, d.sport)?.rating ?? 0), 0);
      if (total > k.max) return others.length ? `Pair total would be ${total.toFixed(1)}` : `Above ${k.max.toFixed(1)}`;
    }
  }
  return null;
}
/** What is wrong with the players picked for one match, in plain words. Empty when they all fit. */
export const matchProblems = (d: Discipline, ids: string[], facts: FactsOf): string[] =>
  [...new Set(ids.map((id) => seatProblem(d, ids.filter((x) => x !== id), id, facts)).filter((x): x is string => Boolean(x)))];
/** With onePerTie: the other match in this tie a player is already picked for, as "Already in Men's Singles". */
export function playsElsewhere(format: LeagueFormat, spots: Record<string, string[]>, disciplineId: string, playerId: string): string | null {
  if (!format.onePerTie) return null;
  const other = format.disciplines.find((d) => d.id !== disciplineId && (spots[d.id] ?? []).includes(playerId));
  return other ? `Already in ${other.name}` : null;
}
const spotsProblems = (format: LeagueFormat, spots: Record<string, string[]>, facts?: FactsOf) =>
  format.disciplines.flatMap((d) => {
    const ids = spots[d.id] ?? [];
    const twice = ids.some((id) => playsElsewhere(format, spots, d.id, id)) ? "A player can only play one match in a tie" : null;
    const problem = (facts ? matchProblems(d, ids, facts)[0] : undefined) ?? twice;
    return problem ? [{ id: d.id, name: d.name, problem }] : [];
  });
/** Squad members a rule can't be checked for, by what they lack. A player counts once per detail. */
export function missingDetails(format: LeagueFormat, playerIds: string[], facts: FactsOf): { gender: string[]; level: string[]; rating: string[] } {
  const out = { gender: new Set<string>(), level: new Set<string>(), rating: new Set<string>() };
  for (const d of format.disciplines) for (const id of playerIds) {
    const f = facts(id, d.sport) ?? {};
    if (d.who?.gender && !f.gender) out.gender.add(id);
    if (d.who?.skill?.by === "level" && !(f.level && LEVELS.includes(f.level))) out.level.add(id);
    if (d.who?.skill?.by === "rating" && typeof f.rating !== "number") out.rating.add(id);
  }
  return { gender: [...out.gender], level: [...out.level], rating: [...out.rating] };
}

export const matchPoints = (f: LeagueFormat) => f.disciplines.reduce((sum, d) => sum + d.points, 0);
/** Matches a team must win to take the tie: more than half. */
export const winsNeeded = (f: LeagueFormat) => Math.floor(f.disciplines.length / 2) + 1;
export const formatLocked = (league: League) => league.matches.length > 0;

/* ── Match scores ───────────────────────────────────────── */

const isKnockout = (stage: TieStage) => stage === "semi" || stage === "final";
/** Padel: first to 5 games in the league, 6 in knockouts. Pickleball: one game to 11. */
export const targetFor = (sport: LeagueSport, stage: TieStage) => (sport === "Pickleball" ? 11 : isKnockout(stage) ? 6 : 5);
/** Pickleball knockouts in a format with knockoutWinByTwo: no golden point, play on until two points clear. */
const winByTwo = (sport: LeagueSport, stage: TieStage, f?: Pick<LeagueFormat, "knockoutWinByTwo">) => sport === "Pickleball" && isKnockout(stage) && Boolean(f?.knockoutWinByTwo);
export const maxScore = (sport: LeagueSport, stage: TieStage, f?: Pick<LeagueFormat, "knockoutWinByTwo">) =>
  winByTwo(sport, stage, f) ? 99 : targetFor(sport, stage) + (sport === "Padel" ? 1 : 0);
export function scoreRule(sport: LeagueSport, stage: TieStage, f?: Pick<LeagueFormat, "knockoutWinByTwo">) {
  const g = targetFor(sport, stage);
  if (winByTwo(sport, stage, f)) return "Game to 11 · win by 2";
  return sport === "Pickleball" ? "Game to 11 · golden point at 10–10" : `First to ${g} games · tie-break at ${g}–${g}`;
}
/** Every valid final score, as [winner, loser]. */
export function finalScores(sport: LeagueSport, stage: TieStage): [number, number][] {
  const g = targetFor(sport, stage);
  if (sport === "Pickleball") return Array.from({ length: g }, (_, l): [number, number] => [g, l]);
  return [...Array.from({ length: g - 1 }, (_, l): [number, number] => [g, l]), [g + 1, g - 1], [g + 1, g]];
}
export function isValidFinal(sport: LeagueSport, stage: TieStage, a: number, b: number, f?: Pick<LeagueFormat, "knockoutWinByTwo">) {
  if (winByTwo(sport, stage, f)) {
    const w = Math.max(a, b), l = Math.min(a, b);
    return Number.isInteger(w) && Number.isInteger(l) && l >= 0 && w <= 99 && (w === 11 ? l <= 9 : w > 11 && w - l === 2);
  }
  return finalScores(sport, stage).some(([w, l]) => (a === w && b === l) || (b === w && a === l));
}

/* ── Ties ───────────────────────────────────────────────── */

export const tieMatches = (league: League, tieId: string) => league.matches.filter((m) => m.tieId === tieId);

/** Points and matches won in one tie, including the bonus for the team that wins it. */
export function tieScore(f: LeagueFormat, matches: LeagueMatch[]) {
  let a = 0, b = 0, winsA = 0, winsB = 0;
  for (const d of f.disciplines) {
    const m = matches.find((x) => x.disciplineId === d.id);
    if (!m) continue;
    if (m.winner === "a") { a += d.points; winsA++; } else { b += d.points; winsB++; }
  }
  const need = winsNeeded(f);
  const allDone = f.disciplines.length > 0 && winsA + winsB === f.disciplines.length;
  // An even number of matches can finish level on wins: points decide it, and level points is a drawn tie.
  const winner: "a" | "b" | null = winsA >= need ? "a" : winsB >= need ? "b" : allDone && a !== b ? (a > b ? "a" : "b") : null;
  const earns = (wins: number) => (f.bonusRule === "sweep" ? allDone && wins === f.disciplines.length : true);
  const bonusA = winner === "a" && earns(winsA) ? f.tieBonus : 0, bonusB = winner === "b" && earns(winsB) ? f.tieBonus : 0;
  a += bonusA; b += bonusB;
  return { a, b, winsA, winsB, winner, allDone, bonusA, bonusB };
}

/** League ties need every match; a knockout tie is over once it has a winner. */
export function tieComplete(f: LeagueFormat, tie: LeagueTie, matches: LeagueMatch[]) {
  const s = tieScore(f, matches);
  return s.allDone || (isKnockout(tie.stage) && s.winner !== null);
}
export type TieStatus = "upcoming" | "live" | "done";
export const tieStatus = (league: League, tie: LeagueTie): TieStatus => {
  const ms = tieMatches(league, tie.id);
  return tieComplete(league.format, tie, ms) ? "done" : ms.length ? "live" : "upcoming";
};

/* ── Tables ─────────────────────────────────────────────── */

/** gamesFor / gamesAgainst: games (or points, in pickleball) won and lost across every match; their difference is PD. */
/** bonus: tie-bonus points earned. level: with the head-to-head tiebreak, still level with two or more others (the organisers decide). */
export type Standing = { teamId: string; played: number; tiesWon: number; points: number; against: number; matchesWon: number; gamesFor: number; gamesAgainst: number; bonus: number; level?: boolean };

/** Ranked by points, then ties won, then matches won, then points difference, then game difference.
 *  With the head-to-head tiebreak: points, then ties won, then the result between two level teams. Teams still level (never met, or three or more) keep seed order and are marked level. */
export function rankTeams(league: League, teamIds: string[], ties: LeagueTie[]): Standing[] {
  const rows = new Map(teamIds.map((id): [string, Standing] => [id, { teamId: id, played: 0, tiesWon: 0, points: 0, against: 0, matchesWon: 0, gamesFor: 0, gamesAgainst: 0, bonus: 0 }]));
  for (const t of ties) {
    const A = t.a ? rows.get(t.a) : undefined, B = t.b ? rows.get(t.b) : undefined;
    if (!A || !B) continue;
    const ms = tieMatches(league, t.id);
    const s = tieScore(league.format, ms);
    A.points += s.a; A.against += s.b; A.matchesWon += s.winsA; A.bonus += s.bonusA;
    B.points += s.b; B.against += s.a; B.matchesWon += s.winsB; B.bonus += s.bonusB;
    for (const m of ms) { A.gamesFor += m.a; A.gamesAgainst += m.b; B.gamesFor += m.b; B.gamesAgainst += m.a; }
    if (tieComplete(league.format, t, ms)) {
      A.played++; B.played++;
      if (s.winner === "a") A.tiesWon++; else if (s.winner === "b") B.tiesWon++;
    }
  }
  const order = (id: string) => teamIds.indexOf(id);
  if (league.format.tiebreak === "headToHead") {
    const sorted = [...rows.values()].sort((x, y) => y.points - x.points || y.tiesWon - x.tiesWon || order(x.teamId) - order(y.teamId));
    for (let i = 0; i < sorted.length;) {
      let j = i + 1;
      while (j < sorted.length && sorted[j].points === sorted[i].points && sorted[j].tiesWon === sorted[i].tiesWon) j++;
      if (j - i === 2) {
        const x = sorted[i].teamId, y = sorted[i + 1].teamId, w = headToHead(league, ties, x, y);
        if (w === y) [sorted[i], sorted[i + 1]] = [sorted[i + 1], sorted[i]];
        // Never met (or split their meetings): a one-match tie-breaker decides, so both are marked level for the organisers.
        else if (w === null && sorted[i].played > 0) for (let k = i; k < j; k++) sorted[k] = { ...sorted[k], level: true };
      } else if (j - i > 2 && sorted[i].played > 0) for (let k = i; k < j; k++) sorted[k] = { ...sorted[k], level: true };
      i = j;
    }
    return sorted;
  }
  return [...rows.values()].sort((x, y) =>
    y.points - x.points || y.tiesWon - x.tiesWon || y.matchesWon - x.matchesWon ||
    (y.points - y.against) - (x.points - x.against) || (y.gamesFor - y.gamesAgainst) - (x.gamesFor - x.gamesAgainst) ||
    order(x.teamId) - order(y.teamId));
}
/** The team that won more of the finished ties between x and y; null when neither did (or they haven't met). */
function headToHead(league: League, ties: LeagueTie[], x: string, y: string): string | null {
  let wx = 0, wy = 0;
  for (const t of ties) {
    if (!((t.a === x && t.b === y) || (t.a === y && t.b === x))) continue;
    const ms = tieMatches(league, t.id);
    if (!tieComplete(league.format, t, ms)) continue;
    const w = tieScore(league.format, ms).winner;
    const team = w === "a" ? t.a : w === "b" ? t.b : null;
    if (team === x) wx++; else if (team === y) wy++;
  }
  return wx > wy ? x : wy > wx ? y : null;
}

const groupTeams = (league: League, group: number) => league.teams.filter((t) => t.group === group).map((t) => t.id);
export const groupTable = (league: League, group: number) =>
  rankTeams(league, groupTeams(league, group), league.ties.filter((t) => t.stage === "group"));
/** Every team in one table, across group and crossover ties. */
export const combinedTable = (league: League) =>
  rankTeams(league, league.teams.map((t) => t.id), league.ties.filter((t) => t.stage === "group" || t.stage === "cross"));

/* ── Fixtures ───────────────────────────────────────────── */

/** What still stops fixtures from being created, in the organiser's words. Empty when ready. */
export function fixtureProblems(league: League): string[] {
  const f = league.format, out: string[] = [];
  if (!f.disciplines.length) out.push("Add at least one match to a tie in Format.");
  if (league.teams.length !== f.teamCount) out.push(`Create all ${f.teamCount} ${f.participantType === "individuals" ? "entries" : "teams"} (${league.teams.length} so far).`);
  const sizes = Array.from({ length: f.groups }, (_, g) => groupTeams(league, g).length);
  if (league.teams.length === f.teamCount) {
    if (sizes.some((n) => n < 2)) out.push("Every group needs at least two teams.");
    else if (f.crossover && sizes[0] !== sizes[1]) out.push("The crossover round needs both groups to be the same size.");
  }
  return out;
}

const ord = (n: number) => `${n}${n === 1 ? "st" : n === 2 ? "nd" : n === 3 ? "rd" : "th"}`;
export function seedLabel(seed: Seed, league: League): string {
  if (seed.kind === "group") return `Group ${seed.group + 1} ${ord(seed.pos + 1)}`;
  if (seed.kind === "table") return `Table ${ord(seed.pos + 1)}`;
  const tie = league.ties.find((t) => t.id === seed.tieId);
  const n = tie ? league.ties.filter((t) => t.stage === tie.stage).indexOf(tie) + 1 : 1;
  return `Winner of semi-final ${n}`;
}

/** All fixtures for the format: group rounds, then the crossover and knockout ties with their teams still to be decided. */
export function createFixtures(league: League): LeagueTie[] {
  const f = league.format, ties: LeagueTie[] = [];
  let lastRound = 0;
  for (let g = 0; g < f.groups; g++) {
    const ids = groupTeams(league, g);
    const once = robin(ids.length, ids) as [string, string][][];
    // Second meetings repeat the rounds with the sides swapped.
    const rounds = f.meetings === 2 ? [...once, ...once.map((round) => round.map(([a, b]): [string, string] => [b, a]))] : once;
    rounds.forEach((round, r) => {
      round.forEach(([a, b], i) => ties.push({ id: `g${g + 1}-r${r + 1}-${i + 1}`, stage: "group", round: r + 1, a, b }));
      lastRound = Math.max(lastRound, r + 1);
    });
  }
  ties.sort((x, y) => x.round - y.round);

  if (f.crossover && canCrossover(f)) {
    const half = f.teamCount / 4;
    // The top half of each group meets every team in the bottom half of the other group.
    for (let k = 0; k < half; k++) {
      lastRound++;
      for (const [top, bottom] of [[0, 1], [1, 0]]) {
        for (let i = 0; i < half; i++) {
          ties.push({
            id: `x${k + 1}-${top + 1}-${i + 1}`, stage: "cross", round: lastRound, a: null, b: null,
            seedA: { kind: "group", group: top, pos: i }, seedB: { kind: "group", group: bottom, pos: half + ((i + k) % half) },
          });
        }
      }
    }
  }

  // Two groups with no crossover seed across the groups; otherwise the combined table decides.
  const across = f.groups === 2 && !(f.crossover && canCrossover(f));
  const seed = (group: number, pos: number, table: number): Seed => (across ? { kind: "group", group, pos } : { kind: "table", pos: table });
  if (f.knockout === "semis" && canSemis(f)) {
    lastRound++;
    ties.push({ id: "sf1", stage: "semi", round: lastRound, a: null, b: null, seedA: seed(0, 0, 0), seedB: seed(1, 1, 3) });
    ties.push({ id: "sf2", stage: "semi", round: lastRound, a: null, b: null, seedA: seed(1, 0, 1), seedB: seed(0, 1, 2) });
    ties.push({ id: "final", stage: "final", round: lastRound + 1, a: null, b: null, seedA: { kind: "winner", tieId: "sf1" }, seedB: { kind: "winner", tieId: "sf2" } });
  } else if (f.knockout !== "none") {
    ties.push({ id: "final", stage: "final", round: lastRound + 1, a: null, b: null, seedA: seed(0, 0, 0), seedB: seed(1, 0, 1) });
  }
  return ties;
}

export type ManualKind = "table" | "semi" | "final" | "friendly";
const sameSide = (a: TieSide, b: TieSide) => JSON.stringify(a) === JSON.stringify(b);
/** A side the league can actually fill: a team in it, or a place that exists in its groups or table. A winner-of side is only drawn by the format. */
function validSide(league: League, side: TieSide): boolean {
  if (typeof side === "string") return league.teams.some((t) => t.id === side);
  if (side.kind === "group") return side.group >= 0 && side.group < league.format.groups && side.pos >= 0 && side.pos < groupTeams(league, side.group).length;
  if (side.kind === "table") return side.pos >= 0 && side.pos < league.teams.length;
  return false;
}
/** Finishing places a host can point a tie at: each place in each group, or in the one table. */
export function sidePlaces(league: League): Seed[] {
  if (league.format.groups === 1) return league.teams.map((_, pos): Seed => ({ kind: "table", pos }));
  return Array.from({ length: league.format.groups }, (_, group) => groupTeams(league, group).map((_, pos): Seed => ({ kind: "group", group, pos }))).flat();
}
const sideFields = (a: TieSide, b: TieSide) => ({
  a: typeof a === "string" ? a : null, b: typeof b === "string" ? b : null,
  ...(typeof a === "string" ? {} : { seedA: a }), ...(typeof b === "string" ? {} : { seedB: b }),
});

/**
 * A tie the host adds by hand. Each side is a team or a finishing place ("1st in Group 1" v "4th in Group 2").
 * "table" counts in the table; "semi" and "final" are knockouts ("final" is refused when there already is one); "friendly" counts for nothing.
 * round: an existing round to put it in; otherwise it gets its own round after everything already there.
 */
export function addManualTie(league: League, a: TieSide, b: TieSide, kind: ManualKind, name = "", round?: number): League {
  if (sameSide(a, b) || !validSide(league, a) || !validSide(league, b)) return league;
  if (kind === "final" && league.ties.some((t) => t.stage === "final")) return league;
  const last = Math.max(0, ...league.ties.map((t) => t.round));
  const at = round !== undefined && league.ties.some((t) => t.round === round) ? round : last + 1;
  // Only two named teams from one group count in that group's table; anything across groups or by place counts in the overall table.
  const sameGroup = typeof a === "string" && typeof b === "string" && league.teams.find((t) => t.id === a)?.group === league.teams.find((t) => t.id === b)?.group;
  const stage: TieStage = kind === "table" ? (sameGroup ? "group" : "cross") : kind;
  const tie: LeagueTie = { id: `manual-${last + 1}-${league.ties.length + 1}-${league.ties.filter((t) => t.manual).length + 1}`, stage, round: at, ...sideFields(a, b), manual: true, ...(name.trim() ? { name: name.trim() } : {}) };
  return resolveTies({ ...league, ties: [...league.ties, tie] });
}
/** Removes a hand-added tie that has no score yet. */
export function removeManualTie(league: League, tieId: string): League {
  const tie = league.ties.find((t) => t.id === tieId);
  if (!tie?.manual || tieMatches(league, tieId).length) return league;
  return tidyLocks(resolveTies({ ...league, ties: league.ties.filter((t) => t.id !== tieId) }));
}

/** Fills the teams of later ties as soon as earlier results decide them. A tie that already has a score keeps its teams.
 *  With fixedPairings, a tie drawn from group or table places also keeps its teams once both are known; winner-of sides always follow. */
export const resolveTies = (league: League): League => fillTies(league, Boolean(league.format.fixedPairings));
function fillTies(league: League, keep: boolean): League {
  const done = (stages: TieStage[], group?: number) => {
    const ties = league.ties.filter((t) => stages.includes(t.stage) && (group === undefined || groupTeams(league, group).includes(t.a ?? "")));
    return ties.length > 0 && ties.every((t) => tieComplete(league.format, t, tieMatches(league, t.id)));
  };
  const hasCross = league.ties.some((t) => t.stage === "cross");
  const current: League = { ...league, ties: [...league.ties] };
  const teamFor = (seed: Seed | undefined): string | null => {
    if (!seed) return null;
    if (seed.kind === "group") return done(["group"], seed.group) ? groupTable(league, seed.group)[seed.pos]?.teamId ?? null : null;
    if (seed.kind === "table") return done(["group"]) && (!hasCross || done(["cross"])) ? combinedTable(current)[seed.pos]?.teamId ?? null : null;
    const tie = current.ties.find((t) => t.id === seed.tieId);
    if (!tie) return null;
    const w = tieComplete(league.format, tie, tieMatches(league, tie.id)) ? tieScore(league.format, tieMatches(league, tie.id)).winner : null;
    return w === "a" ? tie.a : w === "b" ? tie.b : null;
  };
  // In fixture order, so a crossover tie is filled before the table that depends on it.
  current.ties.forEach((t, i) => {
    if ((!t.seedA && !t.seedB) || tieMatches(league, t.id).length) return;
    const held = (seed?: Seed) => keep && t.a && t.b && seed && seed.kind !== "winner";
    current.ties[i] = { ...t, a: t.seedA && !held(t.seedA) ? teamFor(t.seedA) : t.a, b: t.seedB && !held(t.seedB) ? teamFor(t.seedB) : t.b };
  });
  return current;
}

export type PairingChange = { tieId: string; a: string | null; b: string | null; scored: boolean };
/** With fixedPairings: drawn ties whose places now point at different teams (an earlier score was corrected). */
export function pairingChanges(league: League): PairingChange[] {
  if (!league.format.fixedPairings) return [];
  const fresh = fillTies({ ...league, ties: league.ties.map((t) => (tieMatches(league, t.id).length ? t : { ...t, ...(t.seedA ? { a: null } : {}), ...(t.seedB ? { b: null } : {}) })) }, false);
  return league.ties.flatMap((t) => {
    if (!t.a || !t.b || (!t.seedA && !t.seedB) || [t.seedA, t.seedB].some((s) => s?.kind === "winner")) return [];
    const scored = tieMatches(league, t.id).length > 0;
    const f = fresh.ties.find((x) => x.id === t.id)!;
    // A scored tie isn't refilled, so compare it with its places directly.
    const now = scored ? fillTies({ ...league, ties: league.ties.map((x) => (x.id === t.id ? { ...x, a: null, b: null } : x)), matches: league.matches.filter((m) => m.tieId !== t.id) }, false).ties.find((x) => x.id === t.id)! : f;
    return now.a !== t.a || now.b !== t.b ? [{ tieId: t.id, a: now.a, b: now.b, scored }] : [];
  });
}
/** Re-pairs one flagged tie with the teams its places now point at. Only a tie with no score yet. */
export function applyPairing(league: League, tieId: string): League {
  const change = pairingChanges(league).find((c) => c.tieId === tieId && !c.scored);
  if (!change) return league;
  return resolveTies({ ...league, ties: league.ties.map((t) => (t.id === tieId ? { ...t, a: change.a, b: change.b } : t)), lineups: Object.fromEntries(Object.entries(league.lineups ?? {}).filter(([k]) => !k.startsWith(`${tieId}:`))) });
}

/** Saves one match result, replacing an earlier one, and moves teams into any ties it decides. */
/** Pass `now` when a host saves a score: the first one starts the tournament timer and the last one stops it. */
export function saveMatch(league: League, match: LeagueMatch, now?: number): League {
  const matches = [...league.matches.filter((m) => !(m.tieId === match.tieId && m.disciplineId === match.disciplineId)), match];
  const next = resolveTies({ ...league, matches });
  if (now === undefined) return next;
  let timer = next.timer ?? {};
  if (!timer.startedAt) timer = { ...timer, startedAt: now, endedAt: undefined };
  if (!timer.endedAt && leagueStage(next, 1) === "complete") timer = { ...timer, endedAt: now };
  return { ...next, timer };
}
export function clearMatch(league: League, tieId: string, disciplineId: string): League {
  return resolveTies({ ...league, matches: league.matches.filter((m) => !(m.tieId === tieId && m.disciplineId === disciplineId)) });
}

/* ── Changing a running event ───────────────────────────── */

/** Puts two other teams into a tie. The tie's saved results go, because they belonged to the old pairing, and it stops following earlier results. */
export const changeTieTeams = (league: League, tieId: string, a: string, b: string): League => changeTieSides(league, tieId, a, b);
/**
 * Points a tie at other teams or finishing places. Its saved results, line-ups and lock go, because they belonged to the old pairing.
 * A drawn group tie only takes two teams from its own group, so it keeps counting in that group's table.
 */
export function changeTieSides(league: League, tieId: string, a: TieSide, b: TieSide): League {
  const tie = league.ties.find((t) => t.id === tieId);
  if (!tie || sameSide(a, b) || !validSide(league, a) || !validSide(league, b)) return league;
  if (tie.stage === "group") {
    if (typeof a !== "string" || typeof b !== "string") return league;
    if (!tie.manual && league.teams.find((t) => t.id === a)!.group !== league.teams.find((t) => t.id === b)!.group) return league;
  }
  const same = (side: TieSide, team: string | null, seed?: Seed) => (typeof side === "string" ? !seed && side === team : !!seed && sameSide(side, seed));
  if ((same(a, tie.a, tie.seedA) && same(b, tie.b, tie.seedB)) || (same(a, tie.b, tie.seedB) && same(b, tie.a, tie.seedA))) return league;
  const { seedA: _a, seedB: _b, ...fixed } = tie;
  const { [tieId]: _lock, ...tieLocks } = league.tieLocks ?? {};
  const lineups = Object.fromEntries(Object.entries(league.lineups ?? {}).filter(([key]) => !key.startsWith(`${tieId}:`)));
  return resolveTies({ ...league, tieLocks, lineups, ties: league.ties.map((t) => (t.id === tieId ? { ...fixed, ...sideFields(a, b) } : t)), matches: league.matches.filter((m) => m.tieId !== tieId) });
}
/** Removes every saved result in one tie. */
export const clearTie = (league: League, tieId: string): League =>
  resolveTies({ ...league, matches: league.matches.filter((m) => m.tieId !== tieId) });

/* ── Line-ups and round lock-ins ────────────────────────── */
// Modelled on The Court Collective: the host sets one lock-in time per round, line-ups freeze at it,
// unfinished ones are filled in, and a round with no time never locks by itself.

export const lineupKey = (tieId: string, side: "a" | "b") => `${tieId}:${side}`;
const seatsOf = (d: Discipline) => (d.kind === "singles" ? 1 : 2);
const teamOfSide = (league: League, tie: LeagueTie, side: "a" | "b") => league.teams.find((t) => t.id === tie[side]);
/** A team's line-up for a tie, holding only players still in that team. */
export function lineupOf(league: League, tie: LeagueTie, side: "a" | "b"): LineupRec {
  const rec = league.lineups?.[lineupKey(tie.id, side)];
  const squad = teamOfSide(league, tie, side)?.playerIds ?? [];
  const spots = Object.fromEntries(league.format.disciplines.map((d) => [d.id, [...new Set(rec?.spots[d.id] ?? [])].filter((id) => squad.includes(id)).slice(0, seatsOf(d))]));
  return { ...rec, spots };
}
/** How many matches have all their players picked. */
export const lineupFilled = (league: League, tie: LeagueTie, side: "a" | "b") => {
  const { spots } = lineupOf(league, tie, side);
  return league.format.disciplines.filter((d) => spots[d.id].length === seatsOf(d)).length;
};
export const lineupComplete = (league: League, tie: LeagueTie, side: "a" | "b") =>
  league.format.disciplines.length > 0 && lineupFilled(league, tie, side) === league.format.disciplines.length;
/** The matches in a team's line-up that break their "who can play" rule, one reason each. */
export const lineupProblems = (league: League, tie: LeagueTie, side: "a" | "b", facts?: FactsOf) => spotsProblems(league.format, lineupOf(league, tie, side).spots, facts);

/** The round's lock-in time in milliseconds, or null when the host hasn't set one. */
export const lockAt = (league: League, tie: Pick<LeagueTie, "round">): number | null => {
  const iso = league.roundLocks?.[tie.round];
  const at = iso ? Date.parse(iso) : NaN;
  return Number.isNaN(at) ? null : at;
};
/** Locked when the host pressed Lock now, or the round's time has passed and the host hasn't reopened the tie. */
export function isLocked(league: League, tie: LeagueTie, now: number): boolean {
  const lock = league.tieLocks?.[tie.id];
  if (lock?.lockedAt) return true;
  if (lock?.unlocked) return false;
  const at = lockAt(league, tie);
  return at !== null && now >= at;
}
/** Players and other teams see a tie's line-ups only once it is locked and both teams are known. */
export const canViewLineups = (league: League, tie: LeagueTie, now: number) => Boolean(tie.a && tie.b) && isLocked(league, tie, now);

/**
 * Fills a line-up nobody finished: keep what was picked and fill the gaps; with nothing picked, copy the team's last complete line-up;
 * otherwise pick for them, sharing the matches round the squad. Only players who fit a match's rule are picked, so a place nobody fits stays empty.
 */
export function autoFillLineup(league: League, tie: LeagueTie, side: "a" | "b", facts?: FactsOf): Record<string, string[]> {
  const team = teamOfSide(league, tie, side);
  const current = lineupOf(league, tie, side).spots;
  if (!team) return current;
  const picked = Object.values(current).some((ids) => ids.length);
  if (!picked) {
    const earlier = league.ties.filter((t) => t.id !== tie.id && t.round < tie.round && (t.a === team.id || t.b === team.id)).sort((x, y) => y.round - x.round);
    for (const t of earlier) {
      const s = t.a === team.id ? "a" : "b";
      if (lineupComplete(league, t, s) && !lineupProblems(league, t, s, facts).length) return lineupOf(league, t, s).spots;
    }
  }
  const spots = Object.fromEntries(Object.entries(current).map(([id, ids]) => [id, [...ids]]));
  const used = new Map(team.playerIds.map((id): [string, number] => [id, 0]));
  Object.values(spots).flat().forEach((id) => used.set(id, (used.get(id) ?? 0) + 1));
  for (const d of league.format.disciplines) {
    const fits = (others: string[]) => team.playerIds.filter((id) => !others.includes(id) && !(facts && seatProblem(d, others, id, facts)) && !playsElsewhere(league.format, spots, d.id, id)).sort((x, y) => used.get(x)! - used.get(y)!);
    const add = (id: string) => { spots[d.id].push(id); used.set(id, used.get(id)! + 1); };
    if (seatsOf(d) - spots[d.id].length === 2) {
      // Two places to fill: take the first player who leaves room for a partner, so a rule on the pair never strands one of them.
      const firsts = fits([]);
      const first = firsts.find((id) => fits([id]).length) ?? firsts[0];
      if (first) add(first);
    }
    while (spots[d.id].length < seatsOf(d)) {
      const next = fits(spots[d.id])[0];
      if (!next) break;
      add(next);
    }
  }
  return spots;
}

/** Locks one tie now: any unfinished line-up is filled in first. A tie whose teams aren't known yet can't lock. */
export function lockTie(league: League, tieId: string, now: number, facts?: FactsOf): League {
  const tie = league.ties.find((t) => t.id === tieId);
  if (!tie || !tie.a || !tie.b || league.tieLocks?.[tieId]?.lockedAt) return league;
  const lineups = { ...league.lineups };
  for (const side of ["a", "b"] as const) {
    if (lineupComplete(league, tie, side)) continue;
    lineups[lineupKey(tieId, side)] = { ...league.lineups?.[lineupKey(tieId, side)], spots: autoFillLineup(league, tie, side, facts), autoFilled: true };
  }
  return { ...league, lineups, tieLocks: { ...league.tieLocks, [tieId]: { lockedAt: new Date(now).toISOString() } } };
}
/** Reopens a tie's line-ups. It stays open past the round's time until the host locks it or sets a new time. */
export function unlockTie(league: League, tieId: string): League {
  if (!league.ties.some((t) => t.id === tieId)) return league;
  return { ...league, tieLocks: { ...league.tieLocks, [tieId]: { unlocked: true } } };
}
/** Sets or removes (null) a round's lock-in time. Ties already locked stay locked; ties the host reopened follow the new time. */
export function setRoundLock(league: League, round: number, iso: string | null): League {
  const roundLocks = { ...league.roundLocks };
  if (iso) roundLocks[round] = new Date(iso).toISOString(); else delete roundLocks[round];
  const inRound = new Set(league.ties.filter((t) => t.round === round).map((t) => t.id));
  const tieLocks = Object.fromEntries(Object.entries(league.tieLocks ?? {}).filter(([id, lock]) => !(inRound.has(id) && lock.unlocked && iso)));
  return { ...league, roundLocks, tieLocks };
}
/** Locks a whole round now through the existing timed lock, including future ties once their teams resolve. */
export function lockRound(league: League, round: number, now: number, facts?: FactsOf): League {
  if (!league.ties.some((tie) => tie.round === round)) return league;
  return tickLocks(setRoundLock(league, round, new Date(now).toISOString()), now, facts);
}
/** Reopens every tie in a round without removing its scheduled time, line-ups or results. */
export function unlockRound(league: League, round: number): League {
  return league.ties.filter((tie) => tie.round === round).reduce((next, tie) => unlockTie(next, tie.id), league);
}
/** Locks every tie whose round time has passed. Returns the same league when nothing changes, so it is safe to run on a timer. */
export function tickLocks(league: League, now: number, facts?: FactsOf): League {
  let next = league;
  for (const tie of league.ties) {
    const lock = next.tieLocks?.[tie.id];
    const at = lockAt(next, tie);
    if (tie.a && tie.b && !lock?.lockedAt && !lock?.unlocked && at !== null && now >= at) next = lockTie(next, tie.id, now, facts);
  }
  return next;
}
/** The teams whose line-ups would be filled in for them if this round locked at the given time. Empty when the time is still ahead. */
export function teamsToAutoFill(league: League, round: number, at: number, now: number): string[] {
  if (at > now) return [];
  const out = new Set<string>();
  for (const tie of league.ties) {
    if (tie.round !== round || !tie.a || !tie.b || league.tieLocks?.[tie.id]?.lockedAt) continue;
    for (const side of ["a", "b"] as const) if (!lineupComplete(league, tie, side)) out.add(tie[side]!);
  }
  return [...out];
}
/** The host's save: always kept. After the lock it is marked as changed after the lock; when it breaks a match's rule it is marked as a host exception. */
export function setLineup(league: League, tieId: string, side: "a" | "b", spots: Record<string, string[]>, now: number, facts?: FactsOf): League {
  const tie = league.ties.find((t) => t.id === tieId);
  if (!tie || !tie[side]) return league;
  const key = lineupKey(tieId, side);
  const prev = league.lineups?.[key];
  const draft: League = { ...league, lineups: { ...league.lineups, [key]: { spots } } };
  const rec: LineupRec = { spots: lineupOf(draft, tie, side).spots, ...(prev?.changedAfterLock || isLocked(league, tie, now) ? { changedAfterLock: true } : {}), ...(lineupProblems(draft, tie, side, facts).length ? { hostException: true } : {}) };
  return { ...league, lineups: { ...league.lineups, [key]: rec } };
}
/** Drops lock-in times, locks and line-ups that belong to rounds or ties no longer in the fixtures. */
export function tidyLocks(league: League): League {
  if (!league.roundLocks && !league.tieLocks && !league.lineups) return league;
  const ids = new Set(league.ties.map((t) => t.id)), rounds = new Set(league.ties.map((t) => String(t.round)));
  const keep = <T,>(map: Record<string, T> | undefined, ok: (key: string) => boolean) => Object.fromEntries(Object.entries(map ?? {}).filter(([key]) => ok(key)));
  const next = {
    roundLocks: keep(league.roundLocks, (k) => rounds.has(k)) as Record<number, string>,
    tieLocks: keep(league.tieLocks, (k) => ids.has(k)),
    lineups: keep(league.lineups, (k) => ids.has(k.slice(0, k.lastIndexOf(":")))),
  };
  const size = (m?: object) => Object.keys(m ?? {}).length;
  return size(next.roundLocks) === size(league.roundLocks) && size(next.tieLocks) === size(league.tieLocks) && size(next.lineups) === size(league.lineups) ? league : { ...league, ...next };
}

/* ── Team contacts and their line-ups ───────────────────── */
// Modelled on The Court Collective's team sign-in: the host registers one mobile number per team,
// and that contact picks and confirms the team's line-up until the round locks. After that only the host can change it.

/** Saves the contacts the host typed. Teams left out keep theirs; a blank name and number removes one. Nothing is saved when any row is wrong. */
export function setTeamContacts(league: League, input: Record<string, { name: string; phone: string }>): { league: League; error?: string } {
  let error: string | undefined;
  const rows = league.teams.map((team) => {
    const row = input[team.id];
    if (!row) return { team, contact: team.contact };
    const name = row.name.trim(), raw = row.phone.trim();
    if (!name && !raw) return { team, contact: undefined };
    const phone = normalisePhone(raw);
    if (!phone) error ??= `Enter a valid 10-digit mobile number for ${team.name}.`;
    else if (!name) error ??= `Add the contact's name for ${team.name}.`;
    return { team, contact: { name, phone } };
  });
  const owner = new Map<string, string>();
  for (const { team, contact } of rows) {
    if (!contact?.phone) continue;
    const other = owner.get(contact.phone);
    if (other) error ??= `${other} and ${team.name} can't share a mobile number.`;
    owner.set(contact.phone, team.name);
  }
  if (error) return { league, error };
  return { league: { ...league, teams: rows.map(({ team, contact }) => { const { contact: _old, ...rest } = team; return contact ? { ...rest, contact } : rest; }) } };
}
/** The team a mobile number signs in to, however the number was typed. */
export const teamForPhone = (league: League, phone: string): LeagueTeam | undefined => {
  const digits = normalisePhone(phone);
  return digits ? league.teams.find((team) => team.contact?.phone === digits) : undefined;
};
/** Which side of a tie a team is on, or null when it isn't in it. */
export const sideOfTeam = (tie: LeagueTie, teamId: string): "a" | "b" | null => (tie.a === teamId ? "a" : tie.b === teamId ? "b" : null);
/**
 * A team contact's own save. Refused (same league back) when the tie isn't theirs, its teams aren't known yet or it is locked.
 * confirm needs every match filled with players who fit its rule; a change without confirming is kept as a draft.
 */
export function saveTeamLineup(league: League, tieId: string, teamId: string, spots: Record<string, string[]>, now: number, confirm = false, facts?: FactsOf): League {
  const tie = league.ties.find((t) => t.id === tieId);
  const side = tie ? sideOfTeam(tie, teamId) : null;
  if (!tie || !side || !tie.a || !tie.b || isLocked(league, tie, now)) return league;
  const key = lineupKey(tieId, side);
  const prev = league.lineups?.[key];
  const draft: League = { ...league, lineups: { ...league.lineups, [key]: { spots } } };
  const clean = lineupOf(draft, tie, side).spots;
  if (confirm && (!lineupComplete(draft, tie, side) || lineupProblems(draft, tie, side, facts).length)) return league;
  const rec: LineupRec = confirm ? { spots: clean, confirmedAt: new Date(now).toISOString() } : { spots: clean, ...(prev?.confirmedAt || prev?.reopened ? { reopened: true } : {}) };
  return { ...league, lineups: { ...league.lineups, [key]: rec } };
}
/** Where one team's line-up stands, as the team sees it. closed: the opponent isn't known yet. */
export type TeamLineupState = "closed" | "empty" | "progress" | "complete" | "confirmed" | "locked" | "auto" | "changed";
export function teamLineupState(league: League, tie: LeagueTie, side: "a" | "b", now: number): TeamLineupState {
  if (!tie.a || !tie.b) return "closed";
  const rec = lineupOf(league, tie, side);
  if (isLocked(league, tie, now)) return rec.changedAfterLock ? "changed" : rec.autoFilled ? "auto" : "locked";
  const filled = lineupFilled(league, tie, side);
  if (!filled) return "empty";
  if (!lineupComplete(league, tie, side)) return "progress";
  return rec.confirmedAt ? "confirmed" : "complete";
}

/* ── Event stage ────────────────────────────────────────── */

export type LeagueStage = "pre-registration" | "registration" | "scoring" | "complete";
/** Where the event is, read from its data so nobody sets it by hand: no sign-ups, sign-ups, a first result, every tie finished. */
export function leagueStage(league: League, playerCount: number): LeagueStage {
  if (league.ties.length && league.ties.every((t) => tieComplete(league.format, t, tieMatches(league, t.id)))) return "complete";
  if (league.matches.length) return "scoring";
  return playerCount > 0 ? "registration" : "pre-registration";
}

/* ── Tournament timer ───────────────────────────────────── */

export const TIMER_DEFAULTS = { courts: 2, matchMinutes: 20 };
export const COURT_LIMITS = { min: 1, max: 12 };
export const MATCH_MINUTES = [10, 15, 20, 30, 45] as const;
export type TimerState = "idle" | "running" | "stopped";
export const timerState = (timer?: LeagueTimer): TimerState => (!timer?.startedAt ? "idle" : timer.endedAt ? "stopped" : "running");
export const timerElapsed = (timer: LeagueTimer | undefined, now: number) =>
  (timer?.startedAt ? Math.max(0, (timer.endedAt ?? now) - timer.startedAt) : 0);
/** Starts the clock, or carries on from where it was stopped without counting the break. */
export function startTimer(league: League, now: number): League {
  const t = league.timer ?? {};
  if (!t.startedAt) return { ...league, timer: { ...t, startedAt: now, endedAt: undefined } };
  if (!t.endedAt) return league;
  return { ...league, timer: { ...t, startedAt: t.startedAt + (now - t.endedAt), endedAt: undefined } };
}
export const stopTimer = (league: League, now: number): League =>
  (timerState(league.timer) === "running" ? { ...league, timer: { ...league.timer, endedAt: now } } : league);
/** Back to zero; the courts and match length the host chose stay. */
export const resetTimer = (league: League): League => ({ ...league, timer: { ...league.timer, startedAt: undefined, endedAt: undefined } });

export type TimerBenchmark = { name: string; minutes: number; done: boolean };
/** How long the event should take: every match in the drawn ties, played across the courts, one round after another. */
export function timerPlan(league: League) {
  const courts = league.timer?.courts ?? TIMER_DEFAULTS.courts;
  const matchMinutes = league.timer?.matchMinutes ?? TIMER_DEFAULTS.matchMinutes;
  const perTie = league.format.disciplines.length;
  const rounds = new Map<string, LeagueTie[]>();
  for (const tie of [...league.ties].sort((x, y) => x.round - y.round)) {
    const name = roundName(league, tie);
    rounds.set(name, [...(rounds.get(name) ?? []), tie]);
  }
  let matches = 0;
  const benchmarks: TimerBenchmark[] = [...rounds].map(([name, ties]) => {
    matches += ties.length * perTie;
    return { name, minutes: Math.ceil(matches / courts) * matchMinutes, done: ties.every((t) => tieComplete(league.format, t, tieMatches(league, t.id))) };
  });
  return { courts, matchMinutes, matches, totalMinutes: benchmarks.length ? benchmarks[benchmarks.length - 1].minutes : 0, benchmarks };
}

export function roundName(league: League, tie: Pick<LeagueTie, "stage" | "round" | "manual" | "name">): string {
  if (tie.name) return tie.name;
  if (tie.stage === "final") return "Final";
  if (tie.stage === "semi") return "Semi-finals";
  if (tie.stage === "friendly") return "Friendly";
  if (tie.manual) return "Extra tie";
  if (tie.stage === "cross") {
    const rounds = [...new Set(league.ties.filter((t) => t.stage === "cross").map((t) => t.round))];
    return rounds.length > 1 ? `Crossover ${rounds.indexOf(tie.round) + 1}` : "Crossover";
  }
  return `Round ${tie.round}`;
}

/** The winner: the final's winner, or the table leader when the format has no knockouts. */
export function champion(league: League): string | null {
  if (!league.ties.length) return null;
  const final = league.ties.find((t) => t.stage === "final");
  if (final) {
    const ms = tieMatches(league, final.id);
    const w = tieComplete(league.format, final, ms) ? tieScore(league.format, ms).winner : null;
    return w === "a" ? final.a : w === "b" ? final.b : null;
  }
  const all = league.ties.every((t) => tieComplete(league.format, t, tieMatches(league, t.id)));
  return all ? combinedTable(league)[0]?.teamId ?? null : null;
}

/* ── Sample data, for the "fill" action and the Testing menu ─────────── */

export const TEAM_COLOURS = [
  "178 62% 50%", "74 92% 55%", "12 86% 62%", "265 80% 70%", "42 96% 58%", "205 78% 56%", "330 78% 64%", "150 60% 48%",
  "24 90% 58%", "290 60% 64%", "190 80% 60%", "0 74% 62%", "96 56% 52%", "228 78% 68%", "52 90% 56%", "312 54% 58%",
];
const TEAM_NAMES = [
  "Baseline Bandits", "Net Ninjas", "Glass Wall Gang", "Dink Dynasty", "Smash Syndicate", "Lob Legends", "Volley Vipers", "Court Kings",
  "Spin Doctors", "Drop Shot Crew", "Rally Republic", "Ace Alliance", "Kitchen Crashers", "Bandeja Boys", "Chiquita Club", "Golden Pointers",
];
export const nextTeamName = (teams: LeagueTeam[]) => TEAM_NAMES.find((n) => !teams.some((t) => t.name === n)) ?? `Team ${teams.length + 1}`;
export const nextTeamColour = (teams: LeagueTeam[]) => TEAM_COLOURS.find((c) => !teams.some((t) => t.colour === c)) ?? TEAM_COLOURS[teams.length % TEAM_COLOURS.length];
/** The group with the fewest teams, so groups fill evenly. */
export function nextGroup(league: Pick<League, "teams" | "format">): number {
  const sizes = Array.from({ length: league.format.groups }, (_, g) => league.teams.filter((t) => t.group === g).length);
  return sizes.indexOf(Math.min(...sizes));
}

export function seeded(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Tops the league up to its team count and shares the given players out evenly. Existing teams and players stay put. */
/** Moving a team to another group means the fixtures must be drawn again, so it is closed once a score is saved. */
export function moveTeamToGroup(league: League, teamId: string, group: number): League {
  const team = league.teams.find((t) => t.id === teamId);
  if (!team || formatLocked(league) || team.group === group || group < 0 || group >= league.format.groups) return league;
  return { ...league, teams: league.teams.map((t) => (t.id === teamId ? { ...t, group } : t)), ties: [] };
}
/** Deals the teams into even groups in a random order; like any group change it clears the fixtures and is closed once a score is saved. */
export function shuffleGroups(league: League, random: () => number = Math.random): League {
  if (formatLocked(league)) return league;
  const order = league.teams.map((team) => ({ team, key: random() })).sort((a, b) => a.key - b.key).map((x) => x.team);
  return { ...league, teams: league.teams.map((t) => ({ ...t, group: order.indexOf(t) % league.format.groups })), ties: [] };
}

export function fillSampleTeams(league: League, playerIds: string[], perTeam = 10): League {
  const teams = league.teams.map((t) => ({ ...t, playerIds: [...t.playerIds] }));
  while (teams.length < league.format.teamCount) {
    const draft = { ...league, teams };
    teams.push({ id: `team-${teams.length + 1}-${teams.length.toString(36)}s`, name: nextTeamName(teams), colour: nextTeamColour(teams), group: nextGroup(draft), playerIds: [] });
  }
  const taken = new Set(teams.flatMap((t) => t.playerIds));
  const free = playerIds.filter((id) => !taken.has(id));
  const size = Math.max(2, Math.min(perTeam, Math.floor(playerIds.length / teams.length)));
  for (const team of teams) while (team.playerIds.length < size && free.length) team.playerIds.push(free.shift()!);
  return { ...league, teams, ties: league.matches.length ? league.ties : [] };
}

/** Plays whole rounds with made-up scores, for the Testing menu. rounds = Infinity finishes the league. */
export function playRounds(league: League, rounds: number, seed = 7): League {
  const r = seeded(seed);
  let next = resolveTies(league);
  const order = [...new Set(next.ties.map((t) => t.round))].sort((x, y) => x - y).slice(0, rounds);
  for (const round of order) {
    for (const stub of next.ties.filter((t) => t.round === round)) {
      const tie = next.ties.find((t) => t.id === stub.id)!;
      if (!tie.a || !tie.b) continue;
      for (const d of next.format.disciplines) {
        const options = finalScores(d.sport, tie.stage);
        const [w, l] = options[Math.floor(r() * options.length)];
        const winner = r() < 0.5 ? "a" : "b";
        next = saveMatch(next, { tieId: tie.id, disciplineId: d.id, a: winner === "a" ? w : l, b: winner === "a" ? l : w, winner, outcome: "score" });
      }
    }
  }
  return next;
}
