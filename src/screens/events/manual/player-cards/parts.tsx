// The small pieces every card is built from. Markup and class names follow playpass-player-cards.html exactly.
import { Fragment, createContext, useContext, useState, type CSSProperties, type KeyboardEvent, type MouseEvent } from "react";
import type { CardEvent, CardPlayer, RatingFormat, SportKey } from "./types";
import { SPORTS, TRUST, hue, initials, lines, longest, sportsOf, type SportView, type Tick as TickKind } from "./helpers";

export type OpenContext = "" | "lot" | "entry";
export type OpenTarget = { player: CardPlayer; event?: CardEvent; ctx: OpenContext; el: HTMLElement };
/** only: the sports that get a rating slot; every sport when missing. */
export const CardsContext = createContext<{ fmt: RatingFormat; open?: (t: OpenTarget) => void; only?: SportKey[] }>({ fmt: "number" });
export const useFmt = () => useContext(CardsContext).fmt;

/** Tap any card: Large opens as a sheet. Same attributes as the design file's cards. */
export function useOpen(player: CardPlayer, event?: CardEvent, ctx: OpenContext = "") {
  const { open } = useContext(CardsContext);
  return {
    "data-p": player.id,
    "data-ctx": ctx,
    role: "button",
    tabIndex: 0,
    "aria-label": `Open ${player.name}`,
    onClick: open ? (e: MouseEvent<HTMLElement>) => open({ player, event, ctx, el: e.currentTarget }) : undefined,
    onKeyDown: open
      ? (e: KeyboardEvent<HTMLElement>) => {
          if ((e.key === "Enter" || e.key === " ") && e.target === e.currentTarget) {
            e.preventDefault();
            open({ player, event, ctx, el: e.currentTarget });
          }
        }
      : undefined,
  };
}

export const cssVars = (v: Record<string, string | number>) => v as CSSProperties;
export const nameSize = (name: string) => cssVars({ "--L": longest(name) });

const TICK1 = (
  <svg viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M1.6 6.7l3 2.8 5.8-6.8" /></svg>
);
const TICK2 = (
  <svg viewBox="0 0 16 12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M1.2 6.7l3 2.8 5.8-6.8M7.4 8.3l1.3 1.2 5.8-6.8" /></svg>
);
export const Chevron = () => (
  <svg className="chev" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M8 5l5 5-5 5" /></svg>
);
const Court = () => (
  <svg viewBox="0 0 200 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><g fill="none" stroke="currentColor" strokeWidth="1.2" transform="rotate(-14 100 100)"><rect x="35" y="-30" width="130" height="260" /><path d="M35 100h130M100 30v140M35 30h130M35 170h130" /></g></svg>
);

/** Rating strength: grey ✓ self-rated · blue ✓ one or two hosts · blue ✓✓ three or more. */
export const Tick = ({ t }: { t: TickKind }) => (
  <i className={`tm ${t}`} title={TRUST[t]} aria-label={TRUST[t]}>{t === "h" ? TICK2 : TICK1}</i>
);

/** A rating token with its mark attached. The mark is sized to the token's own text. */
export const Token = ({ x, cls = "" }: { x: SportView; cls?: string }) => (
  <b className={`n ${x.isAbbr ? "ab" : ""} ${cls}`}>{x.tok}<Tick t={x.t} /></b>
);

/** First name on one line, the rest on the next. */
export const NameLines = ({ name }: { name: string }) => {
  const [f, r] = lines(name);
  return <><span>{f}</span>{r ? <span>{r}</span> : null}</>;
};

/** The photo, or court art with initials when there is no photo or it fails to load. Never a grey circle. */
export function Face({ player, cls = "" }: { player: CardPlayer; cls?: string }) {
  const [failed, setFailed] = useState<string | null>(null);
  const show = player.photo && failed !== player.photo;
  return (
    <div className={`face ${cls}`} style={cssVars({ "--h": hue(player.name) })}>
      <Court />
      <b className="ini">{initials(player.name)}</b>
      {show ? <img src={player.photo!} alt="" loading="lazy" onError={() => setFailed(player.photo!)} /> : null}
    </div>
  );
}

/** Ratings on one line: PD 4.0 | PB 3.5 */
export function Inline({ player }: { player: CardPlayer }) {
  const s = sportsOf(player, useFmt());
  if (!s.length) return <span className="none">Not rated yet</span>;
  return (
    <>
      {s.map((x, i) => (
        <Fragment key={x.k}>
          {i > 0 ? <span className="sep" /> : null}
          <span className="ri"><i className="sc">{x.code}</i><Token x={x} /></span>
        </Fragment>
      ))}
    </>
  );
}

/** Ratings as blocks: sport, big token, short level. */
export function Blocks({ player, label = "code" }: { player: CardPlayer; label?: "code" | "name" }) {
  const s = sportsOf(player, useFmt());
  if (!s.length) return <div className="sr"><span className="none" style={{ fontSize: 13 }}>Not rated yet</span></div>;
  return (
    <>
      {s.map((x) => (
        <div className="sr" key={x.k}>
          <span className="sre"><i className="sc">{label === "name" ? x.name.toUpperCase() : x.code}</i></span>
          <Token x={x} />
          <span className="srl">{x.isAbbr ? "" : x.ab}</span>
        </div>
      ))}
    </>
  );
}

/** Stacked rating lines with fixed slots: code · token · mark · level. A sport they don't play is faded. */
export function LevelLines({ player }: { player: CardPlayer }) {
  const s = sportsOf(player, useFmt());
  const { only } = useContext(CardsContext);
  return (
    <>
      {SPORTS.filter((d) => !only || only.includes(d.k)).map((d) => {
        const x = s.find((y) => y.k === d.k);
        return x ? (
          <span className="rl" key={d.k}><i className="sc">{x.code}</i><Token x={x} /><span className="lvn">{x.isAbbr ? "" : x.ab}</span></span>
        ) : (
          <span className="rl off" key={d.k}><i className="sc">{d.code}</i><b className="n">–</b><span className="lvn" /></span>
        );
      })}
    </>
  );
}
