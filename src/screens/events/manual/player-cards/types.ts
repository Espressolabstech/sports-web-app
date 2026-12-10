// One data shape for every player card. Pure types: no app imports.

export type SportKey = "pd" | "pb";

export type CardSport = {
  /** PlayPass rating number, shown with one decimal. */
  rating?: number;
  /** Full level name ("Intermediate+"). Cards always show it short. */
  level?: string;
  /** How many hosts have rated it. 0 = self-rated. Decides the tick. */
  hosts: number;
  /** Wording under the sport on Large when no host has rated it. Design samples only; real data leaves it out. */
  selfLabel?: string;
};

export type CardPlayer = {
  id: string;
  name: string;
  photo?: string | null;
  /** "Male", "Female", "Other". */
  gender?: string;
  city?: string;
  age?: number;
  mobile?: string;
  email?: string;
  /** Count of PlayPass events played. */
  events: number;
  sports: {
    pd?: CardSport | null;
    /** DUPR sits beside the PlayPass rating and only ever shows in the Large footer. */
    pb?: (CardSport & { dupr?: number }) | null;
  };
};

export type Payment = "paid" | "pending" | "upi" | "refunded";

/** The event slot: only what this event needs. */
export type CardEvent = {
  auctionNo?: number;
  category?: string;
  basePrice?: number;
  soldPrice?: number;
  /** colour is an HSL triplet, e.g. "178 62% 50%". */
  soldTeam?: { name: string; colour: string };
  payment?: Payment;
  /** "17 Nov 2026" */
  registered?: string;
};

export type RatingFormat = "number" | "abbr";
export type LotState = "ready" | "block" | "sold" | "unsold";
export type StageState = "block" | "sold" | "unsold";
