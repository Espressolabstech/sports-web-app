import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { BadgeCheck, ChevronRight, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { cn } from "../../utils/twMerge";
import {
  GENDERS, JERSEYS, RESULTS, SPORTS, addSelfEvent, isVerified, monthLabel, removeSelfEvent, sortEvents, sportDef, sportsMissingLevel, updateSelfEvent,
  type PastEvent, type PastEventInput, type Profile, type SportEntry, type SportSummary,
} from "./player-profile";
import { saveProfileDetails, saveSelfEvents, useSetProfile } from "./profile-api";
import { ink, onInk, onInkMuted, accentBg } from "../events/manual/lib/event-theme";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "../../components/ui/sheet";
import PhotoPicker from "./PhotoPicker";
import { BandLadder } from "../rating/RatingBadge";
import { Chips, Field, accent, field, ghostBtn, heading, inputCls, line, liquid, liquidCls, primaryBtn } from "./profile-ui";

const sheetCls = "rating-rater mx-auto flex max-h-[92dvh] max-w-md flex-col gap-0 overflow-hidden rounded-t-[2rem] border-0 p-0 [&>button:last-child]:z-10 [&>button:last-child]:flex [&>button:last-child]:h-11 [&>button:last-child]:w-11 [&>button:last-child]:items-center [&>button:last-child]:justify-center";

/**
 * The bottom sheet every profile pop-up uses. With `atmosphere` it carries soft colour behind the content so
 * glass panels inside have something to pick up; `footer` stays pinned under the scrolling content.
 */
export function Shell({ open, onClose, title, text, children, atmosphere = false, footer }: {
  open: boolean; onClose: () => void; title: string; text: string; children: React.ReactNode; atmosphere?: boolean; footer?: React.ReactNode;
}) {
  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
      <SheetContent side="bottom" className={sheetCls} style={{ ...ink, ...onInk }}>
        {atmosphere && (
          <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
            <div className="absolute -right-24 -top-28 h-80 w-80 rounded-full blur-3xl" style={{ backgroundColor: "hsl(var(--event-accent) / 0.2)" }} />
            <div className="absolute -left-28 top-40 h-80 w-80 rounded-full blur-3xl" style={{ backgroundColor: "hsl(var(--event-teal) / 0.6)" }} />
            <div className="absolute -right-24 bottom-10 h-72 w-72 rounded-full blur-3xl" style={{ backgroundColor: "hsl(var(--event-teal) / 0.45)" }} />
          </div>
        )}
        <div className={cn("relative min-h-0 flex-1 overflow-y-auto px-5 pt-6", footer ? "pb-4" : "pb-8")}>
          <SheetHeader className="pr-12 text-left">
            <SheetTitle className={atmosphere ? heading : "text-2xl font-extrabold"} style={onInk}>{title}</SheetTitle>
            <SheetDescription style={onInkMuted}>{text}</SheetDescription>
          </SheetHeader>
          {children}
        </div>
        {footer && (
          <div className="relative border-t px-5 pb-5 pt-3 backdrop-blur-2xl" style={{ borderColor: "hsl(var(--event-on-ink) / 0.12)", backgroundColor: "hsl(var(--event-ink) / 0.55)" }}>{footer}</div>
        )}
      </SheetContent>
    </Sheet>
  );
}

const eyebrow = "px-1 text-[10px] font-bold uppercase tracking-[0.16em]";

/** One titled glass panel of the edit form. */
function Panel({ title, children, innerRef }: { title: string; children: React.ReactNode; innerRef?: (el: HTMLElement | null) => void }) {
  return (
    <section ref={innerRef} aria-label={title} className="scroll-mt-4">
      <h3 className={eyebrow} style={onInkMuted}>{title}</h3>
      <div className={cn(liquidCls, "mt-2 space-y-5 p-4")} style={liquid}>{children}</div>
    </section>
  );
}

/** Edit screen for the profile; the profile page itself stays read-only. */
export function EditProfileSheet({ open, onClose, profile, sports, focus }: { open: boolean; onClose: () => void; profile: Profile; sports: SportSummary[]; focus?: "sports" }) {
  const [d, setD] = useState(profile);
  useEffect(() => { if (open) setD(profile); }, [open, profile]);
  const set = (patch: Partial<Profile>) => setD((x) => ({ ...x, ...patch }));
  const entry = (id: string) => d.sports.find((s) => s.sport === id);
  const setSport = (id: string, patch: Partial<SportEntry> | null) =>
    set({ sports: patch === null ? d.sports.filter((s) => s.sport !== id) : entry(id) ? d.sports.map((s) => (s.sport === id ? { ...s, ...patch } : s)) : [...d.sports, { sport: id, ...patch }] });

  // Opening from a sport widget lands on the sports part of the form.
  const sportsRef = useCallback((el: HTMLElement | null) => { if (el && focus === "sports") el.scrollIntoView({ block: "start" }); }, [focus]);

  const setProfile = useSetProfile();
  const [saving, setSaving] = useState(false);
  const save = () => {
    if (!d.name.trim()) return toast.error("Add your name.");
    const [needsLevel] = sportsMissingLevel(d.sports);
    if (needsLevel) return toast.error(`Choose your ${needsLevel.toLowerCase()} level to add it.`);
    setSaving(true);
    saveProfileDetails({
      name: d.name.trim(), email: d.email.trim(), city: d.city, dob: d.dob, gender: d.gender, instagram: d.instagram.trim().replace(/^@/, ""),
      jersey: d.jersey, video: d.video.trim(), sports: d.sports, photo: d.photo ?? null,
    }).then((next) => { setProfile(next); toast.success("Profile updated"); onClose(); },
      (e: { message?: string }) => toast.error(e.message || "Could not save your profile."))
      .finally(() => setSaving(false));
  };

  return (
    <Shell open={open} onClose={onClose} atmosphere title="Edit profile" text="This is what hosts and teams see when you enter an event."
      footer={<button type="button" className={cn(primaryBtn, "rounded-full")} style={accentBg} disabled={saving} onClick={save}>{saving ? "Saving…" : "Save profile"}</button>}>
      <div className="mt-6 space-y-6">
        <div className={cn(liquidCls, "px-4 py-5")} style={liquid}>
          <PhotoPicker value={d.photo} onChange={(photo) => set({ photo })} />
          {d.photo && <button type="button" className="mx-auto mt-1 flex min-h-[44px] items-center px-3 text-sm font-medium underline underline-offset-4" style={onInkMuted} onClick={() => set({ photo: undefined })}>Remove photo</button>}
        </div>

        <Panel title="About you">
          <Field label="Full name"><input className={inputCls} style={field} value={d.name} onChange={(e) => set({ name: e.target.value })} autoComplete="name" /></Field>
          <Field label="City"><input className={inputCls} style={field} value={d.city} onChange={(e) => set({ city: e.target.value })} /></Field>
          <Field label="Date of birth" hint="Only your age is shown."><input type="date" className={cn(inputCls, "[color-scheme:dark]")} style={field} value={d.dob} onChange={(e) => set({ dob: e.target.value })} /></Field>
          <Chips label="Gender" options={GENDERS} value={d.gender} onChange={(gender) => set({ gender })} clearable />
        </Panel>

        <section ref={sportsRef} aria-label="Sports" className="scroll-mt-4">
          <h3 className={eyebrow} style={onInkMuted}>Sports</h3>
          <div className="mt-2 space-y-3">
            {SPORTS.map((s) => {
              const e = entry(s.id);
              // A sport with its own rating flow is added by getting rated there, so it always arrives with a level.
              if (s.ratingRoute) {
                const got = sports.find((x) => x.sport === s.id);
                return (
                  <Link key={s.id} to={s.ratingRoute} className={cn(liquidCls, "flex min-h-[76px] items-center justify-between gap-3 p-4 active:opacity-70")} style={liquid}>
                    <span className="min-w-0">
                      <span className="block text-base font-bold" style={onInk}>{s.name}</span>
                      <span className="mt-0.5 block text-sm" style={onInkMuted}>
                        {got ? [got.level, got.rating?.toFixed(1), got.source].filter(Boolean).join(" · ") : `Find your level in two minutes to add ${s.name.toLowerCase()}`}
                      </span>
                    </span>
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full" style={accentBg} aria-hidden><ChevronRight className="h-4 w-4" /></span>
                  </Link>
                );
              }
              return (
                <div key={s.id} className={cn(liquidCls, "p-4")} style={liquid}>
                  <label className="flex min-h-[44px] cursor-pointer items-center justify-between gap-3">
                    <span className="text-base font-bold" style={onInk}>I play {s.name.toLowerCase()}</span>
                    <span className="relative inline-flex shrink-0">
                      <input type="checkbox" className="peer sr-only" checked={!!e} onChange={(ev) => setSport(s.id, ev.target.checked ? {} : null)} />
                      <span className="h-8 w-[52px] rounded-full border transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-[hsl(var(--event-accent))]" style={e ? { ...accentBg, borderColor: accent } : field} aria-hidden />
                      <span className={cn("absolute left-1 top-1 h-6 w-6 rounded-full shadow-md transition-transform motion-reduce:transition-none", e && "translate-x-5")} style={{ backgroundColor: e ? "hsl(var(--event-ink))" : "hsl(var(--event-on-ink))" }} aria-hidden />
                    </span>
                  </label>
                  {e && (
                    <div className="mt-4 space-y-5 border-t pt-4" style={line}>
                      <div>
                        <Chips label="Your level" options={s.levels} value={e.level ?? ""} onChange={(level) => setSport(s.id, { level })} />
                        {!e.level && <p className="mt-2 text-xs" style={onInkMuted}>Choose a level to add {s.name.toLowerCase()} to your profile.</p>}
                      </div>
                      <Chips label="Where is your rating from?" options={s.sources} value={e.source ?? s.sources[0]} onChange={(source) => setSport(s.id, { source })} />
                      <Field label={`${e.source === "DUPR" ? "DUPR" : "Rating"} number (optional)`}>
                        <input className={inputCls} style={field} inputMode="decimal" placeholder="e.g. 3.8" value={e.rating ?? ""}
                          onChange={(ev) => { const n = parseFloat(ev.target.value); setSport(s.id, { rating: ev.target.value === "" || Number.isNaN(n) ? undefined : Math.min(10, Math.max(0, n)) }); }} />
                      </Field>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        <Panel title="Event details">
          <Chips label="Jersey size" options={JERSEYS} value={d.jersey} onChange={(jersey) => set({ jersey })} clearable />
        </Panel>

        <Panel title="Contact and links">
          <Field label="Email"><input type="email" className={inputCls} style={field} value={d.email} onChange={(e) => set({ email: e.target.value })} autoComplete="email" /></Field>
          <Field label="Instagram"><input className={inputCls} style={field} placeholder="username" value={d.instagram} onChange={(e) => set({ instagram: e.target.value })} autoCapitalize="none" /></Field>
          <Field label="Highlight reel or video link" hint="A reel or clip of you playing."><input className={inputCls} style={field} inputMode="url" placeholder="https://" value={d.video} onChange={(e) => set({ video: e.target.value })} /></Field>
        </Panel>
      </div>
    </Shell>
  );
}

const blank = (): PastEventInput => ({ name: "", sport: SPORTS[0].id, date: "", result: "Played", level: "" });

/** Add or edit an event the player entered themselves. PlayPass events never open here. */
export function PastEventSheet({ open, onClose, profile, editing }: { open: boolean; onClose: () => void; profile: Profile; editing: PastEvent | null }) {
  const [d, setD] = useState<PastEventInput>(blank);
  useEffect(() => { if (open) setD(editing ? { name: editing.name, sport: editing.sport, date: editing.date, result: editing.result, level: editing.level ?? "" } : blank()); }, [open, editing]);
  const set = (patch: Partial<PastEventInput>) => setD((x) => ({ ...x, ...patch }));
  const setProfile = useSetProfile();
  const [saving, setSaving] = useState(false);
  const apply = (fn: () => PastEvent[], done: string) => {
    let events: PastEvent[];
    try { events = fn(); } catch (e) { return toast.error(e instanceof Error ? e.message : "Something went wrong."); }
    setSaving(true);
    saveSelfEvents(events).then((next) => { setProfile(next); toast.success(done); onClose(); },
      (e: { message?: string }) => toast.error(e.message || "Could not save the event."))
      .finally(() => setSaving(false));
  };
  const names = SPORTS.map((s) => s.name);
  return (
    <Shell open={open} onClose={onClose} title={editing ? "Edit event" : "Add a past event"}
      text="Events you add show as added by you. Events you play through PlayPass appear on their own as PlayPass Verified.">
      <div className="mt-6 space-y-5">
        <Field label="Event name"><input className={inputCls} style={field} placeholder="e.g. City Padel Classic" value={d.name} onChange={(e) => set({ name: e.target.value })} /></Field>
        <Chips label="Sport" options={names} value={sportDef(d.sport).name} onChange={(n) => set({ sport: SPORTS.find((s) => s.name === n)?.id ?? d.sport })} />
        <Field label="When"><input type="month" className={cn(inputCls, "[color-scheme:dark]")} style={field} value={d.date} max={new Date().toISOString().slice(0, 7)} onChange={(e) => set({ date: e.target.value })} /></Field>
        <Chips label="Result" options={RESULTS} value={d.result} onChange={(result) => set({ result })} />
        <Field label="Level played (optional)"><input className={inputCls} style={field} placeholder="e.g. Intermediate" value={d.level ?? ""} onChange={(e) => set({ level: e.target.value })} /></Field>
        <button type="button" className={primaryBtn} style={accentBg} disabled={saving}
          onClick={() => apply(() => (editing ? updateSelfEvent(profile.events, editing.id, d) : addSelfEvent(profile.events, d)), editing ? "Event updated" : "Event added")}>
          {editing ? "Save event" : "Add event"}
        </button>
        {editing && (
          <button type="button" className={ghostBtn} style={{ ...line, color: "hsl(var(--event-full))" }} onClick={() => apply(() => removeSelfEvent(profile.events, editing.id), "Event removed")}>
            <Trash2 className="h-4 w-4" /> Remove event
          </button>
        )}
      </div>
    </Shell>
  );
}

/** Everything about one sport: opened by tapping its widget on the profile. */
export function SportSheet({ open, onClose, sport, events, onEdit }: { open: boolean; onClose: () => void; sport: SportSummary | null; events: PastEvent[]; onEdit: () => void }) {
  if (!sport) return null;
  const played = sortEvents(events.filter((e) => e.sport === sport.sport));
  const verified = played.filter(isVerified).length;
  const lower = sport.name.toLowerCase();
  const rated = sport.state !== "unrated";
  const facts = [sport.source, sport.raters !== null && `${sport.raters} ${sport.raters === 1 ? "rater" : "raters"}`].filter(Boolean) as string[];
  return (
    <Shell open={open} onClose={onClose} title={sport.name}
      text={rated ? `Your ${lower} rating and level, as hosts and teams see them.` : `You haven't added a ${lower} level yet.`}>
      <div className="mt-6 space-y-6">
        {rated && (
          <div className="rounded-2xl border p-5" style={line}>
            <div className="flex items-end gap-6">
              {sport.rating !== null && (
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.16em]" style={onInkMuted}>Rating</p>
                  <p className="mt-1 text-5xl font-black leading-none tracking-tighter tabular-nums" style={{ color: accent }}>{sport.rating.toFixed(1)}</p>
                </div>
              )}
              <div className="min-w-0 pb-0.5">
                <p className="text-[11px] font-bold uppercase tracking-[0.16em]" style={onInkMuted}>Level</p>
                <p className="mt-1 text-2xl font-extrabold leading-tight" style={sport.level ? onInk : onInkMuted}>{sport.level ?? "Not set"}</p>
              </div>
            </div>
            {facts.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-2">
                {facts.map((f) => <span key={f} className="rounded-full px-2.5 py-1 text-xs font-semibold" style={{ background: "hsl(var(--event-on-ink) / 0.08)", ...onInkMuted }}>{f}</span>)}
              </div>
            )}
            {sport.sport === "padel" && sport.rating !== null && <div className="mt-5"><BandLadder level={sport.rating} /></div>}
          </div>
        )}

        <div>
          <p className="text-base font-bold" style={onInk}>{sport.name} events</p>
          {played.length ? (
            <>
              <p className="mt-1 text-sm" style={onInkMuted}>{played.length} played{verified ? ` · ${verified} PlayPass Verified` : ""}</p>
              <ul className="mt-3 divide-y border-y" style={line}>
                {played.slice(0, 4).map((e) => (
                  <li key={e.id} className="flex items-center justify-between gap-3 py-3" style={line}>
                    <span className="min-w-0">
                      <span className="flex items-center gap-1.5 text-[15px] font-semibold" style={onInk}>
                        <span className="min-w-0 truncate">{e.name}</span>
                        {isVerified(e) && <BadgeCheck className="h-4 w-4 shrink-0" style={{ color: accent }} aria-label="PlayPass Verified" />}
                      </span>
                      <span className="block text-[13px]" style={onInkMuted}>{monthLabel(e.date)}</span>
                    </span>
                    <span className="shrink-0 text-sm font-bold" style={e.result === "Played" ? onInkMuted : onInk}>{e.result}</span>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="mt-1 text-sm leading-relaxed" style={onInkMuted}>No {lower} events yet.</p>
          )}
        </div>

        {sport.ratingRoute ? (
          <Link to={sport.ratingRoute} className={primaryBtn} style={accentBg}>{rated ? `See my full ${lower} rating` : `Get my ${lower} rating`} <ChevronRight className="h-4 w-4" /></Link>
        ) : (
          <button type="button" className={primaryBtn} style={accentBg} onClick={onEdit}>{rated ? `Update my ${lower} level` : `Add my ${lower} level`}</button>
        )}
      </div>
    </Shell>
  );
}
