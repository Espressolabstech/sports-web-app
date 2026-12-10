// The landing page every event shares (from the prototype): host logo, rotating partners, then the essentials and one action.
import { useEffect, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, CalendarDays, MapPin } from "lucide-react";
import { HomeShell } from "./HomeShell";

export interface EventPartner {
  id: string;
  name: string;
  /** Short line shown above the partner, e.g. "Powered by". */
  tag: string;
  logo?: string;
}

export interface EventLandingProps {
  logo?: string;
  title: string;
  kicker: string;
  open: boolean;
  statusLabel: string;
  partners: EventPartner[];
  date: { primary: string; secondary: string };
  place: { primary: string; secondary: string };
  aboutTitle: string;
  about: string;
  /** Leave out for an event with no sign-ups yet. */
  price?: { label: string; note: string; amount: string };
  cta?: { label: string; to: string };
  /** Shown in place of the register link, e.g. an interest button. */
  action?: ReactNode;
  /** Where the round back button leads; none when left out. */
  back?: string;
}

const ROTATE_MS = 3500;

export const initials = (name: string) =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((word) => word[0]).join("").toUpperCase();

/** One partner at a time: tag above, logo and name below, moving on every few seconds. */
export function PartnerRotator({ partners }: { partners: EventPartner[] }) {
  const [index, setIndex] = useState(0);
  const count = partners.length;

  useEffect(() => {
    if (count < 2) return;
    const timer = window.setInterval(() => setIndex((current) => (current + 1) % count), ROTATE_MS);
    return () => window.clearInterval(timer);
  }, [count]);

  if (!count) return null;
  const partner = partners[index % count];

  return (
    <section className="pp-glass pp-partners" aria-label="Partners and sponsors">
      <div className="pp-partner" key={partner.id} aria-hidden="true">
        <span className="pp-partner-tag">{partner.tag}</span>
        <span className="pp-partner-brand">
          {partner.logo
            ? <img src={partner.logo} alt="" draggable={false} />
            : <i className="pp-partner-mark">{initials(partner.name)}</i>}
          <b>{partner.name}</b>
        </span>
      </div>
      {count > 1 && (
        <div className="pp-partner-dots" aria-hidden="true">
          {partners.map((item, i) => <i key={item.id} className={i === index % count ? "on" : ""} />)}
        </div>
      )}
      <ul className="pp-visually-hidden">
        {partners.map((item) => <li key={item.id}>{item.tag}: {item.name}</li>)}
      </ul>
    </section>
  );
}

/** The landing page every event shares: host logo, rotating partners, then the essentials and one action. */
export function EventLandingTemplate(props: EventLandingProps) {
  const { logo, title, kicker, open, statusLabel, partners, date, place, aboutTitle, about, price, cta, action, back } = props;
  return (
    <HomeShell back={back}>
      <main className="pp-event">
        <div className="pp-event-logo">
          {logo
            ? <img src={logo} alt={`${title} logo`} draggable={false} />
            : <span aria-hidden="true">{initials(title)}</span>}
        </div>

        <PartnerRotator partners={partners} />

        <header className="pp-event-head">
          <p className="pp-label">{kicker}</p>
          <h1 className="pp-feature-title">{title}</h1>
          <p className="pp-event-status"><span className={`pp-dot ${open ? "pulse" : "grey"}`} />{statusLabel}</p>
        </header>

        <section className="pp-glass pp-event-card">
          <ul className="pp-event-facts">
            <li><CalendarDays aria-hidden="true" /><div><b>{date.primary}</b><span>{date.secondary}</span></div></li>
            <li><MapPin aria-hidden="true" /><div><b>{place.primary}</b><span>{place.secondary}</span></div></li>
          </ul>
          <div className="pp-event-about">
            <h2>{aboutTitle}</h2>
            <p>{about}</p>
          </div>
          {price && (
            <div className="pp-event-price">
              <div><b>{price.label}</b><span>{price.note}</span></div>
              <strong>{price.amount}</strong>
            </div>
          )}
          {action}
          {cta && (
            <Link to={cta.to} className={`pp-btn ${open ? "lime" : "ghost"}`}>
              {cta.label} <ArrowRight size={18} strokeWidth={2.4} aria-hidden="true" />
            </Link>
          )}
        </section>
      </main>
    </HomeShell>
  );
}
