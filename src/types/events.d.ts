declare global {
    interface ApiEventHost {
        name: string;
        phone?: string;
        instagram?: string;
        photoUrl?: string;
        description?: string;
    }

    interface ApiEventEntrant {
        id: string;
        eventId: string;
        name: string;
        phone: string | null;
        skill: 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';
        paid: boolean;
        checkedIn: boolean;
        /** Registered after capacity was full. Never scheduled, never on standings — until the organizer promotes them. */
        waitlisted: boolean;
        removedFromPlay?: boolean;
        source: 'REGISTRATION' | 'WALK_IN';
        createdAt: string;
        updatedAt: string;
    }

    /**
     * A match. Americano: a slot in the rolling court queue — progression is
     * driven by `queueIndex` + `state`, not a round lifecycle. Mexicano:
     * every match in a round is `ACTIVE` at once and only advances when the
     * host closes the round (see `ApiEventMexicanoRound`).
     */
    interface ApiEventMatch {
        id: string;
        eventId: string;
        queueIndex: number;
        /** Display grouping (e.g. "Round 3"). For Mexicano this IS the round the match belongs to. */
        roundNumber: number;
        state: 'QUEUED' | 'ACTIVE' | 'COMPLETED';
        court: number | null;
        teamAEntrant1Id: string;
        teamAEntrant2Id: string;
        teamBEntrant1Id: string;
        teamBEntrant2Id: string;
        scoreA: number | null;
        scoreB: number | null;
        /** Americano only: set when the score was a literal tie (12-12) and Golden Point is on — carries who took the golden point. */
        goldenPointWinner: 'A' | 'B' | null;
        /** Mexicano only: the pairing rule that produced this match, e.g. "Random draw" or "1st + 4th v 2nd + 3rd". */
        drawTag: string | null;
    }

    /** Mexicano only: one row per round — who's sitting out, and whether it's closed (scores locked, next round drawn). */
    interface ApiEventMexicanoRound {
        id: string;
        eventId: string;
        roundNumber: number;
        resting: string[];
        closed: boolean;
    }

    interface ApiEvent {
        id: string;
        organizerId: string;
        slug: string;
        title: string;
        description: string | null;
        sport: 'PADEL' | 'PICKLEBALL';
        format: string;
        venueName: string;
        venueArea: string | null;
        eventDate: string;
        time: string;
        endTime: string | null;
        capacity: number;
        courts: number;
        roundMinutes: number;
        pointsPerRound: number;
        registrationClosesHours: number;
        registrationOpen?: boolean;
        registrationClosesAt?: string;
        /** One tournament is hosted for exactly one skill level. */
        skillLevel: ApiEventEntrant['skill'];
        /** When on, a match can't be tied — the winning pair earns +2 bonus points. */
        goldenPoint: boolean;
        posterUrl: string | null;
        priceInr: number;
        upiId: string | null;
        phase: 'DRAFT' | 'PUBLISHED' | 'LIVE' | 'COMPLETED';
        startedAt: string | null;
        plannedRounds: number | null;
        /** Americano only: the booked court slot in minutes (90/120/150/180). */
        slotMinutes: number | null;
        /** Americano only: the host's chosen last round ("Finish after this round"). */
        finalRound: number | null;
        scheduleMode?: 'STANDARD' | 'NON_STOP' | 'KING_OF_COURT';
        /** Multi-day events only: the last day of play, inclusive. Null means a single-day event. */
        eventEndDate: string | null;
        /** Opt-in: this event collects a full player profile (photo, level, city, consent, etc.) at registration. */
        registrationProfile: boolean;
        /** TEAM = fixed-pair team tournament (own pages); INDIVIDUAL / missing = original events. */
        eventType?: 'INDIVIDUAL' | 'TEAM' | 'MANUAL';
        /** Registered teams (team tournaments). */
        _count?: { teams: number };
        createdAt: string;
        updatedAt: string;
        /** Event detail: empty until the event is live (no public player list before play). */
        entrants: ApiEventEntrant[];
        /** Event detail: spots taken / waitlisted, sent instead of the player list. */
        entrantCounts?: { registered: number; waitlisted: number };
        matches: ApiEventMatch[];
        mexicanoRounds: ApiEventMexicanoRound[];
        hosts: ApiEventHost[];
    }

    interface ApiEventListData {
        events: ApiEvent[];
    }

    interface ApiEventDetailData {
        event: ApiEvent;
    }

    interface ApiStandingsRow {
        playerId: string;
        name: string;
        points: number;
        matchPoints: number;
        bonusPoints: number;
        byePoints: number;
        played: number;
        won: number;
        byes: number;
        rank: number;
        topUpPoints?: number;
    }

    interface ApiEventStandingsData {
        standings: ApiStandingsRow[];
    }

    interface ApiFriendRegistrant {
        name: string;
        phone: string;
    }

    /** Only sent for events with `registrationProfile` on; ignored otherwise. */
    interface DetailedRegistrationFields {
        email?: string;
        photoUrl?: string;
        consent?: boolean;
        consentVersion?: string;
        profile?: Record<string, unknown>;
        /** Auction-entry flow only — confirms the entrant immediately, no Razorpay step. */
        skipPayment?: boolean;
    }

    interface RegisterForEventBody extends DetailedRegistrationFields {
        name: string;
        phone: string;
        skill?: ApiEventEntrant['skill'];
        /** "Also register a friend" — a second entrant on the same submission. */
        friend?: ApiFriendRegistrant;
    }

    interface ApiEventRazorpayOrder {
        orderId: string;
        amount: number;
        currency: string;
        keyId: string;
    }

    interface ApiEventRegistrationData {
        // null while a paid registration is still waiting on payment —
        // the entrant is only created once confirmPayment verifies it.
        entrant: ApiEventEntrant | null;
        ticketCode: string | null;
        waitlisted: boolean;
        pending: boolean;
        razorpay: ApiEventRazorpayOrder | null;
        friendEntrant: ApiEventEntrant | null;
        friendTicketCode: string | null;
    }

    interface ConfirmEventPaymentBody extends DetailedRegistrationFields {
        name: string;
        phone: string;
        skill?: ApiEventEntrant['skill'];
        friend?: ApiFriendRegistrant;
        razorpayOrderId: string;
        razorpayPaymentId: string;
        razorpaySignature: string;
    }

    interface RegistrationPhotoUploadUrlData {
        uploadUrl: string;
        publicUrl: string;
    }

    interface ApiEventPaymentConfirmationData {
        entrant: ApiEventEntrant;
        ticketCode: string;
        waitlisted: boolean;
        friendEntrant: ApiEventEntrant | null;
        friendTicketCode: string | null;
    }

    interface ApiEventRegistrationLookupData {
        entrant: ApiEventEntrant;
        ticketCode: string;
    }

    interface ApiHostPreviewPlayer {
        id: string;
        name: string;
        email: string | null;
        photoUrl: string | null;
        contact: string | null;
        sports: string[];
        padelLevel: string | null;
        pickleballLevel: string | null;
        interest: string | null;
        dayAvailability: string[];
        registeredAt: string;
        paymentMethod: string | null;
        paymentProofUrl: string | null;
        paymentUpiRef: string | null;
        instagram: string | null;
        age: number | null;
        gender: string | null;
        city: string | null;
        jersey: string | null;
        achievements: string | null;
        videoLink: string | null;
    }

    interface ApiHostPreviewData {
        event: {
            title: string;
            eventDate: string;
            eventEndDate: string | null;
            venueName: string;
            priceInr: number;
        };
        metrics: {
            totalPlayers: number;
            collectedInr: number;
        };
        players: ApiHostPreviewPlayer[];
    }
}

export {};
