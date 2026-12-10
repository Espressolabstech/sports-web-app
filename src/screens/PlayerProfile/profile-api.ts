// The player's events profile on PlayPass. The server checks everything; PlayPass Verified events come from real entries.
import axios from 'axios';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import apiClient from '../../api/client/apiClient';
import type { PastEvent, Profile } from './player-profile';

export type ServerProfile = Profile & { phone: string };
export type ProfileData = { status: 'active' | 'disabled'; profile: ServerProfile };
type Reply<T> = { data: T };

export const PROFILE_KEY = ['player-profile'];

export function useProfileData() {
    const { data, isLoading, error } = useQuery({ queryKey: PROFILE_KEY, queryFn: async () => (await apiClient<Reply<ProfileData>>({ url: 'player/profile', method: 'GET' })).data });
    return { data, isLoading, error };
}

/** Puts a fresh server reply into the cache so every profile screen shows it at once. */
export function useSetProfile() {
    const queryClient = useQueryClient();
    return (next: ProfileData) => queryClient.setQueryData(PROFILE_KEY, next);
}

export type ProfileSave = Omit<Profile, 'events' | 'joined' | 'photo'> & { photo: string | null };
export const saveProfileDetails = async (body: ProfileSave) => (await apiClient<Reply<ProfileData>>({ url: 'player/profile', method: 'PUT', data: body })).data;

/** Only the player's own events are sent; PlayPass Verified ones are added by the server. */
export const saveSelfEvents = async (events: PastEvent[]) =>
    (await apiClient<Reply<ProfileData>>({ url: 'player/profile/events', method: 'PUT', data: { events: events.filter((e) => e.origin === 'self') } })).data;

export const setAccountStatus = async (status: 'active' | 'disabled') => apiClient({ url: 'player/account/status', method: 'PUT', data: { status } });
export const deleteAccount = async () => apiClient({ url: 'player/account', method: 'DELETE', data: { confirm: 'delete' } });

/** Square-crops the picked image in the browser (largest centred square, 800 px) and uploads it to PlayPass storage. */
export async function uploadPhoto(file: File): Promise<string> {
    const bitmap = await createImageBitmap(file);
    const side = Math.min(bitmap.width, bitmap.height);
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = Math.min(800, side);
    canvas.getContext('2d')!.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob>((ok, no) => canvas.toBlob((b) => (b ? ok(b) : no(new Error('Could not read that photo'))), 'image/jpeg', 0.88));
    const { uploadUrl, publicUrl } = (await apiClient<Reply<{ uploadUrl: string; publicUrl: string }>>({ url: 'player/profile/photo-upload-url', method: 'POST', data: { mimetype: 'image/jpeg' } })).data;
    await axios.put(uploadUrl, blob, { headers: { 'Content-Type': 'image/jpeg' } });
    return publicUrl;
}
