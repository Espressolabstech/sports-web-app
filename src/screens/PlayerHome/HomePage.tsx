import { useEffect, useMemo, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, MessageCircle } from "lucide-react";
import { HomeShell, Logo } from "../../components/home-shell/HomeShell";
import { prefersReducedMotion } from "./motion";
import { UpNextCard } from "./UpNextCard";
import { homeEvents } from "./up-next";
import { fetchEvents } from "../../lib/public-events";
import config from "../../config/config";
import { PointsChart, RANK_COLORS, OTHER_COLOR } from "./PointsChart";
import type { EventInsights } from "./insights-types";
import { courtCollective } from "./court-collective-data";

// Not known yet: each link stays hidden until it has a real value.
const WHATSAPP_NUMBER = "";
const INSTAGRAM_URL = "";
const TERMS_URL = "https://playpass.in/terms";
const PRIVACY_URL = "https://playpass.in/privacy";
const REFUNDS_URL = "https://playpass.in/refunds";

/** Completed events with insights, newest first. Add a data file and list it here. */
const INSIGHTS: EventInsights[] = [courtCollective];

function InsightCard({ data }: { data: EventInsights }) {
  const [round, setRound] = useState(1);
  const rounds = data.teams[0].rounds.length;
  const top = [...data.teams].sort((a, b) => b.rounds[rounds - 1] - a.rounds[rounds - 1]).slice(0, 4);
  return (
    <article className="pp-glass pp-event">
      <div className="ev-l">
        <h3 className="pp-h3">{data.title}</h3>
        <p className="pp-desc">{data.summary}</p>
      </div>
      <div className="pp-chartbox">
        <div className="hd"><b>League points</b><span>Round {round} of {rounds}</span></div>
        <PointsChart teams={data.teams} mode="loop" onRound={setRound} />
        <div className="pp-key">
          {top.map((t, i) => <span key={t.name}><i style={{ background: RANK_COLORS[i] }} />{t.short}</span>)}
          <span className="rest"><i style={{ background: OTHER_COLOR }} />Other {data.teams.length - top.length}</span>
        </div>
      </div>
      <div className="pp-strip" aria-label="Key numbers">
        {data.stats.map((s) => <div key={s.label}><b>{s.value}</b><span>{s.label}</span></div>)}
      </div>
      <Link to={`/insights/${data.slug}`} className="pp-btn white ev-cta">See the insights <ArrowRight size={18} strokeWidth={2.4} /></Link>
    </article>
  );
}

export default function HomePage() {
  const { hash } = useLocation();
  const toOrg = () => document.getElementById("org")?.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "start" });
  useEffect(() => { if (hash === "#org") document.getElementById("org")?.scrollIntoView({ block: "start" }); }, [hash]);

  const { data } = useQuery({ queryKey: ["public-events"], queryFn: fetchEvents });
  const listed = useMemo(() => homeEvents(data ?? []), [data]);
  const liveCount = listed.filter((e) => e.phase === "live").length;
  const openCount = listed.filter((e) => e.phase === "upcoming").length;

  // Sign in is off here for now: remove signIn={false} to bring it back.
  return (
    <HomeShell signIn={false}>
      <main>
        <div className="pp-top">
          <section className="pp-sec pp-hero">
            <h1 className="pp-h1"><span>Where technology meets</span><span className="dim">the love of sport.</span></h1>
            <p className="pp-lead">Sign-ups, live auctions and live scores for any sport. For the people who play, and the people who run the game.</p>
            <button type="button" className="pp-aside" onClick={toOrg}>Run events or a venue? Talk to us <ArrowRight size={16} strokeWidth={2.4} /></button>
          </section>
          <section className="pp-sec" aria-labelledby="pp-next-label">
            <p className="pp-label" id="pp-next-label" style={{ marginBottom: 12 }}>Up next</p>
            <UpNextCard />
          </section>
        </div>

        <section className="pp-sec" aria-labelledby="pp-tour-title">
          <div className="pp-glass pp-tour">
            <div>
              <p className="pp-label">Tournaments</p>
              <h2 className="pp-title" id="pp-tour-title">Find your next game</h2>
              <p className="pp-text">Good games. New faces. A little competition.</p>
              {(liveCount > 0 || openCount > 0) && (
                <p className="count">
                  {liveCount > 0 && <span><i className="pp-dot pulse" />{liveCount} live now</span>}
                  {openCount > 0 && <span><i className="pp-dot grey" />{openCount} coming up</span>}
                </p>
              )}
            </div>
            <Link to="/events" className="pp-btn white">See all tournaments <ArrowRight size={18} strokeWidth={2.4} /></Link>
          </div>
        </section>

        <section className="pp-sec" aria-labelledby="pp-ins-title">
          <p className="pp-label">Insights by PlayPass</p>
          <h2 className="pp-title" id="pp-ins-title">Events we've run</h2>
          <p className="pp-text">Real events, run start to finish on PlayPass. Open one to see the numbers.</p>
          {INSIGHTS.map((data) => <InsightCard key={data.slug} data={data} />)}
        </section>

        <section id="org" className="pp-sec" aria-labelledby="pp-org-title" style={{ scrollMarginTop: 88 }}>
          <div className="pp-glass pp-org">
            <div>
              <p className="pp-label">For organisers and venues</p>
              <h2 className="pp-title" id="pp-org-title">Running an event?</h2>
              <p className="pp-text">We set up sign-ups, payments, auctions and live scores for you. You run the event. We run the tech.</p>
            </div>
            <div>
              {WHATSAPP_NUMBER ? (
                <>
                  <a className="pp-btn white" href={`https://wa.me/${WHATSAPP_NUMBER}`} target="_blank" rel="noopener noreferrer"><MessageCircle size={18} aria-hidden="true" /> Message us on WhatsApp</a>
                  <a className="alt" href="mailto:support@playpass.in">or email <u>support@playpass.in</u></a>
                </>
              ) : (
                <a className="pp-btn white" href="mailto:support@playpass.in">Email support@playpass.in</a>
              )}
            </div>
          </div>
        </section>
      </main>

      <footer className="pp-footer">
        <div>
          <span className="pp-logo"><Logo /></span>
          <p className="pp-legal">Operated by Tower Overseas Ltd, Ahmedabad.<br /><a href={TERMS_URL}>Terms</a> · <a href={PRIVACY_URL}>Privacy</a> · <a href={REFUNDS_URL}>Refunds</a></p>
        </div>
        <nav className="pp-links" aria-label="More">
          <Link to="/login">Player sign in</Link>
          <a href={`${config.organizerAppUrl}/login`}>Organiser sign in</a>
          {INSTAGRAM_URL && <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer">Instagram</a>}
        </nav>
      </footer>
    </HomeShell>
  );
}
