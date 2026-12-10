// Pure player-profile logic for the events side. No app imports so it can move to the backend unchanged.

export type SportDef = {
  id: string;
  name: string;
  /** Level names a player may pick by hand; empty when a questionnaire decides the level. */
  levels: string[];
  /** Where a hand-entered rating number can come from. */
  sources: string[];
  /** Route of the in-app rating flow, when the sport has one. */
  ratingRoute?: string;
};

const SIX = ["Beginner", "Beginner+", "Intermediate", "Intermediate+", "Advanced", "Advanced+"];

/** One entry per sport: a new sport is one more line here, not a redesign. */
export const SPORTS: SportDef[] = [
  { id: "padel", name: "Padel", levels: [], sources: [], ratingRoute: "/rating" },
  { id: "pickleball", name: "Pickleball", levels: SIX, sources: ["Self-rated", "DUPR"] },
];

export const sportDef = (id: string): SportDef =>
  SPORTS.find((s) => s.id === id) ?? { id, name: id.charAt(0).toUpperCase() + id.slice(1), levels: SIX, sources: ["Self-rated"] };

export type SportEntry = { sport: string; level?: string; rating?: number; source?: string };

/** A rating owned by an in-app rating engine (padel today), passed in so this module stays pure. */
export type EngineRating = { rating: number; level: string; source: string; raters: number };

export type SportSummary = {
  sport: string;
  name: string;
  /** rated: number and level · level: level only · outside: number without a level · unrated: nothing yet */
  state: "rated" | "level" | "outside" | "unrated";
  rating: number | null;
  level: string | null;
  source: string | null;
  raters: number | null;
  ratingRoute?: string;
};

export function sportSummary(entry: SportEntry, engine?: EngineRating | null): SportSummary {
  const def = sportDef(entry.sport);
  const base = { sport: def.id, name: def.name, ratingRoute: def.ratingRoute };
  if (def.ratingRoute) {
    return engine
      ? { ...base, state: "rated", rating: engine.rating, level: engine.level, source: engine.source, raters: engine.raters }
      : { ...base, state: "unrated", rating: null, level: null, source: null, raters: null };
  }
  const rating = typeof entry.rating === "number" && !Number.isNaN(entry.rating) ? entry.rating : null;
  const level = entry.level || null;
  const state = rating !== null && level ? "rated" : level ? "level" : rating !== null ? "outside" : "unrated";
  return { ...base, state, rating, level, source: state === "unrated" ? null : entry.source ?? "Self-rated", raters: null };
}

/** Every sport to show: the ones the player listed with a level, plus any engine-rated sport they have not listed yet. */
export function sportSummaries(entries: SportEntry[], engines: Record<string, EngineRating | null | undefined> = {}): SportSummary[] {
  // A sport is only on the profile once it has a level: adding one always includes it.
  const listed = entries.map((e) => sportSummary(e, engines[e.sport])).filter((x) => x.state !== "unrated");
  const extra = Object.keys(engines)
    .filter((id) => engines[id] && !entries.some((e) => e.sport === id))
    .map((id) => sportSummary({ sport: id }, engines[id]));
  return [...listed, ...extra];
}

export const RESULTS = ["Winner", "Finalist", "Semi-finalist", "Quarter-finalist", "Played"] as const;

export type PastEvent = {
  id: string;
  name: string;
  sport: string;
  /** YYYY-MM */
  date: string;
  result: string;
  level?: string;
  /** Who recorded it. Only PlayPass-run events are verified; a player can never set this. */
  origin: "playpass" | "self";
};
export type PastEventInput = Pick<PastEvent, "name" | "sport" | "date" | "result" | "level">;

export const isVerified = (e: PastEvent) => e.origin === "playpass";
export const sortEvents = (events: PastEvent[]) => [...events].sort((a, b) => b.date.localeCompare(a.date));

const clean = (i: PastEventInput): PastEventInput => {
  const name = i.name.trim();
  if (!name) throw new Error("Add the event name.");
  if (!/^\d{4}-\d{2}$/.test(i.date)) throw new Error("Choose the month it was played.");
  return { name, sport: i.sport, date: i.date, result: i.result, level: i.level?.trim() || undefined };
};

/** Player-entered events are always recorded as their own, whatever the input carries. */
export function addSelfEvent(events: PastEvent[], input: PastEventInput, id = `e_${Date.now()}`): PastEvent[] {
  return [...events, { ...clean(input), id, origin: "self" }];
}
export function updateSelfEvent(events: PastEvent[], id: string, input: PastEventInput): PastEvent[] {
  const target = events.find((e) => e.id === id);
  if (!target || isVerified(target)) throw new Error("PlayPass Verified events can't be changed.");
  return events.map((e) => (e.id === id ? { ...clean(input), id, origin: "self" } : e));
}
export function removeSelfEvent(events: PastEvent[], id: string): PastEvent[] {
  const target = events.find((e) => e.id === id);
  if (target && isVerified(target)) throw new Error("PlayPass Verified events can't be removed.");
  return events.filter((e) => e.id !== id);
}

export type Profile = {
  name: string;
  city: string;
  /** YYYY-MM-DD */
  dob: string;
  gender: string;
  email: string;
  instagram: string;
  photo?: string;
  sports: SportEntry[];
  jersey: string;
  /** Link to a highlight reel or any video of the player. */
  video: string;
  events: PastEvent[];
  joined: string;
};

export const GENDERS = ["Male", "Female", "Other"];
export const JERSEYS = ["XS", "S", "M", "L", "XL", "XXL"];

export function ageFrom(dob: string, now = new Date()): number | null {
  const d = new Date(dob);
  if (!dob || Number.isNaN(d.getTime())) return null;
  let age = now.getFullYear() - d.getFullYear();
  if (now.getMonth() < d.getMonth() || (now.getMonth() === d.getMonth() && now.getDate() < d.getDate())) age--;
  return age >= 0 && age < 120 ? age : null;
}

export const initials = (name: string) =>
  name.trim().split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join("") || "?";

/** The name as the card shows it: first name on one line, the rest on the line below. */
export function nameLines(name: string): [string, string] {
  const [first = "", ...rest] = name.trim().split(/\s+/).filter(Boolean);
  return [first, rest.join(" ")];
}

/** The stats under the name; a missing one is simply left out. */
export function profileStats(p: Pick<Profile, "city" | "dob" | "gender">, now = new Date()): { label: string; value: string }[] {
  const age = ageFrom(p.dob, now);
  return [
    { label: "City", value: p.city.trim() },
    { label: "Age", value: age !== null ? String(age) : "" },
    { label: "Gender", value: p.gender },
  ].filter((x) => x.value);
}

/** Hand-entered sports the player ticked without choosing a level; these cannot be saved. */
export const sportsMissingLevel = (entries: SportEntry[]): string[] =>
  entries.filter((e) => !sportDef(e.sport).ratingRoute && !e.level).map((e) => sportDef(e.sport).name);

const detailChecks = (p: Profile): [string, boolean][] => [
  ["photo", !!p.photo], ["city", !!p.city.trim()], ["date of birth", !!p.dob], ["sports", p.sports.length > 0],
  ["jersey size", !!p.jersey], ["highlight reel", !!p.video.trim()], ["Instagram", !!p.instagram.trim()],
];

/** Optional details still empty, named as the player sees them. */
export const missingDetails = (p: Profile): string[] => detailChecks(p).filter(([, done]) => !done).map(([name]) => name);

/** How much of the profile is filled in, as a whole percentage. */
export function profileCompletion(p: Profile): number {
  const checks = detailChecks(p);
  return Math.round((checks.filter(([, done]) => done).length / checks.length) * 100);
}

export const monthLabel = (ym: string) => {
  const [y, m] = ym.split("-").map(Number);
  return m >= 1 && m <= 12 ? `${["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][m - 1]} ${y}` : ym;
};
