// Mini: quarter width, square. Translated from miniLot and miniFace in the design file.
import type { CardEvent, CardPlayer, LotState } from "./types";
import { Face, NameLines, cssVars, useOpen } from "./parts";

type P = { player: CardPlayer; event?: CardEvent };

/** Mini · Lot: the number and the full name. The tile itself shows the state. */
export function MiniLot({ player, event = {}, state }: P & { state?: LotState }) {
  const T = event.soldTeam;
  return (
    <div className={`mini card ${state === "unsold" ? "" : "glass"} s-${state || "ready"}`} style={T ? cssVars({ "--team": T.colour }) : undefined} {...useOpen(player, event, "lot")}>
      <b className="n mnum">{event.auctionNo}</b>
      <b className="mname nm"><NameLines name={player.name} /></b>
    </div>
  );
}

export function MiniFace({ player, event }: P) {
  return (
    <div className="mini card fc glass" {...useOpen(player, event)}>
      <Face player={player} cls="fill top" />
      <div className="scrim" />
      <b className="mfn nm"><NameLines name={player.name} /></b>
    </div>
  );
}
