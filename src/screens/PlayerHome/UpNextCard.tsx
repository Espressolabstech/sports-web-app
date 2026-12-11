import { useEffect, useMemo, useRef, type ReactNode, type Ref } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { format } from "date-fns";
import { Calendar, MapPin, Ticket } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { fetchEvents, fetchStandings } from "../../lib/public-events";
import { getToken } from "../../utils/cookies.helpers";
import { homeEvents, pickUpNext, type HomeEvent } from "./up-next";

const digits = (v: string) => v.replace(/\D/g, "").slice(0, 10);

function Pill({ children, dot = "on" }: { children: ReactNode; dot?: "on" | "pulse" | "grey" | "none" }) {
  return (
    <span className="pp-pill">
      {dot !== "none" && <i className={`pp-dot${dot === "pulse" ? " pulse" : dot === "grey" ? " grey" : ""}`} />}
      {children}
    </span>
  );
}

export function PhoneField({ value, onChange, onEnter, autoFocus, inputRef }: { value: string; onChange: (v: string) => void; onEnter?: () => void; autoFocus?: boolean; inputRef?: Ref<HTMLInputElement> }) {
  return (
    <label className="pp-field">
      <span className="pre">+91</span>
      <input ref={inputRef} type="tel" inputMode="numeric" autoComplete="tel-national" placeholder="Mobile number" aria-label="Mobile number" value={value} autoFocus={autoFocus}
        onChange={(e) => onChange(digits(e.target.value))} onKeyDown={(e) => e.key === "Enter" && onEnter?.()} />
    </label>
  );
}

function OpenEvent({ event }: { event: HomeEvent }) {
  const dated = !Number.isNaN(event.date.getTime());
  return (
    <div className="pp-fade">
      <div className="pp-card-top"><Pill dot="pulse">Open for sign-ups</Pill><span className="pp-sport">{event.sport}</span></div>
      <h3 className="pp-h3">{event.title}</h3>
      <p className="pp-desc pp-one-line">{event.line}</p>
      <ul className="pp-rows">
        <li><Calendar />{dated ? format(event.date, "EEE, d MMM · h:mm a") : "Date to be announced"}</li>
        <li><MapPin />{event.place}</li>
        <li><Ticket />₹{event.price.toLocaleString("en-IN")} <small>per {event.per}</small></li>
      </ul>
      <Link to={`/events/${event.slug}/register`} className="pp-btn lime">Sign up</Link>
    </div>
  );
}

function LiveEvent({ event: base }: { event: HomeEvent }) {
  const { data: table } = useQuery({
    queryKey: ["public-event-standings", base.slug],
    queryFn: () => fetchStandings(base.slug),
    enabled: base.scored,
    refetchInterval: 30000,
  });
  const top = (table ?? []).filter((r) => r.played > 0).slice(0, 2);
  const event: HomeEvent = base.live || top.length < 2 ? base : {
    ...base,
    live: { stage: "Leaderboard", lead: { name: top[0].name, score: top[0].points }, trail: { name: top[1].name, score: top[1].points } },
  };
  return (
    <div className="pp-fade">
      <div className="pp-card-top"><Pill dot="pulse">Live now</Pill><span className="pp-sport">{event.live?.stage}</span></div>
      <h3 className="pp-h3">{event.title}</h3>
      {event.live ? (
        <div className="pp-score">
          <div className="ahead">{event.live.lead.name} <b>{event.live.lead.score}</b></div>
          <div className="behind">{event.live.trail.name} <b>{event.live.trail.score}</b></div>
        </div>
      ) : <div style={{ height: 20 }} />}
      <Link to={`/events/${event.slug}/live`} className="pp-btn white">Follow live</Link>
    </div>
  );
}

function Quiet() {
  return (
    <div className="pp-fade">
      <div className="pp-card-top"><Pill dot="grey">Nothing open right now</Pill></div>
      <h3 className="pp-h3">The next event is coming soon.</h3>
      <p className="pp-desc">Keep an eye on the tournaments page for the next sign-up.</p>
      <Link to="/events" className="pp-btn lime">See all tournaments</Link>
    </div>
  );
}

export function CodeBoxes({ code, onChange, onEnter }: { code: string[]; onChange: (next: string[]) => void; onEnter: () => void }) {
  const boxes = useRef<(HTMLInputElement | null)[]>([]);
  useEffect(() => { boxes.current[0]?.focus(); }, []);
  const set = (i: number, v: string) => onChange(code.map((c, j) => (j === i ? v : c)));
  return (
    <div className="pp-otp" onPaste={(e) => {
      const d = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
      if (!d) return;
      e.preventDefault();
      onChange(Array.from({ length: 6 }, (_, i) => d[i] ?? ""));
      boxes.current[Math.min(d.length, 5)]?.focus();
    }}>
      {code.map((c, i) => (
        <input key={i} ref={(el) => { boxes.current[i] = el; }} value={c} inputMode="numeric" maxLength={1} aria-label={`Digit ${i + 1}`}
          autoComplete={i === 0 ? "one-time-code" : "off"}
          onChange={(e) => {
            const d = e.target.value.replace(/\D/g, "").slice(-1);
            set(i, d);
            if (d) boxes.current[i + 1]?.focus();
          }}
          onKeyDown={(e) => {
            if (e.key === "Backspace" && !c && i > 0) { set(i - 1, ""); boxes.current[i - 1]?.focus(); }
            if (e.key === "Enter") onEnter();
          }} />
      ))}
    </div>
  );
}

function ProfileInvite() {
  return (
    <div className="pp-fade">
      <div className="pp-card-top"><Pill dot="none">Player profile</Pill></div>
      <h3 className="pp-h3">Create your player profile</h3>
      <p className="pp-desc">Hosts can see it when they pick players for events.</p>
      <Link to="/create-profile" className="pp-btn lime first">Create profile</Link>
      <p className="pp-fine">Your name and mobile number. That's it.</p>
    </div>
  );
}

/** The one "Up next" card: live event, event open for sign-ups, profile prompt, or nothing open. */
export function UpNextCard() {
  const { data, isLoading } = useQuery({ queryKey: ["public-events"], queryFn: fetchEvents });
  const user = !!getToken();
  const [params] = useSearchParams();
  const events = useMemo(() => homeEvents(data ?? []), [data]);
  const preview = params.get("state");
  const picked = pickUpNext(events, !!user, preview);
  const state = picked.state;

  return (
    <article className="pp-glass pp-card" style={{ minHeight: 220 }}>
      {isLoading ? null
        : state === "live" && picked.event ? <LiveEvent event={picked.event} />
        : state === "open" && picked.event ? <OpenEvent event={picked.event} />
        : state === "profile" ? <ProfileInvite />
        : <Quiet />}
    </article>
  );
}
