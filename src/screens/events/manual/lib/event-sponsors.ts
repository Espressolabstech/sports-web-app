// Tournament sponsors: on for every tournament unless PlayPass hides the section for one; the host fills it, players see it rotate.
// The server checks the same rules (sports-api utils/event-sponsors.ts) before it saves.

/** tag: what the sponsor is to the event, such as "Powered by". logo: an image URL or data URL; empty shows initials. */
export type EventSponsor = { id: string; name: string; tag: string; logo: string; website?: string };
export type EventSponsors = { enabled: boolean; sponsors: EventSponsor[] };

export const SPONSOR_LIMITS = { max: 12, name: 40, tag: 30 };
/** Suggestions only: the host can type any tag. */
export const SPONSOR_TAGS = ["Powered by", "Title sponsor", "Hydration partner", "Equipment partner", "Apparel partner", "Recovery partner", "Food partner", "Venue partner"];

/** Only ordinary website URLs may leave the app; a bare domain defaults to HTTPS. */
export function sponsorWebsite(value?: string): string | null {
  const text = value?.trim();
  if (!text || /\s/.test(text)) return null;
  try {
    const url = new URL(/^[a-z][a-z\d+.-]*:/i.test(text) ? text : `https://${text}`);
    return ["https:", "http:"].includes(url.protocol) && url.hostname.includes(".") && !url.username && !url.password ? url.href : null;
  } catch { return null; }
}

/** Adds a sponsor, or replaces the one with the same id. The list is returned unchanged with a reason when it can't be saved. */
export function saveSponsor(list: EventSponsor[], sponsor: EventSponsor): { list: EventSponsor[]; error?: string } {
  const clean = { ...sponsor, name: sponsor.name.trim().slice(0, SPONSOR_LIMITS.name), tag: sponsor.tag.trim().slice(0, SPONSOR_LIMITS.tag) };
  if (!clean.name) return { list, error: "Add the sponsor's name." };
  if (!clean.tag) return { list, error: "Add a tag, such as Powered by." };
  if (sponsor.website?.trim()) {
    const website = sponsorWebsite(sponsor.website);
    if (!website) return { list, error: "Enter a valid website, such as https://example.com, or leave it blank." };
    clean.website = website;
  } else if ("website" in clean) clean.website = "";
  const exists = list.some((item) => item.id === clean.id);
  if (!exists && list.length >= SPONSOR_LIMITS.max) return { list, error: `A tournament can show up to ${SPONSOR_LIMITS.max} sponsors.` };
  return { list: exists ? list.map((item) => (item.id === clean.id ? clean : item)) : [...list, clean] };
}
export const removeSponsor = (list: EventSponsor[], id: string) => list.filter((item) => item.id !== id);
/** Sponsors rotate in list order, so moving one changes when it is shown. */
export function moveSponsor(list: EventSponsor[], id: string, by: -1 | 1): EventSponsor[] {
  const from = list.findIndex((item) => item.id === id), to = from + by;
  if (from < 0 || to < 0 || to >= list.length) return list;
  const next = [...list];
  [next[from], next[to]] = [next[to], next[from]];
  return next;
}
/** What players see: nothing once PlayPass has switched sponsors off for the tournament. */
export const shownSponsors = (state: EventSponsors) => (state.enabled ? state.sponsors : []);
