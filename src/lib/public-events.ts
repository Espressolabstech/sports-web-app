import {
    getEvents,
    getEventDetail,
    getEventStandings,
    getEventRegistrationByPhone,
    registerForEvent as apiRegisterForEvent,
    confirmEventPayment as apiConfirmEventPayment,
    getRegistrationPhotoUploadUrl,
    getPaymentProofUploadUrl,
} from '../api/adapters/events';

export type EventSkill = 'Beginner' | 'Intermediate' | 'Advance';
export type EventPhase = 'upcoming' | 'live' | 'completed';
export type FillStatusValue = 'open' | 'filling' | 'full';
export type MatchState = 'queued' | 'active' | 'completed';

export interface RosterPlayer {
    id: string;
    name: string;
    skill: EventSkill;
    checkedIn: boolean;
    waitlisted: boolean;
    /** Removed mid-tournament: finishes any current match, then is never scheduled again. */
    removedFromPlay?: boolean;
    createdAt: string;
    isMe?: boolean;
}

/**
 * One match. Americano: a slot in the rolling court queue — progression is
 * driven by `queueIndex` + `state`, not a round lifecycle. Mexicano: every
 * match in a round is `active` at once and only advances when the host
 * closes the round.
 */
export interface EventMatch {
    queueIndex: number;
    roundNumber: number;
    state: MatchState;
    court: number | null;
    teamA: [string, string];
    teamB: [string, string];
    scoreA: number | null;
    scoreB: number | null;
    /** Americano only: set when the score was a literal tie (12-12) and Golden Point is on — carries who took the golden point. */
    goldenPointWinner: 'A' | 'B' | null;
    drawTag: string | null;
}

export interface MexicanoRound {
    roundNumber: number;
    resting: string[];
    closed: boolean;
}

export interface TournamentEvent {
    /** 'team' = fixed-pair team tournament (own pages); anything else is an individual event. */
    eventType?: 'individual' | 'team' | 'manual';
    id: string;
    slug: string;
    title: string;
    description: string;
    venueName: string;
    venueLocation: string;
    sport: string;
    format: string;
    start: Date;
    end: Date;
    capacity: number;
    courts: number;
    roundMinutes: number;
    pointsPerRound: number;
    registrationClosesHours: number;
    registrationOpen?: boolean;
    registrationClosesAt?: Date;
    skillLevel: EventSkill;
    goldenPoint: boolean;
    posterUrl: string;
    priceInr: number;
    phase: EventPhase;
    startedAt: Date | null;
    plannedRounds: number | null;
    /** Americano only: the booked court slot in minutes (90/120/150/180). */
    slotMinutes: number | null;
    /** Americano only: the host's chosen last round ("Finish after this round"). */
    finalRound: number | null;
    /** King of the Court has no rounds, byes or Standard round plan. */
    scheduleMode?: 'STANDARD' | 'NON_STOP' | 'KING_OF_COURT';
    /** Multi-day events only: the last day of play, inclusive. Null means a single-day event. */
    endDate: Date | null;
    /** This event collects a full player profile (photo, level, city, consent, etc.) at registration. */
    registrationProfile: boolean;
    /** Empty before the event is live — the API sends only counts until then. */
    roster: RosterPlayer[];
    /** Players holding a spot (not waitlisted). */
    registeredCount: number;
    waitlistCount: number;
    matches: EventMatch[];
    mexicanoRounds: MexicanoRound[];
    hosts: ApiEventHost[];
}

export interface EventRegistration {
    eventSlug: string;
    entrantId: string;
    name: string;
    phone: string;
    skill: EventSkill;
    ticketCode: string;
    waitlisted: boolean;
    createdAt: string;
    /** "Also register a friend" — a second entrant on the same registration. */
    friend?: {
        entrantId: string;
        name: string;
        phone: string;
        ticketCode: string;
    };
}

const PHASE_TO_CLIENT: Record<string, EventPhase> = {
    PUBLISHED: 'upcoming',
    LIVE: 'live',
    COMPLETED: 'completed',
};

const SKILL_TO_CLIENT: Record<string, EventSkill> = {
    BEGINNER: 'Beginner',
    INTERMEDIATE: 'Intermediate',
    ADVANCED: 'Advance',
};

const SKILL_TO_API: Record<EventSkill, ApiEventEntrant['skill']> = {
    Beginner: 'BEGINNER',
    Intermediate: 'INTERMEDIATE',
    Advance: 'ADVANCED',
};

const STATE_TO_CLIENT: Record<string, MatchState> = {
    QUEUED: 'queued',
    ACTIVE: 'active',
    COMPLETED: 'completed',
};

const combine = (dateISO: string, time: string) => new Date(`${dateISO}T${time}:00`);

const mapMatch = (m: ApiEventMatch): EventMatch => ({
    queueIndex: m.queueIndex,
    roundNumber: m.roundNumber,
    state: STATE_TO_CLIENT[m.state] ?? 'queued',
    court: m.court ?? null,
    teamA: [m.teamAEntrant1Id, m.teamAEntrant2Id],
    teamB: [m.teamBEntrant1Id, m.teamBEntrant2Id],
    scoreA: m.scoreA ?? null,
    scoreB: m.scoreB ?? null,
    goldenPointWinner: m.goldenPointWinner ?? null,
    drawTag: m.drawTag ?? null,
});

const mapMexicanoRound = (r: ApiEventMexicanoRound): MexicanoRound => ({
    roundNumber: r.roundNumber,
    resting: r.resting ?? [],
    closed: Boolean(r.closed),
});

const mapEvent = (e: ApiEvent): TournamentEvent => {
    const dateISO = String(e.eventDate).slice(0, 10);
    const start = combine(dateISO, e.time);
    const end = e.endTime ? combine(dateISO, e.endTime) : new Date(start.getTime() + 3 * 60 * 60 * 1000);

    return {
        id: e.id,
        slug: e.slug,
        title: e.title,
        description: e.description ?? '',
        venueName: e.venueName,
        venueLocation: e.venueArea || e.venueName,
        sport: e.sport,
        format: e.format,
        start,
        end,
        capacity: e.capacity,
        courts: e.courts,
        roundMinutes: e.roundMinutes,
        pointsPerRound: e.pointsPerRound,
        registrationClosesHours: e.registrationClosesHours,
        registrationOpen: e.registrationOpen,
        registrationClosesAt: e.registrationClosesAt ? new Date(e.registrationClosesAt) : undefined,
        skillLevel: SKILL_TO_CLIENT[e.skillLevel] ?? 'Intermediate',
        goldenPoint: Boolean(e.goldenPoint),
        posterUrl: e.posterUrl ?? '',
        priceInr: e.priceInr,
        phase: PHASE_TO_CLIENT[e.phase] ?? 'upcoming',
        startedAt: e.startedAt ? new Date(e.startedAt) : null,
        plannedRounds: e.plannedRounds ?? null,
        slotMinutes: e.slotMinutes ?? null,
        finalRound: e.finalRound ?? null,
        scheduleMode: e.scheduleMode,
        endDate: e.eventEndDate ? new Date(String(e.eventEndDate).slice(0, 10)) : null,
        registrationProfile: Boolean(e.registrationProfile),
        eventType: e.eventType === 'TEAM' ? 'team' : e.eventType === 'MANUAL' ? 'manual' : 'individual',
        roster: e.entrants.map((p) => ({
            id: p.id,
            name: p.name,
            skill: SKILL_TO_CLIENT[p.skill] ?? 'Intermediate',
            checkedIn: p.checkedIn,
            waitlisted: Boolean(p.waitlisted),
            removedFromPlay: Boolean(p.removedFromPlay),
            createdAt: p.createdAt,
        })),
        // Counts come from the API; the event list (and an older API) only
        // sends entrants, so fall back to counting those.
        registeredCount: e.entrantCounts?.registered ?? e.entrants.filter((p) => !p.waitlisted).length,
        waitlistCount: e.entrantCounts?.waitlisted ?? e.entrants.filter((p) => p.waitlisted).length,
        matches: (e.matches ?? []).map(mapMatch),
        mexicanoRounds: (e.mexicanoRounds ?? []).map(mapMexicanoRound),
        hosts: e.hosts,
    };
};

export async function fetchEvents(): Promise<TournamentEvent[]> {
    const res = await getEvents();
    return res.data.events.map(mapEvent);
}

export async function fetchEvent(slug: string): Promise<TournamentEvent | null> {
    try {
        const res = await getEventDetail(slug);
        return mapEvent(res.data.event);
    } catch (error) {
        // Distinguish a real 404 from a client-side mapping bug in the
        // console — both still resolve to the "not found" screen, but a
        // silent mapping failure shouldn't look identical to a missing
        // event when debugging.
        console.error('fetchEvent failed', slug, error);
        return null;
    }
}

/** Entrants actually in the tournament — the waitlist is excluded from fill, matches and standings. */
export function playingRoster(event: TournamentEvent) {
    return event.roster.filter((p) => !p.waitlisted);
}

export function waitlistOf(event: TournamentEvent) {
    return event.roster.filter((p) => p.waitlisted);
}

export function fillStatus(event: TournamentEvent) {
    const filled = event.registeredCount;
    const pct = event.capacity > 0 ? Math.min(100, Math.round((filled / event.capacity) * 100)) : 0;
    const status: FillStatusValue = pct >= 100 ? 'full' : pct >= 60 ? 'filling' : 'open';
    const label = status === 'full' ? 'Full' : status === 'filling' ? 'Filling up' : 'Open';
    return { filled, pct, status, label };
}

export function spotsLeft(event: TournamentEvent) {
    return Math.max(0, event.capacity - event.registeredCount);
}

export function shortName(name: string) {
    return name.trim().split(/\s+/)[0] ?? name;
}

export function nameOf(event: TournamentEvent, entrantId: string) {
    return event.roster.find((p) => p.id === entrantId)?.name ?? 'Player';
}

export function isMexicano(event: TournamentEvent) {
    return event.format.toLowerCase().includes('mexicano');
}

export type TournamentStatus = 'not_started' | 'live' | 'completed';

export function tournamentStatus(event: TournamentEvent): TournamentStatus {
    if (event.phase === 'completed') return 'completed';
    return event.matches.length > 0 ? 'live' : 'not_started';
}

/** Mexicano only: the round currently in play (the highest round number that has matches). */
export function currentMexicanoRound(event: TournamentEvent) {
    if (event.matches.length === 0) return null;
    const roundNumber = Math.max(...event.matches.map((m) => m.roundNumber));
    const matches = event.matches
        .filter((m) => m.roundNumber === roundNumber)
        .sort((a, b) => (a.court ?? 0) - (b.court ?? 0));
    const meta = event.mexicanoRounds.find((r) => r.roundNumber === roundNumber) ?? null;
    return { roundNumber, matches, resting: meta?.resting ?? [], closed: meta?.closed ?? false };
}

export interface StandingsRow {
    playerId: string;
    name: string;
    points: number;
    matchPoints: number;
    bonusPoints: number;
    byePoints: number;
    /** King of the Court: 12 points per game short of the most-played player, added at the end. */
    topUpPoints?: number;
    played: number;
    won: number;
    byes: number;
    rank: number;
}

/**
 * Standings are computed server-side (sports-api's computeStandings) and
 * fetched here rather than re-derived client-side — the scoring rules
 * (byes, golden-point ties) live in exactly one place, so this app never
 * drifts out of sync with the organizer app or the backend.
 */
export async function fetchStandings(slug: string): Promise<StandingsRow[]> {
    const res = await getEventStandings(slug);
    return res.data.standings.map((r) => ({
        playerId: r.playerId,
        name: r.name,
        points: r.points,
        matchPoints: r.matchPoints,
        bonusPoints: r.bonusPoints,
        byePoints: r.byePoints,
        topUpPoints: r.topUpPoints ?? 0,
        played: r.played,
        won: r.won,
        byes: r.byes,
        rank: r.rank,
    }));
}

const localKey = (slug: string) => `bookease-event-reg-${slug}`;

export function getRegistration(slug: string): EventRegistration | null {
    const raw = localStorage.getItem(localKey(slug));
    if (!raw) return null;
    try {
        return JSON.parse(raw) as EventRegistration;
    } catch {
        return null;
    }
}

function saveLocalRegistration(reg: EventRegistration) {
    localStorage.setItem(localKey(reg.eventSlug), JSON.stringify(reg));
    window.dispatchEvent(new Event('bookease-registrations'));
}

export function clearRegistration(slug: string) {
    localStorage.removeItem(localKey(slug));
    window.dispatchEvent(new Event('bookease-registrations'));
}

/** Persists a completed registration (paid, waitlisted, or free entry) as "my pass" on this device. */
export function finalizeRegistration(reg: EventRegistration) {
    saveLocalRegistration(reg);
}

/**
 * Submits the registration form. Free entries and waitlist spots register
 * immediately (`registration` comes back set, `razorpay` is null). A paid
 * entry with a spot open does NOT create a registration yet — only a
 * Razorpay order (`registration` is null, `razorpay` is set) — the caller
 * must complete checkout and call `confirmPayment` to actually create it.
 * This means a cancelled or abandoned checkout never leaves behind an
 * "unpaid" registration occupying a spot.
 */
export async function submitRegistration(
    slug: string,
    data: { name: string; phone: string; skill: EventSkill },
    friend?: { name: string; phone: string },
    detailed?: DetailedRegistrationFields,
): Promise<{
    registration: EventRegistration | null;
    razorpay: ApiEventRazorpayOrder | null;
}> {
    const res = await apiRegisterForEvent(slug, {
        name: data.name,
        phone: data.phone,
        skill: SKILL_TO_API[data.skill],
        friend,
        ...detailed,
    });

    if (!res.data.entrant) {
        return { registration: null, razorpay: res.data.razorpay };
    }

    const registration: EventRegistration = {
        eventSlug: slug,
        entrantId: res.data.entrant.id,
        name: res.data.entrant.name,
        phone: res.data.entrant.phone ?? data.phone,
        skill: data.skill,
        ticketCode: res.data.ticketCode!,
        waitlisted: res.data.waitlisted,
        createdAt: res.data.entrant.createdAt,
        friend:
            res.data.friendEntrant && res.data.friendTicketCode
                ? {
                      entrantId: res.data.friendEntrant.id,
                      name: res.data.friendEntrant.name,
                      phone: res.data.friendEntrant.phone ?? friend?.phone ?? '',
                      ticketCode: res.data.friendTicketCode,
                  }
                : undefined,
    };

    return { registration, razorpay: null };
}

/** Verifies a completed Razorpay payment and only then creates the registration. */
export async function confirmPayment(
    slug: string,
    data: { name: string; phone: string; skill: EventSkill },
    payment: {
        razorpayOrderId: string;
        razorpayPaymentId: string;
        razorpaySignature: string;
    },
    friend?: { name: string; phone: string },
    detailed?: DetailedRegistrationFields,
): Promise<EventRegistration> {
    const res = await apiConfirmEventPayment(slug, {
        name: data.name,
        phone: data.phone,
        skill: SKILL_TO_API[data.skill],
        friend,
        ...detailed,
        ...payment,
    });

    return {
        eventSlug: slug,
        entrantId: res.data.entrant.id,
        name: res.data.entrant.name,
        phone: res.data.entrant.phone ?? data.phone,
        skill: data.skill,
        ticketCode: res.data.ticketCode,
        waitlisted: res.data.waitlisted,
        createdAt: res.data.entrant.createdAt,
        friend:
            res.data.friendEntrant && res.data.friendTicketCode
                ? {
                      entrantId: res.data.friendEntrant.id,
                      name: res.data.friendEntrant.name,
                      phone: res.data.friendEntrant.phone ?? friend?.phone ?? '',
                      ticketCode: res.data.friendTicketCode,
                  }
                : undefined,
    };
}

/**
 * Detailed registration only. Uploads the player's profile photo straight
 * to storage (presigned URL, no login) and returns the public URL to send
 * along with the rest of the registration.
 */
export async function uploadRegistrationPhoto(slug: string, file: Blob): Promise<string> {
    const mimetype = file.type || 'image/jpeg';
    const { data } = await getRegistrationPhotoUploadUrl(slug, mimetype);
    await putToStorage(data.uploadUrl, file, mimetype, 'photo');
    return data.publicUrl;
}

/** Temporary manual-payment path (shared UPI QR, no Razorpay) — uploads the payment screenshot. */
export async function uploadPaymentProof(slug: string, file: Blob): Promise<string> {
    const mimetype = file.type || 'image/jpeg';
    const { data } = await getPaymentProofUploadUrl(slug, mimetype);
    await putToStorage(data.uploadUrl, file, mimetype, 'payment screenshot');
    return data.publicUrl;
}

/** PUTs a file to a presigned URL, turning a network or storage failure into a message the registrant can act on. */
async function putToStorage(uploadUrl: string, file: Blob, mimetype: string, what: string): Promise<void> {
    let res: Response;
    try {
        res = await fetch(uploadUrl, {
            method: 'PUT',
            headers: { 'Content-Type': mimetype },
            body: file,
        });
    } catch {
        throw new Error(`Couldn't upload your ${what}. Check your connection, re-select the image and try again.`);
    }
    if (!res.ok) {
        throw new Error(`Couldn't upload your ${what} (${res.status}). Please try again.`);
    }
}

/**
 * Whether a phone number is already registered for this event — checked
 * server-side so the registration form can stop a duplicate attempt before
 * it ever reaches payment, rather than silently handing back someone
 * else's existing pass.
 */
export async function isPhoneAlreadyRegistered(slug: string, phone: string): Promise<boolean> {
    try {
        await getEventRegistrationByPhone(slug, phone);
        return true;
    } catch {
        return false;
    }
}
