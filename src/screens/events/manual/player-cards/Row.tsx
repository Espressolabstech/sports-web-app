// Row: full width, 64 high. Translated from rowContact, rowPlayer, entry, rowLot and rowPair in the design file.
import type { CardEvent, CardPlayer } from "./types";
import { PAY, SPORTS, rupee, shortName, splitDate, sportsOf } from "./helpers";
import { Chevron, Face, Inline, LevelLines, Token, useFmt, useOpen } from "./parts";

type P = { player: CardPlayer; event?: CardEvent };

export function RowContact({ player, event, tag }: P & { tag?: string }) {
  return (
    <div className="row card glass" {...useOpen(player, event)}>
      <Face player={player} cls="av" />
      <div className="rm"><b className="rn">{player.name}</b><span className="rs">{player.mobile || ""}</span></div>
      {tag ? <span className="pill gl">{tag}</span> : null}
    </div>
  );
}

export function RowPlayer({ player, event, tag }: P & { tag?: string }) {
  return (
    <div className="row card glass" {...useOpen(player, event)}>
      <Face player={player} cls="av" />
      <div className="rm"><b className="rn">{player.name}</b><span className="rs"><Inline player={player} /></span></div>
      {tag ? <span className="pill gl">{tag}</span> : <Chevron />}
    </div>
  );
}

/** Row · Entry: the organiser's registration row. It grows with the width of the list it sits in. */
export function RowEntry({ player, event = {} }: P) {
  const [cls, label] = PAY[event.payment || "paid"];
  const [day, year] = splitDate(event.registered);
  return (
    <div className="en card" {...useOpen(player, event, "entry")}>
      <div className="en-p">
        <Face player={player} cls="av" />
        <div className="rm">
          <b className="rn">{player.name}</b>
          <span className="rs">
            <span className="en-mob">{player.mobile || ""}</span>
            <span className="en-mail">{[player.email, player.gender].filter(Boolean).join(" · ")}</span>
          </span>
        </div>
      </div>
      <div className="en-l"><LevelLines player={player} /></div>
      <div className="en-m">{player.mobile || ""}</div>
      <div className="en-pay"><span className={`pill ${cls}`}>{label}</span></div>
      <div className="en-d">{day}<small>{year}</small></div>
      <Chevron />
    </div>
  );
}

export function RowLot({ player, event = {} }: P) {
  const T = event.soldTeam;
  return (
    <div className="row card glass has-lead" {...useOpen(player, event, "lot")}>
      <b className="lead n">{event.auctionNo}</b>
      <Face player={player} cls="av" />
      <div className="rm"><b className="rn">{player.name}</b><span className="rs"><Inline player={player} /></span></div>
      <div className="rv">
        {typeof event.soldPrice === "number" ? <b>{rupee(event.soldPrice)}</b> : null}
        {T ? <span style={{ color: `hsl(${T.colour})` }}>{T.name}</span> : null}
      </div>
    </div>
  );
}

/** Row · Pair: two players, one entry. A first name always comes with the last initial. */
export function RowPair({ player: a, partner: b, event }: P & { partner: CardPlayer }) {
  const fmt = useFmt();
  const d = SPORTS.find((s) => a.sports?.[s.k] || b.sports?.[s.k]);
  const tokOf = (p: CardPlayer) => {
    const x = d && sportsOf(p, fmt).find((y) => y.k === d.k);
    return x ? <Token x={x} /> : <b className="n">–</b>;
  };
  const pay = event?.payment ? PAY[event.payment] : null;
  return (
    <div className="row card glass" {...useOpen(a, event)}>
      <div className="pav"><Face player={a} cls="av" /><Face player={b} cls="av" /></div>
      <div className="rm">
        <b className="rn">{`${shortName(a.name)} & ${shortName(b.name)}`}</b>
        <span className="rs">
          {d ? (
            <span className="ri"><i className="sc">{d.code}</i>{tokOf(a)}<span style={{ opacity: 0.5 }}>+</span>{tokOf(b)}</span>
          ) : (
            <span className="none">Not rated yet</span>
          )}
        </span>
      </div>
      {pay ? <span className={`pill ${pay[0]}`} style={{ width: 64 }}>{pay[1]}</span> : null}
    </div>
  );
}
