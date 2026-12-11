// The player's registration on PlayPass. The server checks every rule; payment still goes through the existing Razorpay endpoints.
import apiClient from '../../../api/client/apiClient';
import type { RatingSource, RegistrationConfig } from './registration-fields';

type Reply<T> = { data: T };

export interface RegEventSummary {
    slug: string;
    title: string;
    sport: 'Pickleball' | 'Padel';
    eventType: string;
    phase: string;
    priceInr: number;
    eventDate: string;
    eventEndDate: string | null;
    time: string;
    venueName: string;
    venueArea: string | null;
    logoUrl: string | null;
}

export interface RegPlayer {
    id: string;
    name: string;
    phone?: string;
    photoUrl: string | null;
    level: string;
    ratingSource: RatingSource;
    ratingRef?: string;
    ratingVerified: boolean;
    availability: string;
    experience: string;
    teamId: string | null;
    paid: boolean;
    waitlisted: boolean;
    confirmed: boolean;
    refund: { status: 'Requested' | 'Rejected' | 'Refunded'; reason: string | null; note?: string | null } | null;
    amountInr: number;
}

export interface MyRegistration {
    event: RegEventSummary;
    config: RegistrationConfig;
    teams: { id: string; name: string; logoUrl: string | null }[];
    me: {
        phone: string;
        name: string;
        photoUrl: string | null;
        padelLevel: number | null;
        player: RegPlayer | null;
        registered: boolean;
        ticketCode: string | null;
        nominatedTeamId: string | null;
        canRequestRefund: boolean;
    };
}

export interface RegForm {
    name: string;
    photoUrl: string | null;
    level: string;
    ratingSource: RatingSource;
    ratingRef: string;
    availability: string;
    experience: string;
    consent: boolean;
}

export type SaveReply =
    | { registered: true; razorpay: null }
    | {
          entrant: { id: string; name: string; phone: string | null; createdAt: string } | null;
          ticketCode: string | null;
          waitlisted: boolean;
          pending: boolean;
          razorpay: { orderId: string; amount: number; currency: string; keyId: string } | null;
      };

export const fetchMyRegistration = async (slug: string) => (await apiClient<Reply<MyRegistration>>({ url: `player/events/${slug}/registration`, method: 'GET' })).data;
export const saveMyRegistration = async (slug: string, form: RegForm) => (await apiClient<Reply<SaveReply>>({ url: `player/events/${slug}/registration`, method: 'PUT', data: form })).data;
export const requestRefund = async (slug: string, reason?: string) => apiClient({ url: `player/events/${slug}/registration/refund`, method: 'POST', data: { reason } });
