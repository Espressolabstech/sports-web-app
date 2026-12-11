import { useEffect, useRef, useState } from "react";
import type { InsightsTeam } from "./insights-types";
import { prefersReducedMotion } from "./motion";

/** Line colours for final places 1–4; everyone else shares OTHER. */
export const RANK_COLORS = ["hsl(74 92% 55%)", "hsl(178 62% 50%)", "hsl(8 78% 64%)", "hsl(215 85% 68%)"];
export const OTHER_COLOR = "rgb(255 255 255 / .25)";

const W = 320, H = 176, L = 26, R = 304, T = 18, B = 150;
const ROUND_MS = 1300, HOLD_MS = 3200, FADE_MS = 450;
const AXIS = { fill: "hsl(220 6% 68%)", fontSize: 9.5, fontWeight: 600, fontFamily: "Inter, sans-serif" };
const ease = (f: number) => (f < 0.5 ? 2 * f * f : 1 - Math.pow(-2 * f + 2, 2) / 2);

/** Cumulative points after each round. "loop" replays while on screen; "once" plays and stays. */
export function PointsChart({ teams, mode, onRound }: { teams: InsightsTeam[]; mode: "loop" | "once"; onRound?: (round: number) => void }) {
  const rounds = teams[0].rounds.length;
  const ref = useRef<SVGSVGElement>(null);
  const [p, setP] = useState(() => (prefersReducedMotion() ? rounds : 0.001));
  const [faded, setFaded] = useState(false);

  useEffect(() => {
    if (prefersReducedMotion() || !ref.current) return;
    const total = rounds * ROUND_MS;
    let raf = 0, last: number | null = null, t = 0, visible = false, done = false;
    const tick = (now: number) => {
      raf = 0;
      if (!visible || done) { last = null; return; }
      t += last == null ? 0 : Math.min(now - last, 100);
      last = now;
      if (t <= total) { setFaded(false); setP(Math.max(0.001, (t / total) * rounds)); }
      else if (mode === "once") { setP(rounds); done = true; return; }
      else if (t <= total + HOLD_MS) setP(rounds);
      else if (t <= total + HOLD_MS + FADE_MS) setFaded(true);
      else { t = 0; setP(0.001); }
      raf = requestAnimationFrame(tick);
    };
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !raf && !done) raf = requestAnimationFrame(tick);
    }, { threshold: 0.4 });
    io.observe(ref.current);
    return () => { io.disconnect(); cancelAnimationFrame(raf); };
  }, [mode, rounds]);

  const round = Math.min(rounds, Math.max(1, Math.ceil(p)));
  useEffect(() => { onRound?.(round); }, [round, onRound]);

  const max = Math.ceil(Math.max(...teams.map((t) => t.rounds[rounds - 1])) / 100) * 100;
  const x = (i: number) => L + (i * (R - L)) / rounds;
  const y = (v: number) => B - (v / max) * (B - T);
  const order = [...teams].sort((a, b) => b.rounds[rounds - 1] - a.rounds[rounds - 1]);
  // Each round eases in and out, so the lines surge and settle as the rounds are played.
  const at = (t: InsightsTeam) => {
    const s = [0, ...t.rounds], i = Math.min(Math.floor(p), rounds - 1);
    return s[i] + (s[i + 1] - s[i]) * ease(Math.min(1, p - i));
  };
  const path = (t: InsightsTeam) => {
    const s = [0, ...t.rounds], whole = Math.min(Math.floor(p), rounds);
    const pts = Array.from({ length: whole + 1 }, (_, i) => `${x(i)},${y(s[i])}`);
    if (p < rounds) pts.push(`${x(p)},${y(at(t))}`);
    return pts.join(" ");
  };
  const leader = order.reduce((best, t) => (at(t) > at(best) + 0.01 ? t : best), order[0]);
  const rank = (t: InsightsTeam) => order.indexOf(t);
  const colorOf = (t: InsightsTeam) => RANK_COLORS[rank(t)];
  // Grey lines first, then the coloured top four (1st on top), then whoever leads right now.
  const drawOrder = [...order].reverse().filter((t) => t !== leader).concat(leader);
  const lx = x(p), right = lx > 150;

  return (
    <svg ref={ref} className="pp-chart" viewBox={`0 0 ${W} ${H}`} style={{ opacity: faded ? 0 : 1 }} role="img"
      aria-label={`Chart of league points for all ${teams.length} teams, round by round. The top four teams are in colour. ${order[0].name} finished top on ${order[0].rounds[rounds - 1]}.`}>
      {[0, 1, 2, 3, 4].map((i) => (max / 4) * i).map((v) => (
        <g key={v}>
          <line x1={L} x2={R} y1={y(v)} y2={y(v)} stroke="rgb(255 255 255 / .07)" strokeWidth="1" />
          <text x={L - 5} y={y(v) + 3} textAnchor="end" {...AXIS}>{v}</text>
        </g>
      ))}
      {Array.from({ length: rounds }, (_, i) => i + 1).map((i) => (
        <text key={i} x={x(i)} y={B + 15} textAnchor="middle" {...AXIS}>R{i}</text>
      ))}
      {drawOrder.map((t) => {
        const top = rank(t) < RANK_COLORS.length, lead = t === leader;
        return (
          <g key={t.name}>
            <polyline points={path(t)} fill="none" stroke={colorOf(t) ?? "rgb(255 255 255 / .2)"} strokeWidth={lead ? 3.2 : top ? 2.3 : 1.5} strokeLinecap="round" strokeLinejoin="round" />
            <circle cx={lx} cy={y(at(t))} r={lead ? 4 : top ? 3 : 2.2} fill={colorOf(t) ?? "rgb(255 255 255 / .45)"} />
          </g>
        );
      })}
      <text x={right ? lx - 6 : lx + 6} y={Math.max(10, y(at(leader)) - 9)} textAnchor={right ? "end" : "start"} fontSize="11" fontWeight="700" fontFamily="Inter, sans-serif" fill={colorOf(leader) ?? "#fff"}>
        {leader.short} <tspan fill="#fff">{Math.round(at(leader))}</tspan>
      </text>
    </svg>
  );
}
