/** How each registration detail is asked. Shared by the player's form (and mirrored in the host's settings) so both describe the same thing. */
export type ExtraKey = 'photo' | 'availability' | 'experience';
export type FieldMode = 'off' | 'optional' | 'required';
export type Preset = 'Basic' | 'Basic Plus' | 'Advanced';
export type RatingSource = 'Self-rated' | 'PlayPass self-rated' | 'DUPR' | 'Not rated yet';

export interface RegistrationConfig {
    preset: Preset;
    photo: FieldMode;
    availability: FieldMode;
    experience: FieldMode;
    rosterMode: 'exact' | 'range';
    minimum: number;
    maximum: number;
    registrationOpen: boolean;
    selectionOpen: boolean;
}

export const EXTRAS: ExtraKey[] = ['photo', 'availability', 'experience'];

/** Tournament days players tick for availability: every day from the start date to the end date. */
export function eventDays(start: string | Date, end?: string | Date | null) {
    const first = new Date(start);
    const last = end ? new Date(end) : first;
    const days: string[] = [];
    for (let d = new Date(first); d <= last && days.length < 14; d.setDate(d.getDate() + 1))
        days.push(d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }).replace(',', ''));
    return days.length ? days : [first.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }).replace(',', '')];
}

export const EXPERIENCE_QUESTIONS = [
    { label: 'How long have you been playing?', short: 'Time playing', options: ['Under 6 months', '6–12 months', '1–3 years', '3+ years'] },
    { label: 'How often do you play?', short: 'How often they play', options: ['Now and then', 'Once a week', '2–3 times a week', '4+ times a week'] },
    { label: 'Tournaments played so far', short: 'Tournaments played', options: ['None yet', '1–3', '4–10', '10+'] },
] as const;

/** Experience answers are stored as one line, in question order. */
export const splitExperience = (value?: string) =>
    EXPERIENCE_QUESTIONS.map((q, i) => {
        const part = (value ?? '').split(' · ')[i];
        return (q.options as readonly string[]).includes(part) ? part : '';
    });
export const joinExperience = (parts: string[]) => (parts.some(Boolean) ? parts.join(' · ') : '');
export const experienceComplete = (value?: string) => splitExperience(value).every(Boolean);

export const splitDays = (days: string[], value?: string) => days.filter((d) => (value ?? '').split(', ').includes(d));

/** Placeholder pickleball questions; the real assessment is still to be designed. */
export const PICKLEBALL_ESTIMATE = [
    { q: 'How long have you been playing?', a: ['Just getting started', 'Under a year', '1–3 years', '3+ years'] },
    { q: 'Your serves and returns', a: ['Getting them in is hit and miss', 'Mostly in, not much placement', 'Deep and consistent', 'Placed with pace and spin'] },
    { q: 'Dinking at the kitchen line', a: ['I stay away from the kitchen', 'A few dinks before an error', 'I can hold long dink rallies', 'I move opponents and attack the right ball'] },
    { q: 'Your third shot', a: ['I just hit it back', 'Trying drops, not reliable yet', 'A dependable drop or drive', 'I pick drop or drive to suit the point'] },
    { q: 'Where you compete', a: ['Social games only', 'Club round robins', 'Local tournaments', 'I regularly place at tournaments'] },
];
/** Maps five 0–3 answers onto 2.00–5.00 in quarter steps. */
export const estimatePickleballLevel = (answers: number[]) => (2 + Math.round((answers.reduce((a, b) => a + b, 0) / 15) * 12) / 4).toFixed(2);

export function profileCompletion(p: { name: string; level: string; ratingSource: string; photoUrl?: string | null; availability: string; experience: string }, c: RegistrationConfig) {
    const values = [
        Boolean(p.name),
        true,
        c.preset === 'Basic' || Boolean(p.level) || p.ratingSource === 'Not rated yet',
        ...EXTRAS.filter((k) => c[k] !== 'off').map((k) => (k === 'photo' ? Boolean(p.photoUrl) : k === 'experience' ? experienceComplete(p.experience) : Boolean(p[k].trim()))),
    ];
    return Math.round((values.filter(Boolean).length / values.length) * 100);
}
