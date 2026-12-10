import { useQuery } from '@tanstack/react-query';
import { CREDIBILITY_LABEL, credibility, officialLevel, tierFor } from '../rating/padel-rating';
import { getMyRating } from '../rating/rating-api';
import { missingDetails, profileCompletion, sportSummaries, type EngineRating, type Profile } from './player-profile';
import { useProfileData } from './profile-api';

const EMPTY: Profile & { phone: string } = { name: '', city: '', dob: '', gender: '', email: '', instagram: '', sports: [], jersey: '', video: '', events: [], joined: '', phone: '' };

/** The profile as its screens show it: the saved player plus sports, where padel comes from the rating flow. */
export function useProfileView() {
    const { data, isLoading, error } = useProfileData();
    const ratings = useQuery({ queryKey: ['my-padel-rating'], queryFn: getMyRating });
    const profile = data?.profile ?? EMPTY;
    // Padel comes from the rating flow; nothing about it is stored on the profile.
    const rated = ratings.data?.player ?? null;
    const raterLevels = rated ? (ratings.data?.verifications ?? []).map((v) => v.level) : [];
    const padelLevel = rated ? officialLevel(raterLevels) ?? rated.rating.level : null;
    const padel: EngineRating | null =
        padelLevel === null ? null : { rating: padelLevel, level: tierFor(padelLevel).name, source: CREDIBILITY_LABEL[credibility(raterLevels)], raters: raterLevels.length };
    const sports = sportSummaries(profile.sports, { padel });
    const shown = { ...profile, sports: sports.map((x) => ({ sport: x.sport })) };
    return { profile, status: data?.status ?? 'active', sports, missing: missingDetails(shown), completion: profileCompletion(shown), isLoading, error };
}
