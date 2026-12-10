import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, BadgeCheck, Pencil, Plus } from "lucide-react";
import { cn } from "../../utils/twMerge";
import { useProfileView } from "./use-profile-view";
import { isVerified, monthLabel, sortEvents, sportDef, type PastEvent } from "./player-profile";
import { ink, inkSoft, onInk, onInkMuted, accentBg } from "../events/manual/lib/event-theme";
import { PastEventSheet } from "./ProfileSheets";
import { glass, glassBtn, line, primaryBtn, solidLight } from "./profile-ui";

/** The player's past events: PlayPass ones are verified and fixed, their own can be added and edited. */
export default function ProfileEventsPage() {
  const { profile } = useProfileView();
  const [sheet, setSheet] = useState<{ open: boolean; event: PastEvent | null }>({ open: false, event: null });
  const events = sortEvents(profile.events);
  const verified = events.filter(isVerified).length;

  return (
    <div className="rating-rater min-h-screen pb-12" style={{ ...ink, ...onInk }}>
      <div className="mx-auto max-w-md px-5">
        <header className="flex h-[4.5rem] items-center">
          <Link to="/profile" aria-label="Back to profile" className={glassBtn} style={glass}><ArrowLeft className="h-5 w-5" /></Link>
        </header>

        <main>
          <h1 className="mt-2 text-[clamp(2.1rem,11vw,2.9rem)] font-extrabold leading-[0.98] tracking-tight">Past<br />events</h1>
          <p className="mt-3 text-sm font-medium" style={onInkMuted}>
            {events.length ? `${events.length} played${verified ? ` · ${verified} PlayPass Verified` : ""}` : "Nothing here yet."}
          </p>

          {events.length ? (
            <ul className="mt-6 space-y-2.5">
              {events.map((e) => {
                const fixed = isVerified(e);
                const body = (
                  <>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[17px] font-extrabold leading-snug tracking-tight">{e.name}</span>
                      <span className="mt-0.5 block text-[13px] font-medium" style={onInkMuted}>{[sportDef(e.sport).name, e.level, monthLabel(e.date)].filter(Boolean).join(" · ")}</span>
                      <span className="mt-3 flex flex-wrap items-center gap-2">
                        <span className="rounded-full border px-2.5 py-1 text-[11px] font-bold" style={e.result === "Winner" ? solidLight : e.result === "Played" ? { ...line, ...onInkMuted } : { ...glass, ...onInk }}>{e.result}</span>
                        {fixed ? (
                          <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-bold" style={accentBg}><BadgeCheck className="h-3.5 w-3.5" aria-hidden />PlayPass Verified</span>
                        ) : (
                          <span className="text-[11px] font-medium" style={onInkMuted}>Added by you</span>
                        )}
                      </span>
                    </span>
                    {!fixed && <Pencil className="h-4 w-4 shrink-0" style={onInkMuted} aria-hidden />}
                  </>
                );
                const cls = "flex w-full items-center gap-3 rounded-[1.75rem] border p-5 text-left";
                return (
                  <li key={e.id}>
                    {fixed ? <div className={cls} style={{ ...inkSoft, ...line }}>{body}</div>
                      : <button type="button" aria-label={`Edit ${e.name}`} className={cn(cls, "active:opacity-70")} style={{ ...inkSoft, ...line }} onClick={() => setSheet({ open: true, event: e })}>{body}</button>}
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="mt-6 rounded-[1.75rem] border p-5 text-sm leading-relaxed" style={{ ...inkSoft, ...line, ...onInkMuted }}>Events you play through PlayPass show up here as PlayPass Verified. You can also add ones you played elsewhere.</p>
          )}

          <button type="button" className={cn(primaryBtn, "mt-6 rounded-full")} style={accentBg} onClick={() => setSheet({ open: true, event: null })}><Plus className="h-5 w-5" aria-hidden />Add a past event</button>
        </main>
      </div>

      <PastEventSheet open={sheet.open} onClose={() => setSheet((s) => ({ ...s, open: false }))} profile={profile} editing={sheet.event} />
    </div>
  );
}
