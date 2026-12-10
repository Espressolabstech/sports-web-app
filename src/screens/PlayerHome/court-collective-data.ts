// Every number shown for The Court Collective 2026, on the homepage card and the insights page.
import type { EventInsights } from "./insights-types";

export const courtCollective: EventInsights = {
  slug: "the-court-collective-2026",
  title: "The Court Collective 2026",
  summary: "An 8-team league with a live player auction. Ahmedabad, 28–29 Nov 2026.",
  headLine: "28–29 Nov 2026 · Padel Master SBR, Ahmedabad · Padel and pickleball · 8 teams",
  teams: [
    { name: "Black Aces", short: "Black Aces", legend: "Black Aces", won: 26, rounds: [60, 135, 205, 280, 380] },
    { name: "Gujarat Smashers", short: "Smashers", legend: "Gujarat Smashers", won: 24, rounds: [35, 120, 210, 270, 345] },
    { name: "The Hangar", short: "The Hangar", legend: "The Hangar", won: 22, rounds: [65, 140, 210, 275, 335] },
    { name: "Hydrabae Racquet Club", short: "Hydrabae", legend: "Hydrabae", won: 21, rounds: [40, 100, 170, 245, 305] },
    { name: "Antila Anay Tuskers", short: "Tuskers", legend: "Antila Anay Tuskers", won: 14, rounds: [65, 105, 135, 170, 195] },
    { name: "The Rally Cartel", short: "Rally Cartel", legend: "The Rally Cartel", won: 13, rounds: [35, 60, 90, 130, 170] },
    { name: "YABA 24K", short: "YABA 24K", legend: "YABA 24K", won: 11, rounds: [40, 55, 85, 110, 150] },
    { name: "TAP Blasters", short: "TAP Blasters", legend: "TAP Blasters", won: 9, rounds: [60, 85, 95, 120, 120] },
  ],
  champion: "Gujarat Smashers",
  cut: 4,
  stats: [
    { value: "177", label: "Players" },
    { value: "8", label: "Teams" },
    { value: "161", label: "Games" },
    { value: "2", label: "Days" },
  ],
  league: {
    title: "Final table after 5 rounds",
    tableNote: "Top 4 went to the semi-finals. Won = games won, out of 35.",
    chartNote: "Smashers were joint last after Round 1. They won every tie after that, including the semi and the final.",
  },
  funnel: {
    title: "177 signed up. 11 lifted the trophy.",
    rows: [
      { label: "Signed up", value: 177 },
      { label: "Paid", value: 165 },
      { label: "Picked into 8 squads of 11", value: 88 },
      { label: "Champions", value: 11, highlight: true },
    ],
    note: "Players who weren't picked are refunded.",
  },
  final: {
    title: "Decided by one game.",
    winner: { name: "Gujarat Smashers", score: 60 },
    loser: { name: "Black Aces", score: 40 },
    splits: [
      { label: "Pickleball", winner: 35, loser: 15 },
      { label: "Padel", winner: 15, loser: 25 },
      { label: "Win bonus", winner: 10, bonus: true },
    ],
    note: "Games won: 4–3.",
  },
  games: {
    title: "Every game, scored live.",
    total: 161,
    split: [
      { label: "pickleball", value: 92 },
      { label: "padel", value: 69 },
    ],
    chips: ["7 golden points", "3 tie-breaks", "23 ties"],
  },
  records: [
    { score: "100–0", who: "Black Aces", text: "Won all 7 games against TAP Blasters in Round 5.", filled: 7, empty: 0 },
    { score: "13–1", who: "Mann Shah", text: "Most wins of any player. Black Aces.", filled: 13, empty: 1 },
  ],
  scoresUrl: "https://playpass.in/events/the-court-collective-2026-2026-10-31/league",
};
