// PlayPass events, in the prototype's design: live and upcoming tournaments as feature cards,
// then The Court Collective (completed) and the private Pickleball Launchpad.
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, CalendarDays, LockKeyhole, MapPin } from 'lucide-react';
import { format } from 'date-fns';
import { getEvents } from '../../api/adapters/events';
import { HomeShell } from '../../components/home-shell/HomeShell';
import { AnimatedLoader } from '../../components/AnimatedLoader';
import { LaunchpadInterest, LAUNCHPAD_PATH } from './launchpad/launchpad-interest';

const COURT_COLLECTIVE_SLUG = 'the-court-collective-2026-2026-10-31';
const COURT_COLLECTIVE_RESULTS = '/league';

function CourtCollectiveArtwork() {
    return (
        <div className="pp-cc-art" aria-hidden="true">
            <svg className="pp-cc-lines" viewBox="0 0 640 360" preserveAspectRatio="xMidYMid slice">
                <g fill="none" stroke="currentColor" strokeWidth="1.5">
                    <path d="M-80 72 720 72M-80 288 720 288M112-80 112 440M528-80 528 440" />
                    <path d="M112 180H528M320-80V440" />
                    <rect x="170" y="-34" width="300" height="428" rx="150" transform="rotate(24 320 180)" />
                    <circle cx="514" cy="64" r="124" />
                </g>
            </svg>
            <span className="pp-cc-presents">PlayPass presents</span>
            <div className="pp-cc-mark">
                CC<span>26</span>
            </div>
            <div className="pp-cc-art-foot">
                <span>Padel</span>
                <i />
                <span>Pickleball</span>
                <i />
                <span>Ahmedabad</span>
            </div>
        </div>
    );
}

function CourtCollectiveCard() {
    return (
        <article className="pp-glass pp-feature-event">
            <Link to={COURT_COLLECTIVE_RESULTS} className="pp-feature-art" aria-label="View The Court Collective 2026 results">
                <CourtCollectiveArtwork />
                <span className="pp-feature-status">
                    <span className="pp-dot grey" />
                    Completed
                </span>
            </Link>
            <div className="pp-feature-body">
                <p className="pp-label">The first edition</p>
                <h2 className="pp-feature-title">The Court Collective 2026</h2>
                <p className="pp-feature-summary">An 8-team league with a live player auction, across padel and pickleball.</p>
                <ul className="pp-feature-details">
                    <li>
                        <CalendarDays aria-hidden="true" />
                        28–29 Nov 2026
                    </li>
                    <li>
                        <MapPin aria-hidden="true" />
                        Padel Master SBR, Ahmedabad
                    </li>
                </ul>
                <div className="pp-feature-stats" aria-label="Event numbers">
                    <div>
                        <b>177</b>
                        <span>Players</span>
                    </div>
                    <div>
                        <b>8</b>
                        <span>Teams</span>
                    </div>
                    <div>
                        <b>161</b>
                        <span>Games</span>
                    </div>
                </div>
                <Link to={COURT_COLLECTIVE_RESULTS} className="pp-btn white">
                    View results <ArrowRight size={18} strokeWidth={2.4} aria-hidden="true" />
                </Link>
            </div>
        </article>
    );
}

function PickleballLaunchpadCard() {
    return (
        <article className="pp-glass pp-feature-event">
            <Link to={LAUNCHPAD_PATH} className="pp-feature-art pp-launchpad-art pp-art-fallback" aria-label="View Pickleball Launchpad">
                <span className="pp-feature-status">
                    <LockKeyhole size={13} strokeWidth={2.2} aria-hidden="true" />
                    Private event
                </span>
                <div className="pp-launchpad-mark" aria-hidden="true">
                    <span>Pickleball</span>
                    <b>Launchpad</b>
                </div>
            </Link>
            <div className="pp-feature-body">
                <p className="pp-label">Next up</p>
                <h2 className="pp-feature-title">Pickleball Launchpad</h2>
                <p className="pp-feature-summary">A private pickleball event. Mark yourself as interested while we get the next one ready.</p>
                <ul className="pp-feature-details">
                    <li>
                        <CalendarDays aria-hidden="true" />
                        Date to be announced
                    </li>
                    <li>
                        <MapPin aria-hidden="true" />
                        Venue to be announced
                    </li>
                </ul>
                <LaunchpadInterest />
                <Link to={LAUNCHPAD_PATH} className="pp-btn quiet">
                    View event <ArrowRight size={16} strokeWidth={2.4} aria-hidden="true" />
                </Link>
            </div>
        </article>
    );
}

const SPORT: Record<string, string> = { PADEL: 'Padel', PICKLEBALL: 'Pickleball' };

/** A live or upcoming tournament from PlayPass, in the same card as the featured events. */
function EventFeatureCard({ event }: { event: ApiEvent }) {
    const live = event.phase === 'LIVE';
    const to = live ? `/events/${event.slug}/live` : `/events/${event.slug}`;
    const sport = SPORT[event.sport] ?? event.sport;
    const kind = event.eventType === 'MANUAL' ? 'League' : event.eventType === 'TEAM' ? 'Team tournament' : event.format;
    const date = format(new Date(event.eventDate), 'd MMM yyyy');
    const place = [event.venueName, event.venueArea].filter(Boolean).join(', ');
    return (
        <article className="pp-glass pp-feature-event">
            <Link to={to} className="pp-feature-art pp-launchpad-art pp-art-fallback" aria-label={`View ${event.title}`}>
                {event.posterUrl && <img src={event.posterUrl} alt="" loading="lazy" draggable={false} />}
                <span className="pp-feature-status">
                    <span className={`pp-dot ${live ? 'pulse' : event.registrationOpen === false ? 'grey' : 'pulse'}`} />
                    {live ? 'Live now' : event.registrationOpen === false ? 'Sign-ups closed' : 'Sign-ups open'}
                </span>
                {!event.posterUrl && (
                    <div className="pp-launchpad-mark" aria-hidden="true">
                        <span>{sport}</span>
                        <b>{kind}</b>
                    </div>
                )}
            </Link>
            <div className="pp-feature-body">
                <p className="pp-label">{live ? 'Happening now' : `${sport} · ${kind}`}</p>
                <h2 className="pp-feature-title">{event.title}</h2>
                {event.description && <p className="pp-feature-summary">{event.description.length > 140 ? `${event.description.slice(0, 137).trimEnd()}…` : event.description}</p>}
                <ul className="pp-feature-details">
                    <li>
                        <CalendarDays aria-hidden="true" />
                        {event.time ? `${date} · ${event.time}` : date}
                    </li>
                    {place && (
                        <li>
                            <MapPin aria-hidden="true" />
                            {place}
                        </li>
                    )}
                </ul>
                <Link to={to} className={`pp-btn ${live ? 'lime' : 'white'}`}>
                    {live ? 'Follow live' : 'View event'} <ArrowRight size={18} strokeWidth={2.4} aria-hidden="true" />
                </Link>
            </div>
        </article>
    );
}

export default function EventsList() {
    const { data, isLoading } = useQuery({ queryKey: ['events'], queryFn: getEvents });
    const events = (data?.data?.events ?? []).filter((e) => e.slug !== COURT_COLLECTIVE_SLUG);
    const current = [...events.filter((e) => e.phase === 'LIVE'), ...events.filter((e) => e.phase === 'PUBLISHED')];

    return (
        <HomeShell>
            <main>
                <section className="pp-sec pp-hero pp-thero">
                    <p className="pp-label">PlayPass events</p>
                    <h1 className="pp-h1">
                        <span>Tournaments</span>
                        <span className="dim">&amp; socials.</span>
                    </h1>
                    <p className="pp-lead">Good games. New faces. A little competition.</p>
                </section>

                {isLoading ? (
                    <div className="pp-sec flex justify-center">
                        <AnimatedLoader />
                    </div>
                ) : (
                    <section className="pp-feature-list" aria-label="Tournaments">
                        {current.map((e) => (
                            <EventFeatureCard key={e.id} event={e} />
                        ))}
                        <CourtCollectiveCard />
                        <PickleballLaunchpadCard />
                    </section>
                )}
            </main>
        </HomeShell>
    );
}
