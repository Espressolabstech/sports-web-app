import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Pencil, Play } from "lucide-react";
import { cn } from "../../utils/twMerge";
import { ageFrom } from "./player-profile";
import { ink, onInk, onInkMuted, accentBg } from "../events/manual/lib/event-theme";
import { EditProfileSheet } from "./ProfileSheets";
import { Backdrop, accent, glass, glassBtn, line, liquid, liquidCls, primaryBtn } from "./profile-ui";
import { useProfileView } from "./use-profile-view";

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-3.5" style={line}>
      <span className="shrink-0 text-sm" style={onInkMuted}>{label}</span>
      <span className="min-w-0 break-words text-right text-[15px] font-semibold" style={onInk}>{value}</span>
    </div>
  );
}

/** Everything on the player's profile in one place, with how complete it is and the way to edit it. */
export default function ProfileDetailsPage() {
  const { profile, sports, missing, completion } = useProfileView();
  const [editing, setEditing] = useState(false);
  const age = ageFrom(profile.dob);
  const joined = new Date(profile.joined);

  return (
    <div className="rating-rater relative min-h-screen overflow-hidden pb-12" style={{ ...ink, ...onInk }}>
      <Backdrop photo={profile.photo} />
      <div className="relative mx-auto max-w-md px-5">
        <header className="flex h-[4.5rem] items-center justify-between">
          <Link to="/profile" aria-label="Back to profile" className={glassBtn} style={glass}><ArrowLeft className="h-5 w-5" /></Link>
          <button type="button" onClick={() => setEditing(true)} aria-label="Edit profile" className={glassBtn} style={glass}><Pencil className="h-[18px] w-[18px]" /></button>
        </header>

        <main className="space-y-3">
          <h1 className="mb-6 mt-2 text-[clamp(2.1rem,11vw,2.9rem)] font-extrabold leading-[0.98] tracking-tight">Profile<br />details</h1>

          <section aria-label="Profile completion" className={cn(liquidCls, "p-5")} style={liquid}>
            <p className="flex items-baseline gap-2">
              <span className="text-4xl font-black leading-none tracking-tighter tabular-nums">{completion}%</span>
              <span className="text-sm font-semibold" style={onInkMuted}>complete</span>
            </p>
            <div className="mt-4 h-1.5 overflow-hidden rounded-full" style={{ backgroundColor: "hsl(var(--event-on-ink) / 0.14)" }} role="progressbar" aria-label="Profile completion" aria-valuemin={0} aria-valuemax={100} aria-valuenow={completion}>
              <div className="h-full rounded-full" style={{ width: `${completion}%`, backgroundColor: accent }} />
            </div>
            <p className="mt-3 text-[13px] leading-snug" style={onInkMuted}>
              {missing.length ? `Still to add: ${missing.join(", ")}.` : "Everything hosts and teams look for is here."}
            </p>
          </section>

          <section aria-label="Details" className={cn(liquidCls, "divide-y px-5")} style={liquid}>
            <Row label="Name" value={profile.name} />
            {profile.city.trim() && <Row label="City" value={profile.city} />}
            {age !== null && <Row label="Age" value={String(age)} />}
            {profile.gender && <Row label="Gender" value={profile.gender} />}
            {sports.map((s) => <Row key={s.sport} label={s.name} value={[s.level, s.rating?.toFixed(1)].filter(Boolean).join(" · ")} />)}
            {profile.jersey && <Row label="Jersey size" value={profile.jersey} />}
            <Row label="Mobile" value={profile.phone} />
            {profile.email && <Row label="Email" value={profile.email} />}
            {profile.instagram && <Row label="Instagram" value={`@${profile.instagram}`} />}
            {!Number.isNaN(joined.getTime()) && <Row label="Joined" value={joined.toLocaleDateString("en-GB", { month: "short", year: "numeric" })} />}
            {profile.video.trim() && (
              <a href={profile.video} target="_blank" rel="noopener noreferrer" className="flex min-h-[52px] items-center justify-between gap-4 active:opacity-70" style={line}>
                <span className="shrink-0 text-sm" style={onInkMuted}>Highlight reel</span>
                <span className="inline-flex items-center gap-1.5 text-[15px] font-semibold" style={{ color: accent }}><Play className="h-3.5 w-3.5 fill-current" aria-hidden />Watch video</span>
              </a>
            )}
          </section>

          <button type="button" className={cn(primaryBtn, "!mt-5 rounded-full")} style={accentBg} onClick={() => setEditing(true)}>{missing.length ? "Complete my profile" : "Edit profile"}</button>
        </main>
      </div>

      <EditProfileSheet open={editing} onClose={() => setEditing(false)} profile={profile} sports={sports} />
    </div>
  );
}
