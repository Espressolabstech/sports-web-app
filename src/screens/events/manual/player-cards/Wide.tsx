// Wide: full width, square height. Translated from wdPlayer, wdLot and wdPair in the design file.
import type { CardEvent, CardPlayer, LotState, SportKey } from "./types";
import { facts, longest, rupee, sportsOf } from "./helpers";
import { Blocks, Face, NameLines, Token, cssVars, nameSize, useFmt, useOpen } from "./parts";

type P = { player: CardPlayer; event?: CardEvent };

export function WidePlayer({ player, event }: P) {
  return (
    <div className="wd card glass" {...useOpen(player, event)}>
      <div className="wfw"><Face player={player} cls="fill" /></div>
      <div className="wdb">
        <span className="eyb">{facts(player)}</span>
        <b className="wdn nm" style={nameSize(player.name)}><NameLines name={player.name} /></b>
        <div className="wdr"><Blocks player={player} label="name" /></div>
      </div>
    </div>
  );
}

/** annotations: the numbered markers the design file uses to explain the layers. Not for real screens. */
export function WideLot({ player, event = {}, state, annotations: a }: P & { state?: LotState; annotations?: boolean }) {
  const slot = [event.category ? `Cat ${event.category}` : "", typeof event.basePrice === "number" ? `Base ${rupee(event.basePrice)}` : ""].filter(Boolean).join(" · ");
  return (
    <div className="wd card glass" {...useOpen(player, event, "lot")}>
      <div className="wfw">
        <Face player={player} cls="fill" />
        <div className="scrim" />
        <span className="chip big n">{`#${event.auctionNo}`}</span>
        {state === "block" ? (
          <span className="pill lime stp"><i className="pulse" />On the block</span>
        ) : (
          <span className="pill gl stp" style={{ background: "hsl(var(--ink)/.6)" }}>Ready</span>
        )}
        {a ? <><i className="cn" style={{ right: 10, bottom: 12 }}>1</i><i className="cn" style={{ left: 84, top: 17 }}>4</i></> : null}
      </div>
      <div className="wdb" style={{ position: "relative" }}>
        <span className="eyb">{slot}</span>
        <b className="wdn nm" style={nameSize(player.name)}><NameLines name={player.name} /></b>
        {a ? <><i className="cn" style={{ left: -10, top: 40 }}>2</i><i className="cn" style={{ left: -10, bottom: 46 }}>3</i></> : null}
        <div className="wdr"><Blocks player={player} label="name" /></div>
      </div>
    </div>
  );
}

/** Wide · Pair: two equal halves, the event's sport only. Both names use the same size. */
export function WidePair({ player: a, partner: b, event, sport = "pb" }: P & { partner: CardPlayer; sport?: SportKey }) {
  const fmt = useFmt();
  const L = Math.max(longest(a.name), longest(b.name));
  const half = (p: CardPlayer) => {
    const s = sportsOf(p, fmt).find((x) => x.k === sport);
    return (
      <div className="ph">
        <Face player={p} cls="av m" />
        <b className="phn nm" style={cssVars({ "--L": L })}><NameLines name={p.name} /></b>
        {s ? (
          <span className="ri" style={{ fontSize: 12 }}><i className="sc">{s.code}</i><Token x={s} cls="pt" /></span>
        ) : (
          <span className="none" style={{ fontSize: 12 }}>Not rated yet</span>
        )}
      </div>
    );
  };
  return (
    <div className="wd card glass pair" {...useOpen(a, event)}>
      {half(a)}
      <span className="amp"><b>&amp;</b></span>
      {half(b)}
    </div>
  );
}
