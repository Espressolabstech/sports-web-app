// Tap any card: Large opens as a sheet. Same markup, focus handling and closing rules as the design file.
import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import type { RatingFormat } from "./types";
import { PAY } from "./helpers";
import { CardsContext, type OpenTarget } from "./parts";
import { Large } from "./Large";

function EntryDetails({ target }: { target: OpenTarget }) {
  const p = target.player, r = target.event || {};
  return (
    <div className="entd glass">
      <div><span>Mobile</span><b>{p.mobile || ""}</b></div>
      <div><span>Email</span><b>{p.email || ""}</b></div>
      <div><span>Payment</span><b>{PAY[r.payment || "paid"][2]}</b></div>
      <div><span>Registered</span><b>{r.registered || ""}</b></div>
    </div>
  );
}

export function LargeSheet({ target, fmt, onClose }: { target: OpenTarget | null; fmt: RatingFormat; onClose: () => void }) {
  const close = useRef<HTMLButtonElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!target) return;
    if (sheet.current) sheet.current.scrollTop = 0;
    close.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      // Focus goes back to the card that opened the sheet.
      if (target.el.isConnected) target.el.focus({ preventScroll: true });
    };
  }, [target, onClose]);
  if (!target) return null;
  return createPortal(
    <div className={`pp-cards${fmt === "abbr" ? " fmt-abbr" : ""}`}>
      <div className="sheet" id="sheet" ref={sheet} onClick={(e) => { const t = e.target as HTMLElement; if (t === e.currentTarget || t.classList.contains("sheet-in")) onClose(); }}>
        {/* Always in reach at the top right, so closing never needs a scroll. */}
        <button type="button" className="closex glass" aria-label="Close player card" ref={close} onClick={onClose}>
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden><path d="M6 6l12 12M18 6L6 18" /></svg>
        </button>
        <div className="sheet-in">
          <div id="sheetCard">
            {/* Cards inside the sheet do not open another one. */}
            <CardsContext.Provider value={{ fmt }}>
              <Large player={target.player} event={target.event} lot={target.ctx === "lot"} />
              {target.ctx === "entry" ? <><div style={{ height: 12 }} /><EntryDetails target={target} /></> : null}
            </CardsContext.Provider>
          </div>
          <button type="button" className="close glass" id="sheetClose" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
