// Organiser registrations: counts that double as filters, the tick legend, and Row · Entry rows.
// Render it inside <div className="app"> (the container its layout follows), as the design file does.
import { useState, type ReactNode } from "react";
import type { CardEvent, CardPlayer, Payment } from "./types";
import { ABBR, LEVELS, sportsOf } from "./helpers";
import { Tick, useFmt } from "./parts";
import { RowEntry } from "./Row";

export type Entry = { player: CardPlayer; event?: CardEvent };
export type EntryFilters = { pay: "all" | Payment; sport: "all" | "pd" | "pb" | "both"; level: string; q: string };
export const NO_FILTERS: EntryFilters = { pay: "all", sport: "all", level: "all", q: "" };

export function filterEntries(entries: Entry[], F: EntryFilters, fmt: "number" | "abbr" = "number"): Entry[] {
  const q = F.q.trim().toLowerCase();
  return entries.filter(({ player: p, event: r = {} }) => {
    if (F.pay !== "all" && r.payment !== F.pay) return false;
    const has = { pd: !!p.sports?.pd, pb: !!p.sports?.pb };
    if (F.sport === "pd" && !has.pd) return false;
    if (F.sport === "pb" && !has.pb) return false;
    if (F.sport === "both" && !(has.pd && has.pb)) return false;
    if (F.level !== "all" && !sportsOf(p, fmt).some((x) => x.lv === F.level)) return false;
    if (q && !(p.name.toLowerCase().includes(q) || (p.mobile || "").replace(/\D/g, "").includes(q.replace(/\D/g, "") || "§"))) return false;
    return true;
  });
}

const PAYS: [EntryFilters["pay"], string][] = [["all", "All"], ["paid", "Paid"], ["pending", "Pending"], ["upi", "Check UPI"], ["refunded", "Refunded"]];
const SPORT_BTNS: [EntryFilters["sport"], string][] = [["all", "All sports"], ["pd", "Padel"], ["pb", "Pickleball"], ["both", "Both"]];

type Props = {
  entries: Entry[];
  /** Counts in the payment filter. Defaults to entries. */
  countFrom?: Entry[];
  /** Shown above the toolbar, e.g. the organiser's own header. */
  header?: ReactNode;
  /** Controlled filters, when two lists must stay in step. */
  filters?: EntryFilters;
  onFilters?: (f: EntryFilters) => void;
  onExport?: () => void;
};

export function EntryList({ entries, countFrom = entries, header, filters, onFilters, onExport }: Props) {
  const fmt = useFmt();
  const [own, setOwn] = useState(NO_FILTERS);
  const F = filters ?? own;
  const set = (patch: Partial<EntryFilters>) => (onFilters ?? setOwn)({ ...F, ...patch });
  const rows = filterEntries(entries, F, fmt);
  const count = (k: EntryFilters["pay"]) => countFrom.filter((e) => k === "all" || e.event?.payment === k).length;
  return (
    <>
      {header}
      <div className="tb">
        <div className="tb1">
          <h3>Registrations</h3>
          <span className="cnt" data-cnt="">{rows.length === entries.length ? `${entries.length} players` : `${rows.length} of ${entries.length} players`}</span>
          <label className="srch">
            <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="9" cy="9" r="6" /><path d="M14 14l4 4" /></svg>
            <input type="search" placeholder="Search name or mobile" data-q="" aria-label="Search" value={F.q} onChange={(e) => set({ q: e.target.value })} />
          </label>
          <button type="button" className="btn2" onClick={onExport}>Export</button>
        </div>
        <div className="tb2">
          <div className="seg2" data-f="pay" role="group" aria-label="Payment">
            {PAYS.map(([k, l]) => <button type="button" key={k} data-v={k} aria-pressed={F.pay === k} onClick={() => set({ pay: k })}>{l}<span>{count(k)}</span></button>)}
          </div>
          <div className="seg2" data-f="sport" role="group" aria-label="Sport">
            {SPORT_BTNS.map(([k, l]) => <button type="button" key={k} data-v={k} aria-pressed={F.sport === k} onClick={() => set({ sport: k })}>{l}</button>)}
          </div>
          <label className="sel">
            <select data-f="level" aria-label="Level" value={F.level} onChange={(e) => set({ level: e.target.value })}>
              <option value="all">All levels</option>
              {LEVELS.map((l) => <option key={l} value={l}>{ABBR[l]}</option>)}
            </select>
          </label>
        </div>
        <div className="legendline">
          <span><Tick t="s" /> Self-rated</span><span><Tick t="v" /> Rated by a host</span><span><Tick t="h" /> Rated by 3+ hosts</span><span>Faded: doesn't play</span>
        </div>
      </div>
      <div className="enlist">
        <div className="en-h"><span>Player</span><span>Levels</span><span className="hm">Mobile</span><span>Payment</span><span className="hd">Registered</span><span /></div>
        <div className="enrows" data-list="">
          {rows.length ? rows.map((e) => <RowEntry key={e.player.id} player={e.player} event={e.event} />) : <div className="empty">No players match. Clear a filter.</div>}
        </div>
      </div>
    </>
  );
}
