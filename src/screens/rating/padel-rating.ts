// Pure padel rating logic. No app imports so it can move to the backend unchanged.

export type Flag = "adjusted_up" | "adjusted_down" | "playtomic_mismatch" | "external_mismatch" | "verify_advanced";

export const TIERS = [
  { n: 1, name: "Beginner", short: "B", desc: "New to padel. Learning to get the ball over the net and in." },
  { n: 2, name: "Beginner+", short: "B+", desc: "Can keep a slow rally going. The walls are still a mystery." },
  { n: 3, name: "Intermediate", short: "I", desc: "Rallies at medium pace, volleys at the net, returns slow balls off the back glass." },
  { n: 4, name: "Intermediate+", short: "I+", desc: "Reliable bandeja, comfortable off back and side walls, builds points with lobs." },
  { n: 5, name: "Advanced", short: "A", desc: "Solid in defence, turns defence into attack, changes tactics mid-match." },
  { n: 6, name: "Advanced+", short: "A+", desc: "Finishes overhead, wins from defence against strong pairs, very few unforced errors." },
  { n: 7, name: "Pro", short: "Pro", desc: "Plays professional events (FIP / Premier Padel)." },
] as const;

/** The six bands a player can reach by self-rating; Pro is rater-only. */
export const BANDS = TIERS.slice(0, 6);
export const SELF_MAX = 6;

export const tierFor = (level: number) => TIERS[Math.min(7, Math.max(1, Math.floor(level))) - 1];
/** Single source for band names: the whole-number part of a level is its band. */
export const bandFor = tierFor;

// ---------- Bridge to other padel rating systems ----------
// No official conversion exists; every equivalent is an approximate range.

export type ExternalSystem = "playtomic" | "padelmates" | "lta" | "matchi";
export type ExternalLevel = { system: ExternalSystem; value: number };

export const SYSTEMS: { id: ExternalSystem; name: string; min: number; max: number; step: number; example: string }[] = [
  { id: "playtomic", name: "Playtomic", min: 0, max: 7, step: 0.1, example: "2.8" },
  { id: "padelmates", name: "Padel Mates", min: 0, max: 7, step: 0.1, example: "2.8" },
  { id: "lta", name: "LTA", min: 1, max: 7, step: 0.5, example: "3.5" },
  { id: "matchi", name: "MATCHi", min: 1, max: 10, step: 1, example: "5" },
];

type Range = [number, number];
/** One row per PlayPass band. Playtomic and Padel Mates share the 0-7 scale. */
export const BRIDGE: Record<number, { playtomic: Range; lta: Range; matchi: Range }> = {
  1: { playtomic: [0, 1], lta: [1.0, 1.0], matchi: [1, 1] },
  2: { playtomic: [1, 2], lta: [1.5, 2.0], matchi: [2, 3] },
  3: { playtomic: [2, 3], lta: [2.5, 3.0], matchi: [4, 4] },
  4: { playtomic: [3, 4], lta: [3.5, 4.0], matchi: [5, 6] },
  5: { playtomic: [4, 5], lta: [4.5, 5.0], matchi: [7, 7] },
  6: { playtomic: [5, 6], lta: [5.5, 6.0], matchi: [8, 8] },
  7: { playtomic: [6, 7], lta: [6.5, 7.0], matchi: [9, 10] },
};

const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));

/** Outside level -> PlayPass band (1-7). */
export function toPlayPass(system: ExternalSystem, value: number): number {
  if (system === "lta") return clamp(Math.floor(value + 0.5), 1, 7);
  if (system === "matchi") {
    const v = Math.round(value);
    for (let b = 7; b >= 1; b--) if (v >= BRIDGE[b].matchi[0]) return b;
    return 1;
  }
  return clamp(Math.floor(value) + 1, 1, 7);
}

const span = ([lo, hi]: Range, digits: number) => (lo === hi ? lo.toFixed(digits) : `${lo.toFixed(digits)}–${hi.toFixed(digits)}`);

/** PlayPass level -> approximate ranges on the other systems. */
export function equivalents(level: number) {
  const row = BRIDGE[tierFor(level).n];
  const playtomic = span(row.playtomic, 0), lta = span(row.lta, 1), matchi = span(row.matchi, 0);
  return { playtomic, lta, matchi, line: `Playtomic ${playtomic} · LTA ${lta} · MATCHi ${matchi}` };
}

// ---------- Questionnaire ----------

export type Option = { id: string; label: string; value?: number; cap?: number; bonus?: number };
export type Question = { id: "q1" | "q2" | "q3" | "q4" | "q5" | "q6" | "q7"; part: string; title: string; options: Option[] };

const skill = (labels: string[]): Option[] =>
  labels.map((label, i) => ({ id: String([1, 2, 3, 4, 5.5][i]), label, value: [1, 2, 3, 4, 5.5][i] }));

// `cap` is the highest band the answer allows. No answer caps a player below Advanced+ once they reach Advanced.
export const QUESTIONS: Question[] = [
  { id: "q1", part: "Your background", title: "How long have you been playing padel?", options: [
    { id: "never", label: "I've never played" },
    { id: "lt3m", label: "Less than 3 months", cap: 3 },
    { id: "3to12m", label: "3 to 12 months", cap: 4 },
    { id: "1to3y", label: "1 to 3 years" },
    { id: "gt3y", label: "More than 3 years" },
  ] },
  { id: "q2", part: "Your background", title: "Have you played tennis, squash or badminton?", options: [
    { id: "no", label: "No, not really", bonus: 0 },
    { id: "casual", label: "Casually", bonus: 0.25 },
    { id: "regular", label: "Regularly, for a year or more", bonus: 0.5 },
    { id: "competitive", label: "Competitively — school, club or state level", bonus: 0.75 },
  ] },
  { id: "q3", part: "Your game", title: "Rallies — which sounds most like you?", options: skill([
    "I'm still learning to get the ball over the net and in",
    "I can keep a slow rally going for a few shots",
    "I rally consistently at medium pace, forehand and backhand",
    "I control pace, direction and depth; easy balls rarely beat me",
    "I hold fast, high-pressure rallies without breaking down",
  ]) },
  { id: "q4", part: "Your game", title: "The walls — when the ball comes off the glass…", options: skill([
    "I usually miss it, or try to hit it before it reaches the wall",
    "I can return slow balls off the back glass",
    "I return most balls off the back glass; side-wall corners are hard",
    "I'm comfortable off back and side walls, including double walls",
    "I use the walls to defend under pressure and turn defence into attack",
  ]) },
  { id: "q5", part: "Your game", title: "At the net and overhead…", options: skill([
    "I mostly stay at the back",
    "I volley at the net, but overheads are hit and hope",
    "I have a bandeja I can rely on to keep the net",
    "I choose between bandeja and víbora, and smash when the ball sits up",
    "I finish points overhead, including smashes out of the court",
  ]) },
  { id: "q6", part: "Your game", title: "In a match…", options: skill([
    "I just try to get the ball back",
    "I know to move up and back together with my partner",
    "I build points with lobs and play to the weaker opponent",
    "I plan points, adjust mid-match and keep unforced errors low",
    "I read opponents early and stick to a game plan under pressure",
  ]) },
  { id: "q7", part: "Competition", title: "What's the most competitive padel you've played?", options: [
    { id: "friendly", label: "Only friendly games", cap: 4 },
    { id: "social", label: "Social americanos or mexicanos at clubs", cap: 4 },
    { id: "club", label: "Club or city tournaments" },
    { id: "semis", label: "Semi-finals or better in city or state tournaments, or Indian Padel Tour draws" },
    { id: "national", label: "National ranking (IPF / IPT) or FIP events" },
  ] },
];

// ---------- Fine-tune: three checks for one boundary ----------
// CHECKS[n] decides between band n and band n + 1.

export type Check = { id: string; label: string };
export const CHECKS: Record<number, Check[]> = {
  1: [
    { id: "c1a", label: "I get my serve in without a double fault" },
    { id: "c1b", label: "I keep a slow rally going for six shots or more" },
    { id: "c1c", label: "I let the ball come off the back glass before I hit it" },
  ],
  2: [
    { id: "c2a", label: "I return a slow ball off the back glass" },
    { id: "c2b", label: "I volley a medium-pace ball back into play" },
    { id: "c2c", label: "I lob to get my partner and me to the net" },
  ],
  3: [
    { id: "c3a", label: "I get balls back out of the side-wall corner" },
    { id: "c3b", label: "I hit a bandeja deep and keep the net" },
    { id: "c3c", label: "I pick the weaker opponent and keep playing to them" },
  ],
  4: [
    { id: "c4a", label: "I defend a hard smash off the back glass and reset the point" },
    { id: "c4b", label: "I choose between bandeja and víbora on purpose" },
    { id: "c4c", label: "I change tactics mid-match and it works" },
  ],
  5: [
    { id: "c5a", label: "I finish overheads out of the court" },
    { id: "c5b", label: "I win points from defence against strong pairs" },
    { id: "c5c", label: "I keep unforced errors low through a full fast match" },
  ],
};

export const FREQUENCY = [
  { value: 0, label: "Rarely" },
  { value: 1, label: "Sometimes" },
  { value: 2, label: "Most of the time" },
  { value: 3, label: "Almost always" },
] as const;
/** A check counts when it is true "Most of the time" or better. */
export const CHECK_PASS = 2;

export type Answers = { q1: string; q2: string; q3?: number; q4?: number; q5?: number; q6?: number; q7?: string };

export type RatingResult = {
  sport: "padel";
  level: number;
  tier: string;
  source: "questionnaire" | "playtomic";
  confidence: "self_rated";
  flags: Flag[];
  playtomic_raw: number | null;
  external?: ExternalLevel | null;
  answers: Answers;
  /** Which boundary was tested and how the three checks were answered; null when Fine-tune was skipped. */
  fine?: { boundary: number; checks: number[] } | null;
  computed: { base: number | null; pre_adjustment_level: number };
  cap: number; // highest band reachable by "I'm a level higher"
};

const opt = (q: string, id?: string) => QUESTIONS.find((x) => x.id === q)!.options.find((o) => o.id === id);
const roundHalfUp = (x: number) => Math.floor(x * 2 + 0.5 + 1e-9) / 2;

export type Placement = { boundary: number | null; cap: number; base: number | null; flags: Flag[] };

/**
 * Rough placement from the seven questions: picks the one boundary Fine-tune will test.
 * A racket-sport background and an outside level only choose the boundary; the checks decide the band.
 */
export function placement(answers: Answers, external: ExternalLevel | null = null): Placement {
  const flags: Flag[] = [];
  if (answers.q7 === "national" && answers.q1 !== "never") flags.push("verify_advanced");
  if (answers.q1 === "never") return { boundary: null, cap: 1, base: null, flags };
  const skills = [answers.q3 ?? 1, answers.q4 ?? 1, answers.q5 ?? 1, answers.q6 ?? 1];
  const base = skills.reduce((a, b) => a + b, 0) / 4;
  const bonus = opt("q2", answers.q2)?.bonus ?? 0;
  let n = clamp(Math.floor(base - 0.25 + bonus / 3 + 1e-9), 1, 5);
  if (external && !Number.isNaN(external.value)) {
    const e = Math.min(SELF_MAX, toPlayPass(external.system, external.value));
    const gap = e < n ? n - e : e > n + 1 ? e - (n + 1) : 0;
    if (gap > 1) flags.push("external_mismatch");
    else if (e < n) n = e;
    else if (e > n + 1) n = e - 1;
  }
  // Weakest-skill gate: never more than one band above the weakest skill answer.
  const gate = Math.floor(Math.min(...skills)) + 1;
  const cap = Math.min(opt("q1", answers.q1)?.cap ?? SELF_MAX, opt("q7", answers.q7)?.cap ?? SELF_MAX, gate, SELF_MAX);
  n = clamp(Math.min(n, cap - 1), 1, 5);
  return { boundary: n, cap, base, flags };
}

export function scoreRating(answers: Answers, external: ExternalLevel | null = null, checks: number[] = []): RatingResult {
  const p = placement(answers, external);
  let level = 1;
  let fine: RatingResult["fine"] = null;
  if (p.boundary !== null) {
    const given = [0, 1, 2].map((i) => checks[i] ?? 0);
    const passed = given.filter((c) => c >= CHECK_PASS).length;
    level = passed >= 2 ? p.boundary + 1 : p.boundary;
    fine = { boundary: p.boundary, checks: given };
  }
  return {
    sport: "padel", level, tier: tierFor(level).name, source: "questionnaire", confidence: "self_rated", flags: p.flags,
    playtomic_raw: external?.system === "playtomic" ? external.value : null, external,
    answers, fine, computed: { base: p.base, pre_adjustment_level: level }, cap: p.cap,
  };
}

/** The checks were split (1 or 2 of 3), so the player may move one band once. */
export const isSplit = (r: RatingResult) => {
  if (!r.fine) return false;
  const passed = r.fine.checks.filter((c) => c >= CHECK_PASS).length;
  return passed === 1 || passed === 2;
};
const adjusted = (r: RatingResult) => r.flags.includes("adjusted_up") || r.flags.includes("adjusted_down");
export const canGoHigher = (r: RatingResult) => !adjusted(r) && isSplit(r) && r.level + 1 <= r.cap;
export const canGoLower = (r: RatingResult) => !adjusted(r) && isSplit(r) && r.level > 1;

/** One adjustment only: call on the unadjusted result. */
export function applyAdjustment(r: RatingResult, dir: "same" | "lower" | "higher"): RatingResult {
  if (dir === "lower" && canGoLower(r)) {
    const level = r.level - 1;
    return { ...r, level, tier: tierFor(level).name, flags: [...r.flags, "adjusted_down"] };
  }
  if (dir === "higher" && canGoHigher(r)) {
    const level = r.level + 1;
    return { ...r, level, tier: tierFor(level).name, flags: [...r.flags, "adjusted_up"] };
  }
  return r;
}

/** What separates the player from the next band: the checks they missed, or the next boundary's checks. */
export function nextSteps(r: Pick<RatingResult, "level" | "fine">): { next: string; hints: string[] } | null {
  const band = tierFor(r.level).n;
  if (band >= SELF_MAX) return null;
  const all = CHECKS[band].map((c) => c.label);
  const missed = r.fine?.boundary === band ? all.filter((_, i) => (r.fine!.checks[i] ?? 0) < CHECK_PASS) : [];
  return { next: tierFor(band + 1).name, hints: missed.length ? missed : all };
}

export type Credibility = "self_rated" | "verified" | "highly_verified";

export function officialLevel(levels: number[]): number | null {
  if (!levels.length) return null;
  const s = [...levels].sort((a, b) => a - b);
  const m = s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2;
  return roundHalfUp(m);
}

export function credibility(levels: number[]): Credibility {
  if (!levels.length) return "self_rated";
  if (levels.length >= 3 && Math.max(...levels) - Math.min(...levels) <= 1.0) return "highly_verified";
  return "verified";
}

export const CREDIBILITY_LABEL: Record<Credibility, string> = {
  self_rated: "Self-rated", verified: "Verified", highly_verified: "Highly verified",
};

export const RATER_LEVELS = Array.from({ length: 13 }, (_, i) => 1 + i * 0.5);
