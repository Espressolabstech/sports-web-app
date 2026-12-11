// A Manual tournament's landing page on the shared event template: host logo, rotating partners, essentials, one action.
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight } from 'lucide-react';
import { format } from 'date-fns';
import { AnimatedLoader } from '../../../components/AnimatedLoader';
import { EventLandingTemplate } from '../../../components/home-shell/EventLandingTemplate';
import { eventStart, fetchManualLeague } from './api';

export default function ManualLanding() {
    const { slug = '' } = useParams();
    const { data, isLoading, isError } = useQuery({ queryKey: ['manual-league-public', slug], queryFn: () => fetchManualLeague(slug), enabled: Boolean(slug) });
    if (isLoading) return <div className="flex min-h-screen items-center justify-center bg-background"><AnimatedLoader /></div>;
    if (isError || !data) {
        return (
            <EventLandingTemplate back="/events" title="Tournament not found" kicker="PlayPass" open={false} statusLabel="Not published"
                partners={[]} date={{ primary: 'Date', secondary: '—' }} place={{ primary: 'Venue', secondary: '—' }}
                aboutTitle="This tournament isn't available." about="It may not be published yet." cta={{ label: 'All tournaments', to: '/events' }} />
        );
    }
    const { event, sponsors, league } = data;
    const start = eventStart(event);
    const live = event.phase === 'LIVE' || league.matches.length > 0;
    const done = event.phase === 'COMPLETED';
    const open = event.phase === 'PUBLISHED' && !live;
    const followLive = (
        <Link to={`/events/${slug}/live`} className={`pp-btn ${live || done ? 'lime' : 'quiet'}`}>
            {done ? 'See results' : live ? 'Follow live' : 'Table and fixtures'} <ArrowRight size={18} strokeWidth={2.4} aria-hidden="true" />
        </Link>
    );
    return (
        <EventLandingTemplate
            back="/events"
            logo={event.logoUrl ?? undefined}
            title={event.title}
            kicker={`${league.teams.length ? `${league.teams.length} teams` : 'League'} · ${format(start, 'EEE d MMM')}`}
            open={open || live}
            statusLabel={done ? 'Finished' : live ? 'Live now' : 'Sign-ups open'}
            partners={sponsors.map((s) => ({ id: s.id, name: s.name, tag: s.tag, logo: s.logo || undefined }))}
            date={{ primary: format(start, 'EEEE, d MMMM'), secondary: event.time ? format(start, 'h:mm a') : 'Time to be announced' }}
            place={{ primary: event.venueName || 'Venue', secondary: event.venueArea || 'To be announced' }}
            aboutTitle="About this tournament"
            about={event.description || 'Teams, fixtures, scores and the table, all in one place.'}
            price={open && event.priceInr > 0 ? { label: 'Entry', note: 'Per player', amount: `₹${event.priceInr.toLocaleString('en-IN')}` } : undefined}
            cta={open ? { label: 'Register', to: `/events/${slug}/register` } : undefined}
            action={followLive}
        />
    );
}
