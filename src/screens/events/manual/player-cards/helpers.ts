// Rules shared by every player card, translated one to one from playpass-player-cards.html (Draft v6).
// Pure: no React and no app imports.
import type { CardEvent, CardPlayer, Payment, RatingFormat, SportKey } from "./types";

// One level ladder. Levels always show short (Inter+), on every card.
export const LEVELS = ["Beginner", "Beginner+", "Intermediate", "Intermediate+", "Advanced", "Advanced+", "Pro"];
export const ABBR: Record<string, string> = {
  Beginner: "Beg", "Beginner+": "Beg+", Intermediate: "Inter", "Intermediate+": "Inter+", Advanced: "Adv", "Advanced+": "Adv+", Pro: "Pro",
};
/** A level this map does not know passes through unchanged. */
export const shortLevel = (level?: string | null) => (level ? ABBR[level] ?? level : "");

// A new sport is one more line here.
export const SPORTS: { k: SportKey; code: string; name: string }[] = [
  { k: "pd", code: "PD", name: "Padel" },
  { k: "pb", code: "PB", name: "Pickleball" },
];

// Ticks: grey = self-rated, blue = rated by one or two hosts, two blue = rated by three or more hosts.
export type Tick = "s" | "v" | "h";
export const TRUST: Record<Tick, string> = { s: "Self-rated", v: "Rated by a host", h: "Rated by three or more hosts" };
export const tickState = (hosts: number): Tick => (hosts >= 3 ? "h" : hosts >= 1 ? "v" : "s");
export const hostsLabel = (hosts: number, selfLabel?: string) =>
  hosts ? `Rated by ${hosts} host${hosts > 1 ? "s" : ""}` : selfLabel || "Self-rated";

export const initials = (n: string) => n.trim().split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join("");
/** First name, then everything else. */
export const lines = (n: string): [string, string] => { const [f, ...r] = n.trim().split(/\s+/); return [f, r.join(" ")]; };
export const longest = (n: string) => Math.max(5, ...n.split(/\s+/).map((w) => w.length));
/** First name plus last initial: "Arjun M." A one-word name has nothing to add. */
export const shortName = (n: string) => { const [f, r] = lines(n); return r ? `${f} ${r[0]}.` : f; };
export const hue = (n: string) => [194, 186, 205, 214, 178][[...n].reduce((a, c) => a + c.charCodeAt(0), 0) % 5];
export const rupee = (x: number) => "₹" + x.toLocaleString("en-IN");
export const facts = (p: Pick<CardPlayer, "city" | "age">) => [p.city, p.age].filter(Boolean).join(" · ");

export type SportView = {
  k: SportKey; code: string; name: string;
  r?: number; lv: string | null; ab: string; t: Tick; isAbbr: boolean;
  /** What the rating slot shows: the number with one decimal, or the short level. Never DUPR. */
  tok: string;
  n: number; dupr?: number; src: string;
};

// Each sport the player has: code, number, level, the token to show, and the trust label.
export function sportsOf(p: Pick<CardPlayer, "sports">, fmt: RatingFormat = "number"): SportView[] {
  return SPORTS.filter((s) => p.sports?.[s.k]).map((s) => {
    const e = p.sports[s.k]!;
    const hasR = typeof e.rating === "number" && !Number.isNaN(e.rating);
    const lv = e.level || null;
    const ab = shortLevel(lv);
    // The level stands in for the number when asked to, or when there is no number.
    const isAbbr = !hasR || (fmt === "abbr" && !!lv);
    const hosts = e.hosts || 0;
    return {
      ...s, r: hasR ? e.rating : undefined, lv, ab, t: tickState(hosts), isAbbr,
      tok: isAbbr ? ab || "–" : e.rating!.toFixed(1),
      n: hosts, dupr: s.k === "pb" ? (e as { dupr?: number }).dupr : undefined,
      src: hostsLabel(hosts, e.selfLabel),
    };
  });
}

/** Large card footer. DUPR (pickleball only) shows here with three decimals, and nowhere else. */
export function largeFooter(p: CardPlayer, event?: CardEvent, lot = false): { lead: string; dupr: string | null } {
  const d = p.sports?.pb?.dupr;
  const lead = lot
    ? [typeof event?.basePrice === "number" ? `Base ${rupee(event.basePrice)}` : "", p.gender].filter(Boolean).join(" · ")
    : p.events ? `${p.events} PlayPass event${p.events > 1 ? "s" : ""}` : "New to PlayPass";
  return { lead, dupr: typeof d === "number" ? d.toFixed(3) : null };
}
export const largeFooterText = (p: CardPlayer, event?: CardEvent, lot = false) => {
  const f = largeFooter(p, event, lot);
  return [f.lead, f.dupr ? `DUPR ${f.dupr}` : ""].filter(Boolean).join(" · ");
};

/** Payment: pill colour, short label, long label. */
export const PAY: Record<Payment, [string, string, string]> = {
  paid: ["ok", "Paid", "Paid online"],
  pending: ["wait", "Pending", "Not paid yet"],
  upi: ["info", "Check UPI", "UPI, needs your check"],
  refunded: ["ref", "Refunded", "Refunded"],
};

/** "17 Nov 2026" → ["17 Nov", "2026"] */
export const splitDate = (d?: string): [string, string] => {
  const m = (d || "").trim().match(/^(.*?)\s*(\d{4})$/);
  return m ? [m[1], m[2]] : [d || "", ""];
};

// ── Turning a stored level into a card rating ───────────────────────────────
// A DUPR number is kept as the player's rating (4.999 shows as 4.9): no conversion to another scale.
// Only the level name comes from it, using the bands Indian pickleball events group players by:
// under 4.0 Intermediate, 4.0–4.5 Advanced, over 4.5 Advanced+.
const DUPR_LEVELS: [from: number, level: string][] = [
  [5.5, "Pro"], [4.5, "Advanced+"], [4.0, "Advanced"], [3.5, "Intermediate+"], [3.0, "Intermediate"], [2.5, "Beginner+"], [0, "Beginner"],
];
export const duprLevel = (dupr: number) => DUPR_LEVELS.find(([from]) => dupr >= from)?.[1] ?? "Beginner";
/** One decimal, never rounded up: 4.999 stays 4.9. */
export const oneDecimal = (n: number) => Math.floor(n * 10 + 1e-9) / 10;

const levelName = (rating: number) => LEVELS[Math.min(7, Math.max(1, Math.floor(rating))) - 1];

/**
 * A level as stored on a sign-up ("Intermediate+", "DUPR 4.21", "4.21", "5") -> what the card shows.
 * A DUPR number is shown as the rating itself, to one decimal, with its level name.
 */
export function cardSportFromLevel(raw: string | null | undefined, sport: SportKey): { rating?: number; level?: string; hosts: number; selfLabel?: string; dupr?: number } | null {
  const text = (raw ?? "").trim();
  if (!text || /^(nr|not rated( yet)?|-)$/i.test(text)) return null;
  const named = LEVELS.find((l) => l.toLowerCase() === text.toLowerCase()) ?? Object.keys(ABBR).find((l) => ABBR[l].toLowerCase() === text.toLowerCase());
  if (named) return { level: named, hosts: 0 };
  const num = Number(text.replace(/^dupr\s*/i, ""));
  if (Number.isNaN(num)) return { level: text, hosts: 0 };
  // Pickleball numbers are DUPR; a padel number is already a PlayPass rating.
  if (sport === "pb" || /^dupr/i.test(text)) {
    return { rating: oneDecimal(num), level: duprLevel(num), hosts: 0, selfLabel: "DUPR", dupr: num };
  }
  const rating = Math.min(7, Math.max(1, num));
  return { rating, level: levelName(rating), hosts: 0 };
}
