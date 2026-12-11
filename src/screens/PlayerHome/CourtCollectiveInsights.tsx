import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { HomeShell } from "../../components/home-shell/HomeShell";
import { prefersReducedMotion } from "./motion";
import { PointsChart, RANK_COLORS, OTHER_COLOR } from "./PointsChart";
import type { EventInsights } from "./insights-types";
import { courtCollective } from "./court-collective-data";

const pct = (n: number, of: number) => `${(n / of) * 100}%`;

/** One completed event's insights page; every number comes from the data file. */
export function InsightsView({ data }: { data: EventInsights }) {
  // Bars start empty and fill once when the page opens (full straight away with reduced motion).
  const [grown, setGrown] = useState(prefersReducedMotion);
  useEffect(() => { const id = requestAnimationFrame(() => setGrown(true)); return () => cancelAnimationFrame(id); }, []);

  const rounds = data.teams[0].rounds.length;
  const table = [...data.teams].sort((a, b) => b.rounds[rounds - 1] - a.rounds[rounds - 1]);
  const funnelMax = Math.max(...data.funnel.rows.map((r) => r.value));
  const { winner, loser } = data.final;

  return (
    <HomeShell back>
      <main className="pp-wrap" style={{ paddingTop: 32, paddingBottom: 120 }}>
        <div className="pp-stack" style={{ gap: 10, marginBottom: 28 }}>
          <p className="pp-label">Insights by PlayPass</p>
          <h1 className="pp-title">{data.title}</h1>
          <p className="pp-text">{data.headLine}</p>
        </div>

        <div className="pp-bento">
          <section className="pp-glass wide pp-league">
            <div>
              <p className="pp-label">The league</p>
              <h3 className="pp-h3" style={{ marginTop: 8 }}>{data.league.title}</h3>
              <div className="pp-table" role="table">
                <div className="pp-tr hd" role="row"><span>#</span><span>Team</span><span className="num">Won</span><span className="num">Pts</span></div>
                {table.map((t, i) => (
                  <div key={t.name}>
                    {i === data.cut && <div className="pp-cut" />}
                    <div className={`pp-tr${t.name === data.champion ? " champ" : ""}`} role="row">
                      <span className="rk">{i + 1}</span>
                      <span className="tm">{t.name}{t.name === data.champion && <span className="pp-tag">CHAMPIONS</span>}</span>
                      <span className="num">{t.won}</span>
                      <span className="num pts">{t.rounds[rounds - 1]}</span>
                    </div>
                  </div>
                ))}
              </div>
              <p className="pp-small" style={{ marginTop: 12 }}>{data.league.tableNote}</p>
            </div>
            <div className="pp-league-chart" style={{ marginTop: 28 }}>
              <h4 className="pp-sub" style={{ margin: "0 0 12px" }}>Points after each round</h4>
              <div className="pp-chartbox"><PointsChart teams={data.teams} mode="once" /></div>
              <div className="pp-legend">
                {table.slice(0, 4).map((t, i) => <span key={t.name}><i style={{ background: RANK_COLORS[i] }} />{t.legend} <b>{t.rounds[rounds - 1]}</b></span>)}
                <span><i style={{ background: OTHER_COLOR }} />Other {table.length - 4} teams</span>
              </div>
              <p className="pp-small" style={{ marginTop: 12 }}>{data.league.chartNote}</p>
            </div>
          </section>

          <section className="pp-glass">
            <p className="pp-label">Sign-ups to squads</p>
            <h3 className="pp-h3" style={{ marginTop: 8 }}>{data.funnel.title}</h3>
            <div className="pp-stack" style={{ gap: 14, marginTop: 20 }}>
              {data.funnel.rows.map((r) => (
                <div key={r.label} className="pp-bar-row">
                  <div className="top"><span>{r.label}</span><b>{r.value}</b></div>
                  <div className="pp-track"><div className={`pp-fill${r.highlight ? " lime" : ""}`} style={{ width: grown ? pct(r.value, funnelMax) : 0 }} /></div>
                </div>
              ))}
            </div>
            <p className="pp-small" style={{ marginTop: 16 }}>{data.funnel.note}</p>
          </section>

          <section className="pp-glass">
            <p className="pp-label">The final</p>
            <h3 className="pp-h3" style={{ marginTop: 8 }}>{data.final.title}</h3>
            <div className="pp-final" style={{ marginTop: 20 }}>
              <div className="w"><span>{winner.name}</span><b>{winner.score}</b></div>
              <div className="l"><span>{loser.name}</span><b>{loser.score}</b></div>
            </div>
            <div className="pp-stack" style={{ gap: 12, marginTop: 20 }}>
              {data.final.splits.map((s) => (
                <div key={s.label} className="pp-bar-row">
                  <div className="top"><span>{s.label}</span></div>
                  <div className="pp-split">
                    <span>{s.bonus ? `+${s.winner}` : s.winner}</span>
                    <div className="pp-track">
                      <div className={`pp-fill${s.loser ? " flat-r" : ""}`} style={{ width: pct(s.winner, s.winner + (s.loser ?? 0)) }} />
                      {!!s.loser && <div className="pp-fill dim flat-l" style={{ width: pct(s.loser, s.winner + s.loser) }} />}
                    </div>
                    <span className="r">{s.loser ?? ""}</span>
                  </div>
                </div>
              ))}
            </div>
            <p className="pp-small" style={{ marginTop: 16 }}>{data.final.note}</p>
          </section>

          <section className="pp-glass">
            <p className="pp-label">Games</p>
            <h3 className="pp-h3" style={{ marginTop: 8 }}>{data.games.title}</h3>
            <p className="pp-big" style={{ marginTop: 20 }}>{data.games.total}</p>
            <div className="pp-track" style={{ marginTop: 16 }}>
              <div className="pp-fill flat-r" style={{ width: pct(data.games.split[0].value, data.games.total) }} />
              <div className="pp-fill teal flat-l" style={{ width: pct(data.games.split[1].value, data.games.total) }} />
            </div>
            <div className="pp-legend">
              <span><i style={{ background: "rgb(255 255 255 / .8)" }} /><b>{data.games.split[0].value}</b> {data.games.split[0].label}</span>
              <span><i style={{ background: "hsl(178 62% 50%)" }} /><b>{data.games.split[1].value}</b> {data.games.split[1].label}</span>
            </div>
            <div className="pp-chips" style={{ marginTop: 20 }}>
              {data.games.chips.map((c) => <span key={c} className="pp-pill">{c}</span>)}
            </div>
          </section>

          <section className="pp-glass">
            <p className="pp-label">Records</p>
            <div style={{ marginTop: 16 }}>
              {data.records.map((r) => (
                <div key={r.score} className="pp-rec">
                  <div className="pp-row-between" style={{ alignItems: "baseline" }}><span className="sc">{r.score}</span><span className="who">{r.who}</span></div>
                  <p className="pp-desc" style={{ marginTop: 8 }}>{r.text}</p>
                  <div className="pp-sq" aria-hidden="true">
                    {Array.from({ length: r.filled }, (_, i) => <i key={i} />)}
                    {Array.from({ length: r.empty }, (_, i) => <i key={`e${i}`} className="e" />)}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        <div className="pp-actions" style={{ marginTop: 32 }}>
          <a className="pp-btn ghost" href={data.scoresUrl} target="_blank" rel="noopener noreferrer">See every score</a>
          <Link className="pp-btn white" to="/#org">Run an event like this</Link>
        </div>
        <p className="pp-small" style={{ marginTop: 20, textAlign: "center" }}>Live scoring and insights by PlayPass</p>
      </main>
    </HomeShell>
  );
}

export default function CourtCollectiveInsights() {
  return <InsightsView data={courtCollective} />;
}
