// Square: half width, square. Translated from sqFace, sqPlayer, sqRatings and sqLot in the design file.
import type { CardEvent, CardPlayer } from "./types";
import { rupee, sportsOf } from "./helpers";
import { Blocks, Face, Inline, NameLines, nameSize, useFmt, useOpen } from "./parts";

type P = { player: CardPlayer; event?: CardEvent };

export function SquareFace({ player, event }: P) {
  return (
    <div className="sq card glass" {...useOpen(player, event)}>
      <Face player={player} cls="fill top" />
      <div className="scrim" />
      <div className="sqb"><b className="sqn nm" style={nameSize(player.name)}><NameLines name={player.name} /></b></div>
    </div>
  );
}

export function SquarePlayer({ player, event, picked }: P & { picked?: boolean }) {
  return (
    <div className={`sq card glass ${picked ? "s-block" : ""}`} {...useOpen(player, event)}>
      <Face player={player} cls="fill top" />
      <div className="scrim" />
      {picked ? <span className="pill lime picked">Picked</span> : null}
      <div className="sqb">
        <b className="sqn nm" style={nameSize(player.name)}><NameLines name={player.name} /></b>
        <span className="sqr"><Inline player={player} /></span>
      </div>
    </div>
  );
}

export function SquareRatings({ player, event }: P) {
  const s = sportsOf(player, useFmt());
  return (
    <div className="sq card glass sqR" {...useOpen(player, event)}>
      <div className="sqt"><Face player={player} cls="av s" /><b className="sqn2 nm" style={nameSize(player.name)}><NameLines name={player.name} /></b></div>
      <div className={`sqs ${s.length <= 1 ? "one" : ""}`}><Blocks player={player} /></div>
    </div>
  );
}

export function SquareLot({ player, event = {} }: P) {
  return (
    <div className="sq card glass sqL" {...useOpen(player, event, "lot")}>
      <div className="sqt2"><span className="chip n">{`#${event.auctionNo}`}</span>{player.gender ? <i className="g">{player.gender[0]}</i> : null}</div>
      <div className="sqid"><Face player={player} cls="av s" /><b className="sqn2 nm" style={nameSize(player.name)}><NameLines name={player.name} /></b></div>
      <span className="sqr"><Inline player={player} /></span>
      <div className="sqf">
        {event.category ? <span className="pill gl">{`Cat ${event.category}`}</span> : null}
        {typeof event.basePrice === "number" ? <b>{rupee(event.basePrice)}</b> : null}
      </div>
    </div>
  );
}
