// Which "Up next" state the homepage shows. Display-only: reads the same event list as /events and changes nothing.
import type { TournamentEvent } from '../../lib/public-events';

export type UpNextState = 'live' | 'open' | 'profile' | 'quiet';
export const UP_NEXT_STATES: UpNextState[] = ['live', 'open', 'profile', 'quiet'];

export type HomeEvent = {
    slug: string;
    title: string;
    sport: string;
    line: string;
    date: Date;
    place: string;
    price: number;
    per: 'player' | 'team';
    /** Americano/Mexicano events have player standings the live card can show. */
    scored: boolean;
    phase: 'upcoming' | 'live' | 'completed';
    /** Signs-ups are open (upcoming events only). */
    open: boolean;
    live?: { stage: string; lead: { name: string; score: number }; trail: { name: string; score: number } };
};

const time = (e: HomeEvent) => (Number.isNaN(e.date.getTime()) ? Infinity : e.date.getTime());

/** Live, then an event open for sign-ups, then the profile prompt for signed-out visitors, then nothing open. */
export function pickUpNext(events: HomeEvent[], signedIn: boolean, override?: string | null): { state: UpNextState; event?: HomeEvent } {
    const live = events.find((e) => e.phase === 'live');
    const open = events.filter((e) => e.phase === 'upcoming' && e.open).sort((a, b) => time(a) - time(b))[0];
    if (override && (UP_NEXT_STATES as string[]).includes(override)) {
        const state = override as UpNextState;
        return { state, event: state === 'live' ? (live ?? open ?? events[0]) : state === 'open' ? (open ?? live ?? events[0]) : undefined };
    }
    if (live) return { state: 'live', event: live };
    if (open) return { state: 'open', event: open };
    return { state: signedIn ? 'quiet' : 'profile' };
}

/**
 * The phase as the homepage should show it: an event still marked upcoming is live on its day, until it ends.
 * (A host often never switches an event to live, so the date and time decide.)
 */
function phaseByTime(e: TournamentEvent, now: number): HomeEvent['phase'] {
    if (e.phase !== 'upcoming') return e.phase;
    const dayStart = new Date(e.start);
    dayStart.setHours(0, 0, 0, 0);
    const end = e.end.getTime();
    return !Number.isNaN(end) && now >= dayStart.getTime() && now < end ? 'live' : 'upcoming';
}

const firstSentence = (text: string) => text.trim().split(/(?<=[.!?])\s/)[0] ?? '';

/** The events /events lists, reduced to what the homepage card shows. */
export function homeEvents(events: TournamentEvent[], now = Date.now()): HomeEvent[] {
    return events.map((e) => ({
        slug: e.slug,
        title: e.title,
        sport: e.sport,
        line: firstSentence(e.description ?? '') || e.format,
        date: e.start,
        place: [e.venueName, e.venueLocation].filter(Boolean).join(', '),
        price: e.priceInr,
        per: e.eventType === 'team' ? 'team' : 'player',
        scored: !e.eventType || e.eventType === 'individual',
        phase: phaseByTime(e, now),
        // An event whose day has passed is no longer open for sign-ups, whatever the server's phase says.
        open: e.registrationOpen !== false && !(e.end.getTime() < now),
    }));
}
