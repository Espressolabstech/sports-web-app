// Table step: a table per group and one combined table, with podium colours for the top three.
import { useSearchParams } from "react-router-dom";
import { Trophy } from "lucide-react";
import { champion, combinedTable, groupTable } from "./lib/team-league";
import { Panel, TeamDot, accentBg, hairline, onInk, onInkMuted, soft, useLeague } from "./league-ui";

const MEDAL = ["hsl(var(--event-medal-gold))", "hsl(var(--event-medal-silver))", "hsl(var(--event-medal-bronze))"];

/** PD with its sign: +2, 0, −3. */
const signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : "0");

export default function LeagueTable() {
  const { league, teamById } = useLeague();
  const [params, setParams] = useSearchParams();
  const groups = league.format.groups;
  const view = groups > 1 ? params.get("table") ?? "all" : "all";
  const pick = (value: string) => setParams((prev) => { const p = new URLSearchParams(prev); p.set("table", value); return p; }, { replace: true });
  const group = Number(view);
  const rows = view !== "all" && group >= 0 && group < groups ? groupTable(league, group) : combinedTable(league);
  // Head-to-head events (Pickleball Launchpad) show their rulebook's columns: match wins and bonuses instead of PD.
  const rulebook = league.format.tiebreak === "headToHead";
  // What each column means, in this event's own numbers.
  const { disciplines, tieBonus, bonusRule } = league.format;
  const each = disciplines.length && disciplines.every((d) => d.points === disciplines[0].points) ? `${disciplines[0].points} per match won` : "the points for each match won";
  const key: [string, string][] = [
    ["P", "ties played"],
    ["W", "ties won"],
    ...(rulebook ? [
      ["MW", `matches won, out of the ${disciplines.length} in each tie`],
      ["B", `bonus points, the +${tieBonus} for winning a tie${bonusRule === "sweep" ? ` ${disciplines.length}–0` : ""}`],
    ] as [string, string][] : [["PD", "games won minus games lost"]] as [string, string][]),
    ["Pts", `total points, which is ${each}${tieBonus ? `, plus ${rulebook ? "B" : "any tie bonus"}` : ""}`],
  ];
  const winner = teamById(champion(league));
  const tabs: [string, string][] = [["all", "Combined"], ...Array.from({ length: groups }, (_, g): [string, string] => [String(g), `Group ${g + 1}`])];

  if (!league.teams.length) {
    return <Panel className="text-center"><p className="text-[17px] font-semibold" style={onInk}>No table yet</p><p className="mt-1 text-[13.5px]" style={onInkMuted}>Add teams to see the table.</p></Panel>;
  }

  return (
    <div className="space-y-4">
      {winner ? (
        <div className="flex items-center gap-3 rounded-[22px] px-4 py-4" style={{ backgroundImage: "linear-gradient(120deg, hsl(var(--event-medal-gold) / 0.28), hsl(var(--event-medal-gold) / 0.06))", border: "1px solid hsl(var(--event-medal-gold) / 0.4)" }}>
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full" style={{ backgroundColor: MEDAL[0], color: "hsl(var(--event-ink))" }}><Trophy className="h-5 w-5" /></span>
          <div className="min-w-0">
            <p className="text-[12px] font-semibold uppercase tracking-[0.14em]" style={{ color: MEDAL[0] }}>Champions</p>
            <p className="flex items-center gap-2 truncate text-[20px] font-bold tracking-tight" style={onInk}><TeamDot colour={winner.colour} logo={winner.logo} />{winner.name}</p>
          </div>
        </div>
      ) : null}

      {groups > 1 ? (
        <div role="tablist" aria-label="Table" className="flex gap-1 overflow-x-auto rounded-full p-1" style={soft}>
          {tabs.map(([id, label]) => (
            <button key={id} type="button" role="tab" aria-selected={view === id} onClick={() => pick(id)} className="h-9 flex-1 whitespace-nowrap rounded-full px-3 text-[13px] font-semibold" style={view === id ? accentBg : onInkMuted}>{label}</button>
          ))}
        </div>
      ) : null}

      <Panel className="!p-0">
        <table className="w-full text-left">
          <thead>
            <tr className="text-[11px] font-semibold uppercase tracking-[0.12em]" style={onInkMuted}>
              <th scope="col" className="w-12 py-3 pl-4 font-semibold">#</th>
              <th scope="col" className="py-3 font-semibold">Team</th>
              <th scope="col" className="w-10 py-3 text-right font-semibold"><abbr title="Ties played" className="no-underline">P</abbr></th>
              <th scope="col" className="w-10 py-3 text-right font-semibold"><abbr title="Ties won" className="no-underline">W</abbr></th>
              {rulebook ? <>
                <th scope="col" className="w-10 py-3 text-right font-semibold"><abbr title="Matches won" className="no-underline">MW</abbr></th>
                <th scope="col" className="w-10 py-3 text-right font-semibold"><abbr title="Bonus points" className="no-underline">B</abbr></th>
              </> : <th scope="col" className="w-12 py-3 text-right font-semibold"><abbr title="Points difference: games won minus games lost" className="no-underline">PD</abbr></th>}
              <th scope="col" className="w-16 py-3 pr-4 text-right font-semibold">Pts</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => {
              const team = teamById(row.teamId);
              if (!team) return null;
              const medal = row.played > 0 ? MEDAL[i] : undefined;
              return (
                <tr key={row.teamId} className="border-t" style={hairline}>
                  <td className="py-3 pl-4">
                    <span className="flex h-7 w-7 items-center justify-center rounded-full text-[13px] font-bold tabular-nums" style={medal ? { backgroundColor: medal, color: "hsl(var(--event-ink))" } : onInkMuted} title={row.level ? "Level: the organisers decide" : undefined}>{row.level ? "=" : i + 1}</span>
                  </td>
                  <td className="max-w-0 py-3"><span className="flex items-center gap-2"><TeamDot colour={team.colour} logo={team.logo} /><span className="truncate text-[15px] font-semibold" style={onInk}>{team.name}</span></span></td>
                  <td className="py-3 text-right text-[14px] tabular-nums" style={onInkMuted}>{row.played}</td>
                  <td className="py-3 text-right text-[14px] tabular-nums" style={onInkMuted}>{row.tiesWon}</td>
                  {rulebook ? <>
                    <td className="py-3 text-right text-[14px] tabular-nums" style={onInkMuted}>{row.matchesWon}</td>
                    <td className="py-3 text-right text-[14px] tabular-nums" style={onInkMuted}>{row.bonus}</td>
                  </> : <td className="py-3 text-right text-[14px] tabular-nums" style={onInkMuted}>{signed(row.gamesFor - row.gamesAgainst)}</td>}
                  <td className="py-3 pr-4 text-right text-[16px] font-bold tabular-nums" style={onInk}>{row.points}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Panel>
      <dl aria-label="What the columns mean" className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-[12.5px] leading-snug" style={onInkMuted}>
        {key.map(([short, meaning]) => (
          <div key={short} className="contents">
            <dt className="font-semibold uppercase" style={onInk}>{short}</dt>
            <dd>{meaning}</dd>
          </div>
        ))}
      </dl>
      <p className="text-[12.5px] leading-snug" style={onInkMuted}>{rulebook
        ? `Level on points? Ties won decide it, then the result between the two teams. Teams still level (they never met, or three or more) are marked “=” and a tie-breaker match decides.`
        : "Level on points? Ties won decide it, then matches won, then match points difference, then PD (games won minus games lost)."}</p>
    </div>
  );
}
