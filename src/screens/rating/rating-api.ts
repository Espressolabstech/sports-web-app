// The player's own padel rating on PlayPass. The server scores the answers; this only sends them.
import axios from 'axios';
import apiClient from '../../api/client/apiClient';
import config from '../../config/config';
import { deviceId } from '../../lib/device-id';
import type { Answers, ExternalLevel, RatingResult } from './padel-rating';

export type RatedPlayer = { id: string; name: string; rating: RatingResult; updatedAt: string };
/** Raters stay anonymous to the player: raterId is just a key. */
export type Verification = { playerId: string; raterId: string; level: number; note?: string; at: string };
export type MyRating = { player: RatedPlayer | null; verifications: Verification[] };

type Reply<T> = { data: T };

export const getMyRating = async () => (await apiClient<Reply<MyRating>>({ url: 'rating/me', method: 'GET' })).data;

export const saveMyRating = async (body: { answers: Answers; external: ExternalLevel | null; checks: number[]; adjust: 'same' | 'lower' | 'higher' }) =>
    (await apiClient<Reply<{ player: RatedPlayer }>>({ url: 'rating/me', method: 'PUT', data: body })).data;

export const clearMyRating = async () => apiClient({ url: 'rating/me', method: 'DELETE' });

/** "Interested in coaching": saved on PlayPass so the team can pass it to Padel Duo. */
export const saveCoachingInterest = async () =>
    axios.put(`public/interest/padel-duo-coaching`, { deviceId: deviceId(), interested: true }, { baseURL: config.apiUrl });
