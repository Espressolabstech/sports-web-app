// Large: full width, 5:7. Opens from any smaller card. Translated from lg in the design file.
import type { CardEvent, CardPlayer } from "./types";
import { largeFooter, sportsOf } from "./helpers";
import { Face, NameLines, Tick, nameSize, useFmt, useOpen } from "./parts";
import { useTilt } from "./use-tilt";

export function Large({ player, event = {}, lot = false }: { player: CardPlayer; event?: CardEvent; lot?: boolean }) {
  useTilt();
  const s = sportsOf(player, useFmt());
  const foot = largeFooter(player, event, lot);
  return (
    <div className="lg card glass" data-tilt="" {...useOpen(player, event, lot ? "lot" : "")}>
      <div className="lgf">
        <Face player={player} cls="fill top" />
        <div className="scrim" />
        {lot ? <><span className="chip big n">{`#${event.auctionNo}`}</span><span className="chip cat">{`Category ${event.category}`}</span></> : null}
        <div className="lgid">
          <b className="lgn nm" style={nameSize(player.name)}><NameLines name={player.name} /></b>
          <span className="lgfa">{[player.city, player.age, player.gender].filter(Boolean).join(" · ")}</span>
        </div>
      </div>
      <div className={`lgs ${s.length === 1 ? "one" : ""} ${s.length ? "" : "zero"}`}>
        {s.length ? (
          s.map((x) => (
            <div className="lsr" key={x.k}>
              <span className="eyb">{x.name}</span>
              {/* The big number carries no tick; the line under it does. */}
              <b className={`n ${x.isAbbr ? "ab" : ""}`}>{x.tok}</b>
              <span className="lsl">{x.isAbbr ? "" : x.ab}</span>
              <span className="lst"><Tick t={x.t} />{x.src}</span>
            </div>
          ))
        ) : (
          <div className="none" style={{ fontSize: 15 }}>Not rated yet<br /><span style={{ fontSize: 13, fontWeight: 500 }}>Ratings show here once added.</span></div>
        )}
      </div>
      <div className="lgft">
        <span className="lgfo">{foot.dupr ? <>{`${foot.lead}${foot.lead ? " · " : ""}DUPR `}<b>{foot.dupr}</b></> : foot.lead}</span>
        <i className="logo" />
      </div>
      <div className="sheen" />
    </div>
  );
}
