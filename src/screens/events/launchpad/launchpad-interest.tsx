// "Interested" for the private Pickleball Launchpad. One tap per device, saved on PlayPass so the team can see demand.
// No sign-in, sign-up or payment. The card on /events and the event page share it.
import { Check, Plus } from 'lucide-react';
import axios from 'axios';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import config from '../../../config/config';
import { deviceId } from '../../../lib/device-id';

export const LAUNCHPAD_KEY = 'pickleball-launchpad';
export const LAUNCHPAD_PATH = '/events/pickleball-launchpad';

type Interest = { interested: boolean; count: number };
const queryKey = ['event-interest', LAUNCHPAD_KEY];

export function LaunchpadInterest() {
    const queryClient = useQueryClient();
    const { data } = useQuery({
        queryKey,
        queryFn: async () =>
            (await axios.get<{ data: Interest }>(`public/interest/${LAUNCHPAD_KEY}`, { baseURL: config.apiUrl, params: { deviceId: deviceId() } })).data.data,
    });
    const save = useMutation({
        mutationFn: async (interested: boolean) =>
            (await axios.put<{ data: Interest }>(`public/interest/${LAUNCHPAD_KEY}`, { deviceId: deviceId(), interested }, { baseURL: config.apiUrl })).data.data,
        onMutate: (interested) => queryClient.setQueryData<Interest>(queryKey, (prev) => ({ count: prev?.count ?? 0, interested })),
        onSuccess: (next) => queryClient.setQueryData(queryKey, next),
        onError: () => queryClient.invalidateQueries({ queryKey }),
    });
    const interested = Boolean(data?.interested);
    return (
        <>
            <button
                type="button"
                className={`pp-btn ${interested ? 'lime' : 'white'} pp-interest-button`}
                aria-pressed={interested}
                disabled={save.isPending}
                onClick={() => save.mutate(!interested)}
            >
                {interested ? <Check size={19} strokeWidth={2.6} aria-hidden="true" /> : <Plus size={19} strokeWidth={2.4} aria-hidden="true" />}
                {interested ? 'Interested' : 'Mark as interested'}
            </button>
            <p className="pp-interest-note" aria-live="polite">
                {save.isError ? 'Could not save. Try again.' : interested ? 'Interest saved. Tap again to remove it.' : 'No sign-up or payment needed.'}
            </p>
        </>
    );
}
