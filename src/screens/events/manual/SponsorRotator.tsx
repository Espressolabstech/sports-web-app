// The sponsors strip on the live page: one partner at a time, tap for details before any outside link (copied from the organiser app).
import { useEffect, useState } from "react";
import { ExternalLink } from "lucide-react";
import { sponsorWebsite, type EventSponsor } from "./lib/event-sponsors";
import { LeagueSheet, QuietButton, accentBg, glass, onInk, onInkMuted } from "./league-ui";

const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((word) => word[0]).join("").toUpperCase() || "?";

const ROTATE_MS = 3500;
/** One sponsor at a time, in the host's order, moving on every few seconds. */
export function SponsorRotator({ sponsors }: { sponsors: EventSponsor[] }) {
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<EventSponsor | null>(null);
  const count = sponsors.length;
  useEffect(() => {
    if (count < 2 || selected) return;
    const timer = window.setInterval(() => setIndex((current) => (current + 1) % count), ROTATE_MS);
    return () => window.clearInterval(timer);
  }, [count, selected]);
  if (!count) return null;
  const sponsor = sponsors[index % count];
  const website = sponsorWebsite(selected?.website);
  return (
    <>
    <section aria-label="Sponsors" className="rounded-[24px] p-3" style={glass}>
      {/* Tag and name keep to the left third; the logo gets the right two-thirds at a fixed height, so the strip never jumps between sponsors. */}
      <button type="button" aria-label={`About ${sponsor.name}`} onClick={() => setSelected(sponsor)} className="grid w-full grid-cols-[minmax(0,1fr)_minmax(0,2fr)] items-stretch gap-3 rounded-2xl text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4">
        <div className="flex min-w-0 flex-col justify-center pl-1.5">
          <div key={sponsor.id} className="animate-in fade-in-0 duration-500 motion-reduce:animate-none">
            <span className="line-clamp-2 break-words text-[10px] font-bold uppercase leading-tight tracking-[0.12em]" style={onInkMuted}>{sponsor.tag}</span>
            <b className="mt-1 line-clamp-2 break-words text-[14px] font-bold leading-tight tracking-tight" style={onInk}>{sponsor.name}</b>
          </div>
          {count > 1 ? (
            <div className="mt-2.5 flex gap-1.5">
              {sponsors.map((item, i) => (
                <i key={item.id} className="h-1.5 rounded-full transition-all" style={{ width: i === index % count ? 14 : 6, backgroundColor: i === index % count ? "hsl(var(--event-accent))" : "hsl(var(--event-on-ink) / 0.22)" }} />
              ))}
            </div>
          ) : null}
        </div>
        {/* Any logo shape: shown whole and centred, never cropped or stretched. A wide logo fills the width, a square or tall one the height. */}
        <div key={sponsor.id} data-testid="sponsor-stage" className="flex h-24 items-center justify-center overflow-hidden rounded-2xl px-4 py-3 animate-in fade-in-0 duration-500 motion-reduce:animate-none"
          style={sponsor.logo ? { backgroundColor: "#fff" } : accentBg}>
          {sponsor.logo
            ? <img src={sponsor.logo} alt="" draggable={false} className="h-full w-full object-contain" />
            : <span className="text-[34px] font-extrabold tracking-tight">{initials(sponsor.name)}</span>}
        </div>
      </button>
      <ul className="sr-only">{sponsors.map((item) => <li key={item.id}>{item.tag}: {item.name}</li>)}</ul>
    </section>
    <LeagueSheet open={selected !== null} onClose={() => setSelected(null)} title={selected?.name ?? "Sponsor information"}
      footer={<div className="space-y-2">
        {website ? <a href={website} target="_blank" rel="noopener noreferrer" className="flex h-[52px] w-full items-center justify-center gap-2 rounded-full text-[16px] font-semibold" style={accentBg}>Visit website<ExternalLink aria-hidden className="h-4 w-4" /></a> : null}
        <QuietButton onClick={() => setSelected(null)}>Close sponsor info</QuietButton>
      </div>}>
      {selected ? <div className="space-y-4">
        <div className="flex h-36 items-center justify-center rounded-2xl p-5" style={selected.logo ? { backgroundColor: "#fff" } : accentBg}>
          {selected.logo ? <img src={selected.logo} alt={selected.name} className="h-full w-full object-contain" /> : <span className="text-[40px] font-bold">{initials(selected.name)}</span>}
        </div>
        <p className="text-[13px] font-semibold uppercase tracking-wide" style={onInkMuted}>{selected.tag}</p>
        {website ? <p className="break-words text-[14px]" style={onInkMuted}>{new URL(website).hostname}</p> : null}
      </div> : null}
    </LeagueSheet>
    </>
  );
}
