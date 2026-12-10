// Shape of one completed event's insights. A new event is a new data file of this shape, not new code.
export type InsightsTeam = {
  name: string;
  /** Short name for the homepage chart key and the leader label. */
  short: string;
  /** Name used in the insights page chart legend. */
  legend: string;
  /** Games won in the league. */
  won: number;
  /** Cumulative league points after each round. */
  rounds: number[];
};

export type EventInsights = {
  slug: string;
  title: string;
  summary: string;
  headLine: string;
  teams: InsightsTeam[];
  champion: string;
  /** How many teams went through from the league. */
  cut: number;
  stats: { value: string; label: string }[];
  league: { title: string; tableNote: string; chartNote: string };
  funnel: { title: string; rows: { label: string; value: number; highlight?: boolean }[]; note: string };
  final: {
    title: string;
    winner: { name: string; score: number };
    loser: { name: string; score: number };
    splits: { label: string; winner: number; loser?: number; bonus?: boolean }[];
    note: string;
  };
  games: { title: string; total: number; split: { label: string; value: number }[]; chips: string[] };
  records: { score: string; who: string; text: string; filled: number; empty: number }[];
  scoresUrl: string;
};
