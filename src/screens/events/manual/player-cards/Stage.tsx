// Stage: the 16:9 big screen. Everything scales with the screen. Translated from stage in the design file. No ticks here.
import type { CardEvent, CardPlayer, StageState } from "./types";
import { rupee, sportsOf } from "./helpers";
import { Face, NameLines, cssVars, nameSize, useFmt } from "./parts";

export function StageLot({ player, event = {}, state = "block" }: { player: CardPlayer; event?: CardEvent; state?: StageState }) {
  const T = event.soldTeam;
  const s = sportsOf(player, useFmt());
  return (
    <div className="stw">
      <div className={`stage st-${state}`} style={T ? cssVars({ "--team": T.colour }) : undefined}>
        <div className="stf"><Face player={player} cls="fill" /><div className="scrimR" /><b className="stno n">{`#${event.auctionNo}`}</b></div>
        <div className="stb">
          <div className="stey">
            {event.category ? <span className="stcat">{`Category ${event.category}`}</span> : null}
            {typeof event.basePrice === "number" ? <span>{`Base ${rupee(event.basePrice)}`}</span> : null}
          </div>
          <b className="stn nm" style={nameSize(player.name)}><NameLines name={player.name} /></b>
          <div className="sts">
            {s.length ? (
              s.map((x) => (
                <div key={x.k}><span className="stsn">{x.name}</span><b className={`n ${x.isAbbr ? "ab" : ""}`}>{x.tok}</b><span className="stsl">{x.isAbbr ? "" : x.ab}</span></div>
              ))
            ) : (
              <div><span className="stsn">Not rated yet</span></div>
            )}
          </div>
          <div className="sband">
            {state === "block" ? <><i className="pulse" /><b>On the block</b><span className="sbr">Bidding open</span></> : null}
            {state === "sold" ? <><b className="sbig n">SOLD</b><span>{T?.name}</span>{typeof event.soldPrice === "number" ? <b className="sbig n sbr">{rupee(event.soldPrice)}</b> : null}</> : null}
            {state === "unsold" ? <><b className="sbig n">UNSOLD</b><span>Back for the re-auction</span></> : null}
          </div>
        </div>
        <i className="logo stlogo" />
      </div>
    </div>
  );
}
