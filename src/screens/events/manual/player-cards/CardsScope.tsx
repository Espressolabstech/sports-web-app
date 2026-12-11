// Every player card sits inside this wrapper: it carries the card styles, the grid width and the Large sheet.
import { useCallback, useMemo, useState, type CSSProperties, type HTMLAttributes } from "react";
import type { RatingFormat, SportKey } from "./types";
import { CardsContext, type OpenTarget } from "./parts";
import { LargeSheet } from "./LargeSheet";
import "./player-cards.css";

type Props = HTMLAttributes<HTMLDivElement> & {
  /** Where a card has room for one token only: the number, or the short level. */
  ratingsAs?: RatingFormat;
  /** Content width of the grid, e.g. "358px". Defaults to a phone's content width. */
  w?: string;
  /** Tapping a smaller card opens Large as a sheet. */
  sheet?: boolean;
  /** Sports that get a rating slot on row cards, for single-sport events. Every sport when missing. */
  sports?: SportKey[];
};

export function CardsScope({ ratingsAs = "number", w, sheet = true, sports, className = "", style, children, ...rest }: Props) {
  const [target, setTarget] = useState<OpenTarget | null>(null);
  const close = useCallback(() => setTarget(null), []);
  const only = sports?.join();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const value = useMemo(() => ({ fmt: ratingsAs, open: sheet ? setTarget : undefined, only: sports }), [ratingsAs, sheet, only]);
  return (
    <div className={`pp-cards${ratingsAs === "abbr" ? " fmt-abbr" : ""}${className ? " " + className : ""}`} style={w ? ({ ...style, "--w": w } as CSSProperties) : style} {...rest}>
      <CardsContext.Provider value={value}>{children}</CardsContext.Provider>
      {sheet ? <LargeSheet target={target} fmt={ratingsAs} onClose={close} /> : null}
    </div>
  );
}
