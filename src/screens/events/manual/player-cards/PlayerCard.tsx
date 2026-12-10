// One entry point for every player card: name it Size · Content. Only the pairs in the design's "Content by size" table exist.
import type { CardEvent, CardPlayer, LotState, SportKey, StageState } from "./types";
import { RowContact, RowEntry, RowLot, RowPair, RowPlayer } from "./Row";
import { MiniFace, MiniLot } from "./Mini";
import { SquareFace, SquareLot, SquarePlayer, SquareRatings } from "./Square";
import { WideLot, WidePair, WidePlayer } from "./Wide";
import { Large } from "./Large";
import { StageLot } from "./Stage";

type Base = { player: CardPlayer; event?: CardEvent };

export type PlayerCardProps = Base & (
  | { size: "row"; variant: "contact" | "player"; tag?: string }
  | { size: "row"; variant: "entry" | "lot" }
  | { size: "row"; variant: "pair"; partner: CardPlayer }
  | { size: "mini"; variant: "face" }
  | { size: "mini"; variant: "lot"; state?: LotState }
  | { size: "square"; variant: "face" | "ratings" | "lot" }
  | { size: "square"; variant: "player"; picked?: boolean }
  | { size: "wide"; variant: "player" }
  | { size: "wide"; variant: "lot"; state?: LotState; annotations?: boolean }
  | { size: "wide"; variant: "pair"; partner: CardPlayer; sport?: SportKey }
  | { size: "large"; variant: "full" | "lot" }
  | { size: "stage"; variant: "lot"; state?: StageState }
);

export function PlayerCard(props: PlayerCardProps) {
  const { player, event } = props;
  const base = { player, event };
  switch (props.size) {
    case "row":
      if (props.variant === "contact") return <RowContact {...base} tag={props.tag} />;
      if (props.variant === "player") return <RowPlayer {...base} tag={props.tag} />;
      if (props.variant === "entry") return <RowEntry {...base} />;
      if (props.variant === "pair") return <RowPair {...base} partner={props.partner} />;
      return <RowLot {...base} />;
    case "mini":
      return props.variant === "lot" ? <MiniLot {...base} state={props.state} /> : <MiniFace {...base} />;
    case "square":
      if (props.variant === "face") return <SquareFace {...base} />;
      if (props.variant === "ratings") return <SquareRatings {...base} />;
      if (props.variant === "player") return <SquarePlayer {...base} picked={props.picked} />;
      return <SquareLot {...base} />;
    case "wide":
      if (props.variant === "player") return <WidePlayer {...base} />;
      if (props.variant === "pair") return <WidePair {...base} partner={props.partner} sport={props.sport} />;
      return <WideLot {...base} state={props.state} annotations={props.annotations} />;
    case "large":
      return <Large {...base} lot={props.variant === "lot"} />;
    case "stage":
      return <StageLot {...base} state={props.state} />;
  }
}
