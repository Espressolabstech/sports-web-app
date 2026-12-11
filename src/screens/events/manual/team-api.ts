// A Manual tournament's team contact: sign in with the mobile number the host saved for the team (OTP), then set line-ups.
import { leagueRequest, setLeagueTeamToken } from '../../../lib/league-api';
import type { League } from './lib/team-league';
import type { ManualPublicEvent, ManualPublicPlayer } from './api';

export type ManualTeamView = {
    event: ManualPublicEvent & { host?: { name: string; logoUrl: string | null } | null };
    league: League;
    version: number;
    players: ManualPublicPlayer[];
    /** The signed-in team's own players with their levels (what the match rules check). */
    squad: { id: string; padelLevel: string | null; pickleballLevel: string | null }[];
    me: { teamId: string; name: string; user: string | null };
};

const base = (slug: string) => `public/events/${encodeURIComponent(slug)}/manual-league`;

export const sendTeamCode = (slug: string, phone: string) => leagueRequest(slug, 'POST', `${base(slug)}/team-login`, { phone });

export async function verifyTeamCode(slug: string, phone: string, otp: string) {
    const out = await leagueRequest<{ token: string; teamId: string }>(slug, 'POST', `${base(slug)}/team-verify`, { phone, otp });
    setLeagueTeamToken(slug, out.token);
    return out;
}

export const signOutTeam = (slug: string) => setLeagueTeamToken(slug, null);

export const fetchTeamView = (slug: string) => leagueRequest<ManualTeamView>(slug, 'GET', `${base(slug)}/team`);

/** A draft, or confirmed (the server refuses a confirm that is incomplete or breaks a match rule). */
export const saveTeamLineupRequest = (slug: string, tieId: string, spots: Record<string, string[]>, confirm: boolean) =>
    leagueRequest<{ league: League; version: number }>(slug, 'PUT', `${base(slug)}/team/ties/${encodeURIComponent(tieId)}/lineup`, { spots, confirm });
