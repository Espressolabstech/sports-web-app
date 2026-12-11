// Player registration for every individual and Manual event (from the prototype's PlayerRegistration).
// Mobile is verified with the normal PlayPass login; the server checks every rule and payment stays on Razorpay.
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { ArrowLeft, ArrowRight, BadgeCheck, Camera, Check, ChevronRight, Lock, ReceiptText, ScanFace, ShieldCheck, SlidersHorizontal, Sparkles, Ticket, Trophy, UserRound } from 'lucide-react';
import { Button } from '../../../components/ui/button';
import { AnimatedLoader } from '../../../components/AnimatedLoader';
import { fetchEvent, confirmPayment, finalizeRegistration } from '../../../lib/public-events';
import { userLogin, verifyOtp } from '../../../api/adapters/auth';
import { getToken, setToken } from '../../../utils/cookies.helpers';
import { uploadPhoto } from '../../PlayerProfile/profile-api';
import { Avatar, currency, RegSheet, RegShell, StatusPill, TextField, Tick, ratingLabel } from './reg-ui';
import {
    EXPERIENCE_QUESTIONS,
    EXTRAS,
    PICKLEBALL_ESTIMATE,
    estimatePickleballLevel,
    eventDays,
    experienceComplete,
    joinExperience,
    profileCompletion,
    splitDays,
    splitExperience,
    type ExtraKey,
} from './registration-fields';
import { fetchMyRegistration, requestRefund, saveMyRegistration, type MyRegistration, type RegForm } from './registration-api';

type Step = 'mobile' | 'otp' | 'name' | 'photo' | 'game' | 'more' | 'review';

const TITLES: Record<Step, string> = {
    mobile: 'Mobile number',
    otp: 'Verify mobile',
    name: 'Your name',
    photo: 'Your photo',
    game: 'Your game',
    more: 'A few details',
    review: 'Review & pay',
};

const empty: RegForm = { name: '', photoUrl: null, level: '', ratingSource: 'Not rated yet', ratingRef: '', availability: '', experience: '', consent: false };
const DRAFT = 'registration-player-draft';

function Question({ label, optional, children }: { label: string; optional?: boolean; children: ReactNode }) {
    return (
        <div role="group" aria-label={label}>
            <p className="mb-2.5 text-sm font-medium">
                {label}
                {optional && <span className="ml-2 text-xs font-normal text-muted-foreground">Optional</span>}
            </p>
            {children}
        </div>
    );
}

function Chips({ options, value, onChange }: { options: readonly string[]; value: string; onChange: (value: string) => void }) {
    return (
        <div className="grid grid-cols-2 gap-2">
            {options.map((o) => (
                <Button variant="outline" type="button" key={o} aria-pressed={value === o} onClick={() => onChange(value === o ? '' : o)} className="rd-choice h-auto min-h-12 whitespace-normal rounded-lg px-3 text-sm font-semibold">
                    {o}
                </Button>
            ))}
        </div>
    );
}

/** Pick a photo: square-cropped from the centre and uploaded to PlayPass. */
function PhotoField({ value, onChange }: { value: string | null; onChange: (url: string) => void }) {
    const input = useRef<HTMLInputElement>(null);
    const [busy, setBusy] = useState(false);
    const pick = async (file?: File) => {
        if (!file) return;
        if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024) return toast.error('Choose a JPG, PNG or WebP under 5 MB.');
        setBusy(true);
        try {
            onChange(await uploadPhoto(file));
        } catch {
            toast.error('Could not upload the photo. Try again.');
        } finally {
            setBusy(false);
            if (input.current) input.current.value = '';
        }
    };
    return (
        <div className="flex items-center gap-4">
            {value ? (
                <img src={value} alt="Your photo" className="h-24 w-24 rounded-full object-cover" />
            ) : (
                <div className="flex h-24 w-24 items-center justify-center rounded-full bg-muted text-muted-foreground">
                    <Camera className="h-7 w-7" />
                </div>
            )}
            <div>
                <input ref={input} aria-label="Profile photo" type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => pick(e.target.files?.[0])} />
                <Button variant="outline" type="button" disabled={busy} onClick={() => input.current?.click()}>
                    <Camera />
                    {busy ? 'Uploading…' : value ? 'Change photo' : 'Upload photo'}
                </Button>
                <p className="mt-2 text-xs text-muted-foreground">JPG, PNG, WebP · Up to 5 MB · Cropped to a circle</p>
            </div>
        </div>
    );
}

function ExtraInput({ field, form, days, optional, change }: { field: ExtraKey; form: RegForm; days: string[]; optional: boolean; change: (d: Partial<RegForm>) => void }) {
    if (field === 'photo')
        return (
            <Question label="Profile photo" optional={optional}>
                <PhotoField value={form.photoUrl} onChange={(photoUrl) => change({ photoUrl })} />
            </Question>
        );
    if (field === 'availability') {
        const picked = splitDays(days, form.availability);
        return (
            <Question label="Which days can you play?" optional={optional}>
                <div className="space-y-2">
                    {days.map((day) => (
                        <label key={day} className="flex min-h-14 cursor-pointer items-center gap-3 rounded-xl border border-border bg-card px-4">
                            <Tick label={day} checked={picked.includes(day)} onChange={(v) => change({ availability: days.filter((d) => (d === day ? v : picked.includes(d))).join(', ') })} />
                            <span className="font-semibold">{day}</span>
                        </label>
                    ))}
                </div>
            </Question>
        );
    }
    const parts = splitExperience(form.experience);
    return (
        <div className="space-y-6">
            {EXPERIENCE_QUESTIONS.map((q, i) => (
                <Question key={q.label} label={q.label} optional={optional}>
                    <Chips options={q.options} value={parts[i]} onChange={(v) => change({ experience: joinExperience(parts.map((x, n) => (n === i ? v : x))) })} />
                </Question>
            ))}
        </div>
    );
}

const filled = (f: RegForm, key: ExtraKey) => (key === 'experience' ? experienceComplete(f.experience) : key === 'photo' ? Boolean(f.photoUrl) : Boolean(f[key].trim()));

function LegalSheet({ doc, onClose }: { doc: '' | 'terms' | 'privacy'; onClose: () => void }) {
    return (
        <RegSheet title={doc === 'privacy' ? 'Privacy Policy' : 'Terms & Conditions'} open={Boolean(doc)} onClose={onClose} className="rd-player-flow">
            <p className="text-sm leading-relaxed text-muted-foreground">
                {doc === 'privacy'
                    ? 'PlayPass uses your mobile number, name and playing details to run your registration and share your player profile with the event host and its teams.'
                    : 'By registering you agree to the event rules, the host’s selection process and the full-refund policy for players who are not selected.'}
            </p>
            <Button className="mt-6 h-12 w-full" onClick={onClose}>
                Close
            </Button>
        </RegSheet>
    );
}

function Estimator({ open, onClose, onResult }: { open: boolean; onClose: () => void; onResult: (level: string) => void }) {
    const [answers, setAnswers] = useState<number[]>([]);
    useEffect(() => {
        if (open) setAnswers([]);
    }, [open]);
    const total = PICKLEBALL_ESTIMATE.length;
    const current = PICKLEBALL_ESTIMATE[answers.length];
    const level = current ? '' : estimatePickleballLevel(answers);
    return (
        <RegSheet title="Gauge my level" open={open} onClose={onClose} className="rd-player-flow">
            <div className="mb-6 flex gap-1" aria-label="Progress">
                {PICKLEBALL_ESTIMATE.map((x, i) => (
                    <span key={x.q} className={`h-1 flex-1 rounded ${i < answers.length || (i === answers.length && current) ? 'bg-foreground' : 'bg-muted'}`} />
                ))}
            </div>
            {current ? (
                <>
                    <p className="text-xs text-muted-foreground">
                        Step {answers.length + 1} of {total}
                    </p>
                    <h3 className="mb-5 mt-2 text-2xl font-bold">{current.q}</h3>
                    <div className="space-y-2">
                        {current.a.map((a, i) => (
                            <Button variant="outline" type="button" key={a} onClick={() => setAnswers([...answers, i])} className="rd-choice flex h-auto min-h-14 w-full items-center justify-between gap-3 whitespace-normal rounded-lg px-4 py-3 text-left font-semibold">
                                {a}
                                <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                            </Button>
                        ))}
                    </div>
                    {answers.length > 0 && (
                        <Button variant="ghost" className="mt-4 h-12 w-full" onClick={() => setAnswers(answers.slice(0, -1))}>
                            <ArrowLeft />
                            Previous question
                        </Button>
                    )}
                </>
            ) : (
                <div className="py-4 text-center">
                    <p className="text-sm text-muted-foreground">Your estimated level</p>
                    <p className="mt-2 text-6xl font-bold">{level}</p>
                    <p className="mt-3 text-sm text-muted-foreground">Shown to teams as PlayPass self-rated.</p>
                    <Button className="rd-confirm mt-6 h-14 w-full font-semibold" onClick={() => onResult(level)}>
                        Use this level
                    </Button>
                    <Button variant="ghost" className="mt-2 h-12 w-full" onClick={() => setAnswers([])}>
                        Start again
                    </Button>
                </div>
            )}
        </RegSheet>
    );
}

const dateLine = (start: string, end: string | null) => {
    const s = new Date(start);
    const opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long', timeZone: 'UTC' };
    if (!end || new Date(end).getTime() === s.getTime()) return s.toLocaleDateString('en-GB', opts);
    const e = new Date(end);
    return s.getUTCMonth() === e.getUTCMonth() ? `${s.getUTCDate()}–${e.toLocaleDateString('en-GB', opts)}` : `${s.toLocaleDateString('en-GB', opts)} – ${e.toLocaleDateString('en-GB', opts)}`;
};

function Pass({ data, team, payment }: { data: MyRegistration; team?: string; payment: string }) {
    const { event, me } = data;
    const p = me.player!;
    const cell = (label: string, value: string, note?: string) => (
        <div className="min-w-0">
            <p className="text-[10px] uppercase text-muted-foreground">{label}</p>
            <p className="mt-1 break-words text-sm font-semibold leading-snug">{value}</p>
            {note && <p className="mt-0.5 text-[10px] text-muted-foreground">{note}</p>}
        </div>
    );
    return (
        <section aria-label="Your player pass" className="rd-player-pass rd-step-enter overflow-hidden rounded-2xl border border-border bg-card">
            <div className="rd-pass-face relative overflow-hidden px-5 pb-5 pt-4">
                <svg aria-hidden="true" viewBox="0 0 120 150" className="rd-pass-court pointer-events-none absolute -right-5 top-9 h-40 w-32 rotate-[18deg] fill-none stroke-current">
                    <rect x="15" y="12" width="90" height="126" rx="2" />
                    <path d="M15 75h90M30 12v126M90 12v126M30 48h60M30 102h60M60 48v54" />
                </svg>
                <div className="flex items-center justify-between gap-3">
                    <span className="text-sm font-extrabold">
                        PlayPass<span className="rd-pass-soft ml-1">®</span>
                    </span>
                    <span className="flex items-center gap-1.5 text-[11px] font-semibold">
                        <Check className="h-3.5 w-3.5" /> {p.waitlisted ? 'Waitlisted' : 'Registered'}
                    </span>
                </div>
                <p className="rd-pass-soft relative mt-5 text-[10px] font-semibold uppercase">{event.sport} · Player pass</p>
                <h2 className="relative mt-1 max-w-[290px] text-2xl font-extrabold leading-tight">{event.title}</h2>
                <p className="relative mt-3 text-xs font-semibold">
                    {dateLine(event.eventDate, event.eventEndDate)} <span className="rd-pass-soft">/ {new Date(event.eventDate).getUTCFullYear()}</span>
                </p>
            </div>
            <div className="rd-pass-perforation relative border-t border-dashed border-border">
                <span className="absolute -left-2.5 -top-2.5 h-5 w-5 rounded-full bg-background" />
                <span className="absolute -right-2.5 -top-2.5 h-5 w-5 rounded-full bg-background" />
            </div>
            <div className="px-5 pb-4 pt-4">
                <div className="flex items-center gap-3">
                    <Avatar name={p.name} image={p.photoUrl} />
                    <div className="min-w-0">
                        <p className="break-words text-xl font-bold leading-tight">{p.name}</p>
                        <p className="mt-1 text-xs text-muted-foreground">+91 {me.phone}</p>
                    </div>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-border pt-3">
                    {cell('Team', team ?? (data.teams.length ? 'Player pool' : 'Individual entry'))}
                    {cell('Level', p.ratingSource === 'Not rated yet' ? 'Not rated yet' : p.level, p.ratingSource === 'Not rated yet' ? undefined : ratingLabel(p))}
                    {cell('Entry', payment)}
                    {cell('Venue', event.venueName, event.venueArea ?? undefined)}
                </div>
                <div className="mt-3 flex items-center justify-between gap-3 border-t border-border pt-3 text-[10px] text-muted-foreground">
                    <span className="uppercase">Registration ID</span>
                    <span className="font-mono">{me.ticketCode}</span>
                </div>
            </div>
        </section>
    );
}

export default function PlayerRegistration() {
    const { slug = '' } = useParams();
    const [params] = useSearchParams();
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const [loggedIn, setLoggedIn] = useState(() => Boolean(getToken()));
    const [skipOtp] = useState(() => Boolean(getToken()));
    const { data: publicEvent, isLoading: eventLoading } = useQuery({ queryKey: ['public-event', slug], queryFn: () => fetchEvent(slug), enabled: Boolean(slug) });
    const mineKey = ['my-registration', slug];
    const { data, isLoading: mineLoading, error: mineError } = useQuery({ queryKey: mineKey, queryFn: () => fetchMyRegistration(slug), enabled: Boolean(slug) && loggedIn, retry: false });

    const [step, setStep] = useState<Step>('mobile');
    const [phone, setPhone] = useState('');
    const [agreed, setAgreed] = useState(false);
    const [legal, setLegal] = useState<'' | 'terms' | 'privacy'>('');
    const [otp, setOtp] = useState('');
    const [form, setForm] = useState<RegForm>(empty);
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);
    const [estimator, setEstimator] = useState(false);
    const [view, setView] = useState<'form' | 'pass' | 'complete'>('form');
    const [refundOpen, setRefundOpen] = useState(false);
    const [refundReason, setRefundReason] = useState('');
    const prefilled = useRef(false);

    useEffect(() => {
        window.scrollTo(0, 0);
    }, [step, view]);
    const change = (d: Partial<RegForm>) => {
        setError('');
        setForm((f) => ({ ...f, ...d }));
    };

    // Prefill once the server answers: my saved details, else my account name, photo and padel rating.
    useEffect(() => {
        if (!data || prefilled.current) return;
        prefilled.current = true;
        const mine = data.me.player;
        const padel = data.event.sport === 'Padel' && data.me.padelLevel != null;
        let next: RegForm = mine
            ? { name: mine.name, photoUrl: mine.photoUrl, level: mine.level, ratingSource: mine.ratingSource, ratingRef: mine.ratingRef ?? '', availability: mine.availability, experience: mine.experience, consent: false }
            : { ...empty, name: data.me.name, photoUrl: data.me.photoUrl, ...(padel && { level: data.me.padelLevel!.toFixed(1), ratingSource: 'PlayPass self-rated' as const }) };
        if (params.get('resume') === '1') {
            try {
                const draft = JSON.parse(sessionStorage.getItem(DRAFT) ?? 'null') as { slug: string; form: RegForm } | null;
                if (draft?.slug === slug) {
                    next = { ...draft.form, ...(padel && { level: data.me.padelLevel!.toFixed(1), ratingSource: 'PlayPass self-rated' as const }) };
                    setAgreed(true);
                    setStep('game');
                }
            } catch {
                /* invalid draft */
            }
            sessionStorage.removeItem(DRAFT);
        }
        setForm(next);
        if (data.me.registered) setView('pass');
    }, [data, params, slug]);

    // A session that expired mid-way signs in again.
    useEffect(() => {
        if (mineError && (mineError as { status?: number }).status === 401) setLoggedIn(false);
    }, [mineError]);

    const c = data?.config;
    const sport = data?.event.sport ?? (publicEvent?.sport?.toLowerCase().includes('pickle') ? 'Pickleball' : 'Padel');
    const pickleball = sport === 'Pickleball';
    const title = data?.event.title ?? publicEvent?.title ?? 'Registration';
    const fee = data?.event.priceInr ?? publicEvent?.priceInr ?? 0;
    const days = useMemo(() => (data ? eventDays(data.event.eventDate, data.event.eventEndDate) : []), [data]);
    const preselected = data?.me.nominatedTeamId ? data.teams.find((t) => t.id === data.me.nominatedTeamId) : undefined;
    const paused = Boolean(preselected && c && !c.selectionOpen);
    const closed = (c && !c.registrationOpen) || (publicEvent && publicEvent.phase !== 'upcoming');
    const requiredExtras = EXTRAS.filter((k) => k !== 'photo' && c?.[k] === 'required');
    const steps: Step[] = [
        'mobile',
        ...(skipOtp ? [] : (['otp'] as Step[])),
        'name',
        ...(c?.photo === 'required' ? (['photo'] as Step[]) : []),
        ...(c && c.preset !== 'Basic' ? (['game'] as Step[]) : []),
        ...(requiredExtras.length ? (['more'] as Step[]) : []),
        'review',
    ];
    const index = Math.max(0, steps.indexOf(step));
    const next = () => setStep(steps[index + 1]);
    const selfRated = form.ratingSource === 'Self-rated' || form.ratingSource === 'PlayPass self-rated';
    const entry = step === 'mobile' || step === 'otp';
    const back = `/events/${slug}`;

    const refresh = async () => {
        prefilled.current = false;
        await queryClient.invalidateQueries({ queryKey: mineKey });
    };

    const pay = async () => {
        if (!data) return;
        setBusy(true);
        try {
            const reply = await saveMyRegistration(slug, { ...form, consent: true });
            if ('registered' in reply) {
                toast.success('Profile saved');
                await refresh();
                setView('pass');
                return;
            }
            const details = { name: form.name, phone: data.me.phone, skill: 'Intermediate' as const };
            if (reply.entrant) {
                finalizeRegistration({ eventSlug: slug, entrantId: reply.entrant.id, name: reply.entrant.name, phone: data.me.phone, skill: 'Intermediate', ticketCode: reply.ticketCode!, waitlisted: reply.waitlisted, createdAt: reply.entrant.createdAt });
                await refresh();
                setView('pass');
                return;
            }
            const rp = reply.razorpay!;
            const rzp = new window.Razorpay({
                key: rp.keyId,
                amount: rp.amount,
                currency: rp.currency,
                order_id: rp.orderId,
                name: data.event.title,
                description: 'Player entry',
                prefill: { name: form.name, contact: data.me.phone },
                handler: async (response) => {
                    setBusy(true);
                    try {
                        const confirmed = await confirmPayment(slug, details, { razorpayOrderId: response.razorpay_order_id, razorpayPaymentId: response.razorpay_payment_id, razorpaySignature: response.razorpay_signature });
                        finalizeRegistration(confirmed);
                        await refresh();
                        setView('pass');
                    } catch {
                        toast.error('Payment verification failed', { description: 'Please contact the host with your payment ID.' });
                    } finally {
                        setBusy(false);
                    }
                },
                modal: { ondismiss: () => toast.info('Payment cancelled') },
                theme: { color: '#d4f25a' },
            } as RazorpayOptions);
            rzp.open();
        } catch (e) {
            setError((e as { message?: string })?.message || 'Please try again.');
        } finally {
            setBusy(false);
        }
    };

    const advance = async () => {
        setError('');
        if (step === 'mobile') {
            if (!agreed) return setError('Accept the Terms & Conditions and Privacy Policy to continue.');
            if (skipOtp) return next();
            if (!/^\d{10}$/.test(phone)) return setError('Enter a ten-digit mobile number.');
            setBusy(true);
            try {
                await userLogin({ phone, countryCode: '+91' });
                next();
            } catch (e) {
                setError((e as { message?: string })?.message || 'Could not send the code. Try again.');
            } finally {
                setBusy(false);
            }
        } else if (step === 'otp') {
            if (!/^\d{4,6}$/.test(otp)) return setError('Enter the code we sent you.');
            setBusy(true);
            try {
                const res = await verifyOtp({ phone, otp });
                setToken(res.data.token);
                setLoggedIn(true);
                next();
            } catch (e) {
                setError((e as { message?: string })?.message || 'That code didn’t work. Try again.');
            } finally {
                setBusy(false);
            }
        } else if (step === 'name') {
            if (form.name.trim().length < 2) return setError('Enter your full name.');
            next();
        } else if (step === 'photo') {
            if (!form.photoUrl) return setError('Add a profile photo to continue.');
            next();
        } else if (step === 'game') {
            if (form.ratingSource === 'Not rated yet') return setError(pickleball ? 'Choose how you’re rated.' : 'Enter your level, or take the assessment.');
            const level = Number(form.level);
            if (!form.level.trim() || Number.isNaN(level) || level < 1 || level > 8) return setError('Enter a level between 1.0 and 8.0.');
            if (form.ratingSource === 'DUPR' && !/^https:\/\//.test(form.ratingRef)) return setError('Enter your DUPR profile link starting with https://.');
            next();
        } else if (step === 'more') {
            const missing = requiredExtras.find((k) => !filled(form, k));
            if (missing) return setError(missing === 'availability' ? 'Tick at least one day you can play.' : 'Answer all three experience questions.');
            next();
        } else {
            if (!form.consent) return setError('Confirm your participation and accept the event terms.');
            await pay();
        }
    };

    const legalLink = (doc: 'terms' | 'privacy', label: string) => (
        <a
            href={'#' + doc}
            className="font-semibold text-foreground underline underline-offset-2"
            onClick={(e) => {
                e.preventDefault();
                setLegal(doc);
            }}
        >
            {label}
        </a>
    );

    if (eventLoading || (loggedIn && mineLoading))
        return (
            <div className="registration-demo flex min-h-screen items-center justify-center bg-background">
                <AnimatedLoader />
            </div>
        );

    if (mineError && (mineError as { status?: number }).status !== 401)
        return (
            <RegShell title="Registration" back={back} className="rd-player-flow">
                <div className="mx-auto max-w-md py-16 text-center">
                    <p className="text-lg font-semibold">{(mineError as { message?: string }).message ?? 'Registration isn’t available.'}</p>
                    <Button asChild variant="outline" className="mt-6">
                        <Link to={back}>Back to the event</Link>
                    </Button>
                </div>
            </RegShell>
        );

    // ── Registered: the pass, completing the profile, and refunds ──
    if (view !== 'form' && data?.me.registered && data.me.player && c) {
        const mine = data.me.player;
        const team = data.teams.find((t) => t.id === mine.teamId);
        const profileExtras = EXTRAS.filter((k) => c[k] !== 'off');
        const percent = profileCompletion(mine, c);
        const todo = profileExtras.filter((k) => !filled({ ...form, ...mine, ratingRef: mine.ratingRef ?? '', consent: true }, k));
        const refund = mine.refund;
        const payment = refund ? `Refund ${refund.status.toLowerCase()}` : mine.amountInr > 0 ? `${currency(mine.amountInr)} · Paid` : 'Free entry';
        return (
            <RegShell title={view === 'pass' ? 'Your pass' : 'Complete your profile'} back={back} className="rd-player-flow">
                <div className="mx-auto max-w-md py-4">
                    {view === 'pass' ? (
                        <>
                            <Pass data={data} team={team?.name} payment={payment} />
                            {profileExtras.length > 0 && (
                                <section className="mt-5 rounded-lg border border-border/60 bg-secondary/30 p-4">
                                    <div className="flex items-baseline justify-between gap-3">
                                        <h3 className="flex items-center gap-2 text-base font-semibold">
                                            <Sparkles className="h-4 w-4 text-muted-foreground" />
                                            {todo.length ? 'Complete your profile' : 'Profile complete'}
                                        </h3>
                                        <span className="text-xs font-medium text-muted-foreground">{percent}%</span>
                                    </div>
                                    <div className="mt-3 h-1 overflow-hidden rounded-full bg-muted">
                                        <div className="h-full rounded-full bg-success motion-safe:transition-all motion-safe:duration-300" style={{ width: `${percent}%` }} />
                                    </div>
                                    <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                                        {todo.length
                                            ? 'Players are more likely to get selected with a complete profile. Finish completing your profile right now to increase your odds of getting selected.'
                                            : 'Teams can see your full profile. You can update it any time.'}
                                    </p>
                                    <Button
                                        variant="outline"
                                        className="mt-4 h-11 w-full bg-transparent text-sm"
                                        onClick={() => {
                                            setError('');
                                            setView('complete');
                                        }}
                                    >
                                        {todo.length ? 'Complete your profile' : 'Update your profile'}
                                        <ArrowRight />
                                    </Button>
                                </section>
                            )}
                            {(data.me.canRequestRefund || refund) && (
                                <section className="mt-5 rounded-lg border border-border/60 p-4">
                                    <h3 className="flex items-center gap-2 text-base font-semibold">
                                        <ReceiptText className="h-4 w-4 text-muted-foreground" />
                                        Refund
                                        {refund && <StatusPill tone={refund.status === 'Refunded' ? 'success' : refund.status === 'Rejected' ? 'danger' : 'warning'}>{refund.status}</StatusPill>}
                                    </h3>
                                    <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                                        {refund?.status === 'Requested'
                                            ? 'PlayPass is processing your full refund. It goes back to the way you paid.'
                                            : refund?.status === 'Refunded'
                                              ? 'Your entry fee has been refunded in full.'
                                              : refund?.status === 'Rejected'
                                                ? (refund.note ?? 'PlayPass couldn’t approve this refund.')
                                                : mine.waitlisted
                                                  ? 'You’re on the waitlist. You can ask for a full refund instead of waiting.'
                                                  : 'You weren’t selected for a team. You can ask for a full refund of your entry.'}
                                    </p>
                                    {data.me.canRequestRefund && (
                                        <Button variant="outline" className="mt-4 h-11 w-full bg-transparent text-sm" onClick={() => setRefundOpen(true)}>
                                            Request full refund
                                        </Button>
                                    )}
                                </section>
                            )}
                        </>
                    ) : (
                        <>
                            <p className="mb-8 text-sm leading-relaxed text-muted-foreground">Players are more likely to get selected with a complete profile.</p>
                            <div className="space-y-8">
                                {profileExtras.map((k) => (
                                    <ExtraInput key={k} field={k} form={form} days={days} optional={c[k] === 'optional'} change={change} />
                                ))}
                            </div>
                            {error && (
                                <p role="alert" className="mt-5 text-sm text-destructive">
                                    {error}
                                </p>
                            )}
                            <div className="mt-8 grid grid-cols-2 gap-2">
                                <Button variant="outline" className="h-14" onClick={() => setView('pass')}>
                                    Not now
                                </Button>
                                <Button className="rd-confirm h-14 font-semibold" disabled={busy} onClick={pay}>
                                    Save profile
                                </Button>
                            </div>
                        </>
                    )}
                </div>
                <RegSheet title="Request full refund" open={refundOpen} onClose={() => setRefundOpen(false)} className="rd-player-flow">
                    <div className="space-y-5">
                        <div className="flex justify-between">
                            <span>Full event payment</span>
                            <strong>{currency(mine.amountInr)}</strong>
                        </div>
                        <TextField label="Reason" optional value={refundReason} onChange={setRefundReason} placeholder={mine.waitlisted ? 'On the waitlist' : 'Not selected for a team'} />
                        <p className="text-sm text-muted-foreground">PlayPass reviews the request and refunds the full amount to the way you paid.</p>
                        <Button
                            className="h-12 w-full"
                            disabled={busy}
                            onClick={async () => {
                                setBusy(true);
                                try {
                                    await requestRefund(slug, refundReason.trim() || undefined);
                                    toast.success('Refund requested');
                                    setRefundOpen(false);
                                    await refresh();
                                } catch (e) {
                                    toast.error((e as { message?: string })?.message || 'Please try again.');
                                } finally {
                                    setBusy(false);
                                }
                            }}
                        >
                            Submit refund request
                        </Button>
                    </div>
                </RegSheet>
            </RegShell>
        );
    }

    // ── The steps ──
    const headline: Record<Step, string> = {
        mobile: 'Let’s get you in.',
        otp: 'Your number. Your entry.',
        name: 'What’s your name?',
        photo: 'Let teams put a face to the name.',
        game: `Tell us about your ${sport.toLowerCase()} game.`,
        more: 'A little more about you.',
        review: 'Your next move.',
    };
    const StepIcon = { mobile: Ticket, otp: ShieldCheck, name: UserRound, photo: ScanFace, game: Trophy, more: SlidersHorizontal, review: BadgeCheck }[step];

    return (
        <RegShell title={TITLES[step]} back={back} className="rd-player-flow">
            <div key={step} className="rd-step-enter mx-auto max-w-lg py-6">
                <div className="mb-3 flex gap-1.5" aria-label="Registration progress">
                    {steps.map((x, i) => (
                        <span key={x} className={`rd-progress h-1 flex-1 rounded ${index > i ? 'bg-success/70' : index === i ? 'bg-primary' : 'bg-muted'}`} />
                    ))}
                </div>
                <div className={`flex items-center justify-between text-[11px] text-muted-foreground ${entry ? 'mb-6' : 'mb-4'}`}>
                    <span>{TITLES[step]}</span>
                    <span className="tabular-nums">
                        {index + 1} / {steps.length}
                    </span>
                </div>
                <div className={`flex ${entry ? 'mb-4 justify-center' : 'mb-3'}`}>
                    <span className={`rd-step-symbol flex h-11 w-11 items-center justify-center rounded-xl ${step === 'review' ? 'rd-step-symbol-success' : ''}`}>
                        <StepIcon className="h-5 w-5" strokeWidth={1.7} />
                    </span>
                </div>
                <p className={`mb-3 text-xs text-muted-foreground ${entry ? 'text-center' : ''}`}>{title}</p>
                <h2 className={`text-3xl font-bold ${entry ? 'mb-7 text-center' : 'mb-5'}`}>{headline[step]}</h2>
                {closed && (
                    <p role="alert" className="mb-5 text-sm text-destructive">
                        Registration is closed for this event.
                    </p>
                )}
                {step === 'mobile' && (
                    <div className="rd-entry-card rounded-2xl p-5">
                        <div className="flex h-16 items-center rounded-xl border border-input bg-background focus-within:ring-2 focus-within:ring-ring">
                            <span className="flex h-full items-center border-r border-input px-4 text-lg font-semibold text-muted-foreground">+91</span>
                            {skipOtp ? (
                                <span className="flex flex-1 items-center justify-between px-4 text-xl font-semibold tracking-wide">
                                    {data?.me.phone}
                                    <BadgeCheck className="h-5 w-5 text-success" />
                                </span>
                            ) : (
                                <input
                                    aria-label="Mobile number"
                                    type="tel"
                                    inputMode="numeric"
                                    autoComplete="tel-national"
                                    maxLength={10}
                                    value={phone}
                                    placeholder="98765 43210"
                                    onChange={(e) => {
                                        setError('');
                                        setPhone(e.target.value.replace(/\D/g, ''));
                                    }}
                                    className="h-full min-w-0 flex-1 bg-transparent px-4 text-xl font-semibold tracking-wide outline-none placeholder:font-normal placeholder:text-muted-foreground/50"
                                />
                            )}
                        </div>
                        <label className="mt-4 flex min-h-14 cursor-pointer items-center gap-4 py-2">
                            <Tick
                                label="Accept Terms & Conditions and Privacy Policy"
                                checked={agreed}
                                onChange={(v) => {
                                    setError('');
                                    setAgreed(v);
                                }}
                                className="h-8 w-8 rounded-md border-2 [&_svg]:h-6 [&_svg]:w-6"
                            />
                            <span className="text-sm leading-relaxed text-muted-foreground">
                                I agree to the {legalLink('terms', 'Terms & Conditions')} and {legalLink('privacy', 'Privacy Policy')}.
                            </span>
                        </label>
                        {error && (
                            <p role="alert" className="mt-3 text-sm text-destructive">
                                {error}
                            </p>
                        )}
                        <Button className="mt-4 h-14 w-full text-base" disabled={Boolean(closed) || busy} onClick={advance}>
                            {busy ? 'Sending code…' : 'Confirm'}
                            <ArrowRight />
                        </Button>
                    </div>
                )}
                {step === 'otp' && (
                    <>
                        <div className="rd-entry-card rounded-2xl p-5">
                            <input
                                aria-label="Verification code"
                                type="tel"
                                inputMode="numeric"
                                autoComplete="one-time-code"
                                autoFocus
                                maxLength={6}
                                value={otp}
                                placeholder="000000"
                                onChange={(e) => {
                                    setError('');
                                    setOtp(e.target.value.replace(/\D/g, ''));
                                }}
                                className="h-16 w-full rounded-xl border border-input bg-background pl-[0.4em] text-center text-2xl font-semibold tracking-[0.4em] outline-none placeholder:font-normal placeholder:text-muted-foreground/50 focus:ring-2 focus:ring-ring"
                            />
                            {error && (
                                <p role="alert" className="mt-3 text-sm text-destructive">
                                    {error}
                                </p>
                            )}
                            <Button className="mt-4 h-14 w-full text-base" disabled={Boolean(closed) || busy} onClick={advance}>
                                Verify
                                <ShieldCheck />
                            </Button>
                            <Button
                                variant="ghost"
                                type="button"
                                className="mt-2 flex min-h-11 w-full items-center justify-center text-sm font-semibold text-muted-foreground"
                                onClick={() => {
                                    setError('');
                                    setOtp('');
                                    setStep('mobile');
                                }}
                            >
                                Change number
                            </Button>
                        </div>
                        <p className="mt-5 text-center text-xs text-muted-foreground">We sent a code to +91 {phone}</p>
                    </>
                )}
                {!entry && preselected && (
                    <div className="rd-preselection mb-6 flex gap-3 rounded-lg border px-4 py-4">
                        <Lock className="h-5 w-5 shrink-0 text-primary" />
                        <div>
                            <p className="text-sm font-semibold">Preselected for {preselected.name}</p>
                            <p className="mt-1 text-xs text-muted-foreground">Your team choice is fixed for this registration.</p>
                            {paused && <p className="mt-2 text-sm text-destructive">Team confirmation is paused. Contact the host before paying.</p>}
                        </div>
                    </div>
                )}
                {step === 'name' && (
                    <div className="space-y-5">
                        <TextField label="Full name" value={form.name} onChange={(name) => change({ name })} placeholder="As you’d like teams to see it" />
                        <p className="rd-verified flex items-center gap-2 text-xs">
                            <BadgeCheck className="h-4 w-4" />
                            Mobile verified · {data?.me.phone ?? phone}
                        </p>
                    </div>
                )}
                {step === 'photo' && <PhotoField value={form.photoUrl} onChange={(photoUrl) => change({ photoUrl })} />}
                {step === 'game' && (
                    <div className="space-y-3">
                        {pickleball && (
                            <div className="grid grid-cols-2 gap-2">
                                {(
                                    [
                                        ['DUPR', 'I have a DUPR rating', 'Rating and profile link'],
                                        ['Self-rated', 'I’m self-rated', 'The level I play at'],
                                    ] as const
                                ).map(([source, label, note]) => {
                                    const active = source === 'DUPR' ? form.ratingSource === 'DUPR' : selfRated;
                                    return (
                                        <Button
                                            variant="outline"
                                            type="button"
                                            key={source}
                                            aria-pressed={active}
                                            onClick={() => !active && change({ ratingSource: source, level: '', ratingRef: '' })}
                                            className="rd-choice flex h-auto min-h-[144px] flex-col items-stretch justify-between gap-4 whitespace-normal rounded-lg p-4 text-left"
                                        >
                                            {source === 'DUPR' ? <BadgeCheck className="h-5 w-5 text-primary" /> : <Trophy className="h-5 w-5 text-muted-foreground" />}
                                            <span className="flex items-start justify-between gap-2">
                                                <span className="font-bold leading-tight">{label}</span>
                                                <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${active ? 'border-primary bg-primary text-primary-foreground' : 'border-border'}`}>{active && <Check className="h-3 w-3" />}</span>
                                            </span>
                                            <span className="text-xs text-muted-foreground">{note}</span>
                                        </Button>
                                    );
                                })}
                            </div>
                        )}
                        {form.ratingSource === 'DUPR' && (
                            <div className="space-y-5 pt-3">
                                <TextField label="DUPR rating" value={form.level} onChange={(level) => change({ level })} type="number" placeholder="e.g. 3.45" />
                                <TextField label="DUPR profile link" value={form.ratingRef} onChange={(ratingRef) => change({ ratingRef })} placeholder="https://…" />
                                <p className="rd-rating-note text-xs leading-relaxed">Your host checks the link. Until then your rating shows as unverified.</p>
                            </div>
                        )}
                        {(selfRated || !pickleball) && (
                            <div className="space-y-4 pt-3">
                                <TextField
                                    label={`Your ${sport.toLowerCase()} level`}
                                    value={form.level}
                                    onChange={(level) => change({ level, ratingSource: 'Self-rated' })}
                                    type="number"
                                    placeholder={pickleball ? '2.0 beginner – 5.0+ advanced' : '0.0 beginner – 7.0 pro'}
                                />
                                {form.ratingSource === 'PlayPass self-rated' && (
                                    <p className="flex items-center gap-2 text-sm text-muted-foreground">
                                        <Check className="h-4 w-4 text-success" />
                                        Estimated with PlayPass
                                    </p>
                                )}
                                <Button
                                    variant="outline"
                                    type="button"
                                    onClick={() => {
                                        if (pickleball) setEstimator(true);
                                        else {
                                            sessionStorage.setItem(DRAFT, JSON.stringify({ slug, form }));
                                            navigate('/rating?returnTo=' + encodeURIComponent(`/events/${slug}/register?resume=1`));
                                        }
                                    }}
                                    className="rd-estimate flex h-auto min-h-[72px] w-full items-center gap-3 whitespace-normal rounded-lg px-4 py-3 text-left"
                                >
                                    <Sparkles className="h-5 w-5 shrink-0 text-primary" />
                                    <span className="min-w-0 flex-1">
                                        <span className="block font-semibold">Unsure of your level?</span>
                                        <span className="mt-0.5 block text-sm text-muted-foreground">{pickleball ? 'Take a 5-step flow to help gauge it.' : 'Take the PlayPass assessment to gauge it.'}</span>
                                    </span>
                                    <ChevronRight className="h-5 w-5 shrink-0 text-muted-foreground" />
                                </Button>
                            </div>
                        )}
                    </div>
                )}
                {step === 'more' && (
                    <div className="space-y-8">
                        {requiredExtras.map((k) => (
                            <ExtraInput key={k} field={k} form={form} days={days} optional={false} change={change} />
                        ))}
                    </div>
                )}
                {step === 'review' && (
                    <>
                        <div className="flex items-center gap-4 border-b border-border pb-5">
                            <Avatar name={form.name} image={form.photoUrl} size="large" />
                            <div>
                                <h3 className="text-xl font-semibold">{form.name}</h3>
                                <p className="mt-2 text-sm text-muted-foreground">{data?.me.phone}</p>
                                {c && c.preset !== 'Basic' && (
                                    <p className="mt-2 text-xs text-muted-foreground">
                                        {form.level} · {form.ratingSource}
                                    </p>
                                )}
                            </div>
                        </div>
                        <div className="flex items-center justify-between border-b border-border py-5">
                            <span className="text-sm text-muted-foreground">Player entry</span>
                            <strong className="text-2xl font-bold tabular-nums">{fee > 0 ? currency(fee) : 'Free'}</strong>
                        </div>
                        <p className="py-5 text-sm leading-relaxed text-muted-foreground">
                            {data?.teams.length
                                ? 'Registration does not guarantee team selection. If you’re not selected, you can request a full refund, which PlayPass processes for you.'
                                : 'If the event is full you join the waitlist, and you can request a full refund while you wait.'}
                        </p>
                        <label className="flex min-h-14 cursor-pointer items-start gap-4 py-2">
                            <Tick label="Confirm participation and refund policy" checked={form.consent} onChange={(consent) => change({ consent })} className="mt-1 h-7 w-7 shrink-0 border-2 [&_svg]:h-5 [&_svg]:w-5" />
                            <span className="text-sm leading-relaxed">
                                I confirm my participation{preselected ? ` with ${preselected.name}` : ''} and accept the full-refund policy.
                            </span>
                        </label>
                    </>
                )}
                {error && !entry && (
                    <p role="alert" className="mt-5 text-sm text-destructive">
                        {error}
                    </p>
                )}
                <div className={entry ? 'hidden' : 'mt-8 flex gap-3'}>
                    {index > (skipOtp ? 1 : 2) && (
                        <Button
                            variant="outline"
                            size="icon"
                            aria-label="Previous step"
                            className="h-14 w-14"
                            onClick={() => {
                                setError('');
                                setStep(steps[index - 1]);
                            }}
                        >
                            <ArrowLeft />
                        </Button>
                    )}
                    <Button className={`h-14 flex-1 ${step === 'review' ? 'rd-confirm font-semibold' : ''}`} disabled={(step === 'review' && paused) || Boolean(closed) || busy} onClick={advance}>
                        {step === 'review' ? (busy ? 'Starting checkout…' : fee > 0 ? `Pay ${currency(fee)}` : 'Confirm registration') : 'Continue'}
                        <ArrowRight />
                    </Button>
                </div>
                {step === 'review' && fee > 0 && <p className="mt-3 text-center text-xs text-muted-foreground">Secure payment via Razorpay</p>}
            </div>
            <LegalSheet doc={legal} onClose={() => setLegal('')} />
            <Estimator
                open={estimator}
                onClose={() => setEstimator(false)}
                onResult={(level) => {
                    change({ level, ratingSource: 'PlayPass self-rated', ratingRef: '' });
                    setEstimator(false);
                }}
            />
        </RegShell>
    );
}
