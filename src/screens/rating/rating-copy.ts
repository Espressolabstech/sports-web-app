// Presentation copy for the rating questionnaire. Each answer reads as a short
// white headline plus a quieter supporting line; the scoring lib keeps its own
// full-sentence labels so ratings never depend on this file.
export type AnswerCopy = { head: string; detail?: string };

export const RATING_COPY: Partial<Record<string, Record<string, AnswerCopy>>> = {
  q1: {
    never: { head: "Never played", detail: "Total beginner" },
    lt3m: { head: "Under 3 months", detail: "Just started" },
    "3to12m": { head: "3 to 12 months", detail: "Basics in place" },
    "1to3y": { head: "1 to 3 years", detail: "Playing regularly" },
    gt3y: { head: "More than 3 years", detail: "Long-time player" },
  },
  q2: {
    no: { head: "No, not really", detail: "Padel is my first racket sport" },
    casual: { head: "Casually", detail: "Now and then" },
    regular: { head: "Regularly", detail: "A year or more" },
    competitive: { head: "Competitively", detail: "School, club or state level" },
  },
  q3: {
    "1": { head: "Still learning", detail: "Getting the ball over the net and in" },
    "2": { head: "Slow rally", detail: "I can keep one going for a few shots" },
    "3": { head: "Medium pace", detail: "Consistent forehand and backhand" },
    "4": { head: "Control pace", detail: "Direction and depth; easy balls rarely beat me" },
    "5.5": { head: "Fast rallies", detail: "High pressure without breaking down" },
  },
  q4: {
    "1": { head: "Usually miss it", detail: "Or I hit it before the wall" },
    "2": { head: "Slow back glass", detail: "I can return those" },
    "3": { head: "Most back glass", detail: "Side-wall corners are hard" },
    "4": { head: "Back and side walls", detail: "Comfortable, including double walls" },
    "5.5": { head: "Walls as a weapon", detail: "Defend under pressure, turn it into attack" },
  },
  q5: {
    "1": { head: "I stay at the back", detail: "Rarely come to the net" },
    "2": { head: "Volley, no overhead", detail: "Overheads are hit and hope" },
    "3": { head: "Reliable bandeja", detail: "Good enough to keep the net" },
    "4": { head: "Bandeja or víbora", detail: "Smash when the ball sits up" },
    "5.5": { head: "Finish overhead", detail: "Including smashes out of the court" },
  },
  q6: {
    "1": { head: "Just get it back", detail: "No plan yet" },
    "2": { head: "Move together", detail: "Up and back with my partner" },
    "3": { head: "Build points", detail: "Lobs, and play to the weaker opponent" },
    "4": { head: "Plan and adjust", detail: "Mid-match, with few unforced errors" },
    "5.5": { head: "Read opponents", detail: "Early, then stick to the plan" },
  },
  q7: {
    friendly: { head: "Friendly games", detail: "Only social play" },
    social: { head: "Social americanos", detail: "Or mexicanos at clubs" },
    club: { head: "Club or city events", detail: "Tournaments" },
    semis: { head: "City or state semis", detail: "Or better, and IPT draws" },
    national: { head: "National level", detail: "IPF / IPT ranking or FIP events" },
  },
};

// Fine-tune: one clarifying line under each check, so "how often" is judged on the same situation by everyone.
export const CHECK_COPY: Record<string, string> = {
  c1a: "Across a normal set, not your best one",
  c1b: "With someone at your level, at an easy pace",
  c1c: "Instead of rushing to hit it before the wall",
  c2a: "It bounces, hits the glass, and you play it back in",
  c2b: "At the net, without popping it up or into the net",
  c2c: "A high ball that lets you both walk forward",
  c3a: "The ball that hits side glass then back glass, or the reverse",
  c3b: "Landing near their back glass, so you stay forward",
  c3c: "A plan you keep through the match, not a one-off",
  c4a: "It comes back fast off the glass and you still get a lob up",
  c4b: "Picking the shot for the ball, not the one you prefer",
  c4c: "When the first plan stops working",
  c5a: "Over the side or back fence, from a ball that sits up",
  c5b: "Lobbing, taking the net back and finishing",
  c5c: "Three sets at pace without giving points away",
};

export const FREQUENCY_COPY: Record<number, string> = {
  0: "Less than 3 times in 10",
  1: "About half the time",
  2: "Around 7 times in 10",
  3: "9 in 10, even under pressure",
};
