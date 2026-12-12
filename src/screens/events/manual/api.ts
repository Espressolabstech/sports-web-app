// The public read of a Manual tournament: names and photos only, line-ups hidden until each round locks.
import axios from 'axios';
import config from '../../../config/config';
import type { League } from './lib/team-league';
import type { EventSponsor } from './lib/event-sponsors';

export type ManualPublicEvent = {
    id: string;
    slug: string;
    title: string;
    description: string | null;
    priceInr: number;
    venueName: string | null;
    venueArea: string | null;
    dateISO: string;
    time: string | null;
    logoUrl: string | null;
    phase: string;
};

export type ManualPublicPlayer = { id: string; name: string; photoUrl: string | null; gender: string | null; padelLevel?: string | null; pickleballLevel?: string | null };

export type ManualPublicView = { event: ManualPublicEvent; sponsors: EventSponsor[]; league: League; players: ManualPublicPlayer[] };

export async function fetchManualLeague(slug: string): Promise<ManualPublicView> {
    const res = await axios.get(`public/events/${encodeURIComponent(slug)}/manual-league`, { baseURL: config.apiUrl });
    return (res.data as { data: ManualPublicView }).data;
}

/** The day and start time as a local date (the event's time is "HH:mm"). */
export function eventStart(event: Pick<ManualPublicEvent, 'dateISO' | 'time'>): Date {
    const [h, m] = (event.time ?? '00:00').split(':').map(Number);
    const d = new Date(`${event.dateISO}T00:00:00`);
    d.setHours(h || 0, m || 0, 0, 0);
    return d;
}
