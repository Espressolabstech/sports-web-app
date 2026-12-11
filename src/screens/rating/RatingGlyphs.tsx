import { useId, type ReactNode } from "react";

// Presentation only: each level uses the same court, not a different symbol.
// Rallies show pace across the court; wall paths show the ball travelling to
// the glass and rebounding, with the same slow-and-hesitant to fast-and-sharp
// progression. Net skills add a player-position ring and distinct volley,
// overhead and out-of-court trajectories. Animation never touches scoring.
type GlyphPath = { duration: number; path: string; hesitant?: boolean; player?: [number, number]; still?: [number, number] };

const RALLIES: GlyphPath[] = [
  { duration: 8, path: "M18 36L21 30L20 31L23 27L22 28L25 19L26 20L28 13L26 20L25 19L22 28L23 27L20 31L21 30L18 36", hesitant: true },
  { duration: 6.4, path: "M18 36Q18 24 29 12Q30 25 18 36", hesitant: false },
  { duration: 4.6, path: "M18 36L29 12L30 36L18 12L18 36", hesitant: false },
  { duration: 3.2, path: "M16 37L32 11L31 37L17 11L16 37", hesitant: false },
  { duration: 2.1, path: "M16 37L32 11L17 33L31 15L32 37L16 11L16 37", hesitant: false },
];

// Wall paths live on the player's half: the ball runs to the back glass
// (y=44), rebounds off it, and — at higher levels — uses the side wall too.
const WALLS: GlyphPath[] = [
  // 1 — the ball reaches the glass but the return dies at the player's feet.
  { duration: 8, path: "M20 26Q23 35 24 43.5Q22.5 39 22.8 34", hesitant: true },
  // 2 — a slow, comfortable return off the back glass.
  { duration: 6.4, path: "M17 27Q22 37 26 43.5Q22 36 20.5 29", hesitant: false },
  // 3 — a clean return that carries back across the court.
  { duration: 4.6, path: "M15 25Q20 36 25 43.5Q29 33 30 22", hesitant: false },
  // 4 — back glass then side wall: the double-wall escape.
  { duration: 3.2, path: "M16 24Q21 35 25 43.5Q31 26 34.5 10Q27 14 19 21", hesitant: false },
  // 5.5 — glass and walls turned into a sharp, attacking ball.
  { duration: 2.1, path: "M14 23Q18 35 22 43.5Q29 24 34.5 10Q24 17 15 26", hesitant: false },
];

// The ring anchors the player: deep for the first answer, near the net for
// volleys, stepping back for overheads. The last smash leaves the side glass.
const NET: GlyphPath[] = [
  { duration: 8, path: "M18 12Q24 22 27 38L25 36L26 37Q23 29 20 25", hesitant: true, player: [27, 39], still: [27, 36] },
  { duration: 6.4, path: "M18 11L27 29L19 12L27 29L30 13L27 29", player: [27, 30.5], still: [27, 28] },
  { duration: 4.8, path: "M18 12Q19 20 28 33Q28 19 17 8", player: [28, 34.5], still: [26, 28] },
  { duration: 3.4, path: "M17 10Q23 19 28 32Q27 21 15 8M19 10Q22 19 28 32Q20 19 32 7", player: [28, 33.5], still: [21, 18] },
  { duration: 2.6, path: "M19 9Q20 19 27 31L16 12L35.5 7L44 3", player: [27, 32.5], still: [40, 5] },
];

// Tactical answers show the pair, not just ball speed: moving together,
// creating space with a lob, then choosing and repeating a target.
const TACTICS: GlyphPath[] = [
  { duration: 8, path: "M18 12L20 37L23 34L22 35Q23 28 24 16", hesitant: true, still: [20, 35] },
  { duration: 6.4, path: "M18 12L19 31L29 13L29 31L18 12", still: [24, 21] },
  { duration: 5.6, path: "M18 13L19 34Q12 20 18 6L29 30L18 13", still: [16, 9] },
  { duration: 4.8, path: "M18 11L19 29Q14 19 30 7L29 29L16 17L19 29L30 7", still: [30, 10] },
  { duration: 4.2, path: "M18 11L19 29Q14 18 30 7L29 29L30 15L19 29L30 7", still: [30, 13] },
];

function TacticalPositions({ level }: { level: number }) {
  const y = level === 1 ? 38 : level === 2 ? 33 : 29;
  return (
    <g stroke="currentColor" strokeWidth="0.8">
      <g opacity="0.25">
        <circle cx="18" cy="10" r="2" />
        <circle cx="30" cy="10" r="2" />
      </g>
      {level >= 3 && <circle cx={level === 3 ? 18 : 30} cy="10" r="3.6" strokeDasharray="1.2 1.8" opacity="0.45" />}
      <g className="rating-ball-motion">
        {[18, 30].map((x) => (
          <circle key={x} r="2.1" opacity={level === 1 && x === 30 ? 0.25 : 0.65}>
            <animateMotion path={level === 2 ? `M${x} 36L${x} 28L${x} 36` : `M${x} ${y}L${x + 1.5} ${y - 1}L${x} ${y}`} dur={level === 2 ? "6.4s" : "5.6s"} repeatCount="indefinite" />
          </circle>
        ))}
      </g>
      <g className="rating-ball-still" opacity="0.65">
        <circle cx="18" cy={y} r="2.1" />
        <circle cx="30" cy={y} r="2.1" />
      </g>
    </g>
  );
}

function SkillCourt({ rally, glass, tactics }: { rally: GlyphPath; glass?: boolean; tactics?: number }) {
  const gradientId = useId();
  if (!rally) return null;
  return (
    <svg viewBox="0 0 48 48" fill="none" className="rating-rally h-full w-full" aria-hidden="true">
      <defs>
        <linearGradient id={gradientId} x1="12" y1="4" x2="36" y2="44" gradientUnits="userSpaceOnUse">
          <stop className="rating-court-bright" />
          <stop offset="0.6" className="rating-court-muted" />
          <stop offset="1" className="rating-court-fade" />
        </linearGradient>
      </defs>
      <g stroke={`url(#${gradientId})`} strokeWidth="0.65" strokeLinecap="round">
        <rect x="12" y="4" width="24" height="40" rx="0.7" />
        <path d="M12 14H36M12 34H36M24 14V34" />
        <path d="M11 24H37" strokeWidth="1" />
        <path d="M13.5 5.5V9M34.5 5.5V9M13.5 39V42.5M34.5 39V42.5" opacity="0.4" />
      </g>
      {glass && <path d="M12.5 43.6H35.5" stroke="hsl(var(--event-on-ink) / 0.75)" strokeWidth="1.1" strokeLinecap="round" />}
      {tactics && <TacticalPositions level={tactics} />}
      {tactics && tactics >= 3 && <path d={rally.path} stroke="currentColor" strokeWidth="0.55" strokeDasharray="1 2" opacity="0.18" />}
      {rally.player && (
        <g stroke="currentColor">
          <path d="M12 24H36" strokeWidth="1" opacity="0.55" />
          <circle cx={rally.player[0]} cy={rally.player[1]} r="2.6" strokeWidth="0.8" opacity="0.55" />
          <circle cx={rally.player[0]} cy={rally.player[1]} r="0.7" fill="currentColor" stroke="none" opacity="0.65" />
        </g>
      )}
      <g className="rating-ball-motion" fill="currentColor">
        {[0.08, 0.15, 0.25, 0.4, 0.65, 1].map((opacity, index) => (
          <circle key={index} r={index === 5 ? 1.45 : 0.6 + index * 0.12} opacity={opacity}>
            <animateMotion
              path={rally.path}
              dur={`${rally.duration}s`}
              begin={`${-(rally.duration / 4) + (5 - index) * 0.045}s`}
              repeatCount="indefinite"
              calcMode="linear"
              keyPoints={rally.hesitant ? "0;0.18;0.18;0.32;0.3;0.5;0.65;0.65;0.85;1" : undefined}
              keyTimes={rally.hesitant ? "0;0.18;0.25;0.32;0.37;0.5;0.65;0.73;0.87;1" : undefined}
            />
          </circle>
        ))}
      </g>
      <g className="rating-ball-still" fill="currentColor">
        <circle cx={(rally.still?.[0] ?? 28) - 3} cy={(rally.still?.[1] ?? 16) + 6} r="0.65" opacity="0.2" />
        <circle cx={(rally.still?.[0] ?? 28) - 1.5} cy={(rally.still?.[1] ?? 16) + 3} r="0.9" opacity="0.45" />
        <circle cx={rally.still?.[0] ?? 28} cy={rally.still?.[1] ?? 16} r="1.45" />
      </g>
    </svg>
  );
}

const RALLY: Record<string, ReactNode> = {
  "1": <SkillCourt rally={RALLIES[0]} />,
  "2": <SkillCourt rally={RALLIES[1]} />,
  "3": <SkillCourt rally={RALLIES[2]} />,
  "4": <SkillCourt rally={RALLIES[3]} />,
  "5.5": <SkillCourt rally={RALLIES[4]} />,
};

const WALL: Record<string, ReactNode> = {
  "1": <SkillCourt rally={WALLS[0]} glass />,
  "2": <SkillCourt rally={WALLS[1]} glass />,
  "3": <SkillCourt rally={WALLS[2]} glass />,
  "4": <SkillCourt rally={WALLS[3]} glass />,
  "5.5": <SkillCourt rally={WALLS[4]} glass />,
};

export const QUESTION_GLYPHS: Partial<Record<string, Record<string, ReactNode>>> = {
  q3: RALLY,
  q4: WALL,
  q5: {
    "1": <SkillCourt rally={NET[0]} />,
    "2": <SkillCourt rally={NET[1]} />,
    "3": <SkillCourt rally={NET[2]} />,
    "4": <SkillCourt rally={NET[3]} />,
    "5.5": <SkillCourt rally={NET[4]} />,
  },
  q6: {
    "1": <SkillCourt rally={TACTICS[0]} tactics={1} />,
    "2": <SkillCourt rally={TACTICS[1]} tactics={2} />,
    "3": <SkillCourt rally={TACTICS[2]} tactics={3} />,
    "4": <SkillCourt rally={TACTICS[3]} tactics={4} />,
    "5.5": <SkillCourt rally={TACTICS[4]} tactics={5} />,
  },
};
