// Player-facing read-only live scoring view.
import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { format } from 'date-fns';
import { ArrowLeft, ArrowUp, ChevronRight, RefreshCw, X } from 'lucide-react';
import {
    fetchEvent,
    fetchStandings,
    getRegistration,
    nameOf,
    tournamentStatus,
    type EventMatch,
    type TournamentEvent,
} from '../../lib/public-events';
import { AnimatedLoader } from '../../components/AnimatedLoader';
import { OrgCard, SectionLabel, ink, inkSoft, onInk, onInkMuted } from './host-ui/organizer-ui';
import { courtColor } from './host-ui/types';

const accent = 'hsl(var(--event-accent))';
const RANK_COLOR: Record<number, string> = { 1: '#C99C22', 2: '#8E8E93', 3: '#B0763B' };

type Tab = 'matchups' | 'scoring';

function Pair({ event, ids, size }: { event: TournamentEvent; ids: [string, string]; size: string }) {
    return (
        <div className={`flex flex-col gap-1 ${size} font-semibold leading-snug`} style={onInk}>
            {ids.map((id) => (
                <span key={id}>{nameOf(event, id)}</span>
            ))}
        </div>
    );
}

function Versus() {
    return (
        <div className="my-1.5 flex items-center gap-2 text-[9px] font-bold uppercase tracking-[0.14em]" style={onInkMuted}>
            <span className="h-px flex-1" style={{ backgroundColor: 'hsl(var(--event-on-ink)/0.14)' }} />
            vs
            <span className="h-px flex-1" style={{ backgroundColor: 'hsl(var(--event-on-ink)/0.14)' }} />
        </div>
    );
}

export default function EventLive() {
    const { slug } = useParams();
    const [tab, setTab] = useState<Tab>('matchups');
    const [completedOpen, setCompletedOpen] = useState(false);

    const { data: event, isLoading, dataUpdatedAt } = useQuery({
        queryKey: ['public-event', slug],
        queryFn: () => fetchEvent(slug!),
        enabled: !!slug,
        refetchInterval: (query) => (query.state.data?.phase === 'live' ? 15000 : false),
    });

    const { data: table = [] } = useQuery({
        queryKey: ['public-event-standings', slug],
        queryFn: () => fetchStandings(slug!),
        enabled: !!slug && !!event && event.phase !== 'upcoming',
        refetchInterval: () => (event?.phase === 'live' ? 15000 : false),
    });

    const me = useMemo(() => {
        if (!event) return null;
        const saved = slug ? getRegistration(slug) : null;
        return event.roster.find((p) => p.isMe) ?? (saved ? event.roster.find((p) => p.id === saved.entrantId) : undefined) ?? null;
    }, [event, slug]);

    if (isLoading) {
        return (
            <div className="flex min-h-screen items-center justify-center" style={ink}>
                <AnimatedLoader />
            </div>
        );
    }

    if (!event) {
        return (
            <div className="flex min-h-screen flex-col items-center justify-center gap-3 px-6 text-center" style={ink}>
                <p className="text-sm font-semibold" style={onInk}>
                    Tournament not found
                </p>
                <Link to="/events" className="text-sm font-medium" style={{ color: accent }}>
                    Browse all events
                </Link>
            </div>
        );
    }

    const kingMode = event.scheduleMode === 'KING_OF_COURT';
    const mexicano = event.format.toLowerCase().includes('mexicano');
    const byQueue = (a: EventMatch, b: EventMatch) => a.queueIndex - b.queueIndex;
    const activeMatches = event.matches.filter((m) => m.state === 'active');
    const queuedMatches = event.matches.filter((m) => m.state === 'queued').sort(byQueue);
    const completedMatches = event.matches.filter((m) => m.state === 'completed' || (m.scoreA !== null && m.scoreB !== null)).sort(byQueue);

    // The next queued game for each court: one already assigned to it, otherwise the next unassigned one.
    const nextPerCourt: EventMatch[] = [];
    {
        const taken = new Set<number>();
        for (let court = 1; court <= event.courts; court++) {
            let idx = queuedMatches.findIndex((m, i) => !taken.has(i) && m.court === court);
            if (idx === -1) idx = queuedMatches.findIndex((_, i) => !taken.has(i));
            if (idx === -1) break;
            taken.add(idx);
            nextPerCourt.push({ ...queuedMatches[idx], court: queuedMatches[idx].court ?? court });
        }
    }
    const activePlayers = new Set(activeMatches.flatMap((m) => [...m.teamA, ...m.teamB]));
    const queuedPlayers = new Set(queuedMatches.flatMap((m) => [...m.teamA, ...m.teamB]));
    const bench = event.roster.filter(
        (p) => p.checkedIn && !p.waitlisted && !p.removedFromPlay && !activePlayers.has(p.id) && !queuedPlayers.has(p.id),
    );
    const ended = tournamentStatus(event) === 'completed';
    const started = event.matches.length > 0 || event.phase === 'live' || ended;

    const mine = me ? activeMatches.find((m) => [...m.teamA, ...m.teamB].includes(me.id)) : undefined;
    const myNext = me && !mine ? queuedMatches.find((m) => [...m.teamA, ...m.teamB].includes(me.id)) : undefined;

    const lastCol = kingMode ? 'Top-up' : mexicano ? null : 'Byes';
    const cols = lastCol ? '24px minmax(0,1fr) 44px 30px 30px 44px' : '24px minmax(0,1fr) 44px 30px 30px';

    return (
        <div className="min-h-screen pb-20" style={ink}>
            <header className="mx-auto max-w-lg px-4 pb-3 pt-10">
                <div className="flex items-center gap-3">
                    <Link
                        to={`/events/${event.slug}`}
                        className="rounded-full p-1.5"
                        style={{ backgroundColor: 'hsl(var(--event-on-ink)/0.12)' }}
                        aria-label="Back"
                    >
                        <ArrowLeft className="h-4 w-4" style={onInk} />
                    </Link>
                    <div className="min-w-0 flex-1">
                        <h1 className="truncate text-[20px] font-extrabold tracking-tight" style={onInk}>
                            {event.title}
                        </h1>
                        <div className="mt-1.5 flex items-center gap-2">
                            <span
                                className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em]"
                                style={{ backgroundColor: 'hsl(var(--event-accent)/0.16)', color: accent }}
                            >
                                {!ended && started && <span className="h-1.5 w-1.5 animate-pulse rounded-full" style={{ backgroundColor: accent }} />}
                                {ended ? 'Complete' : started ? 'Live' : 'Not started'}
                            </span>
                            <span className="text-[11px] tabular-nums" style={onInkMuted}>
                                {ended ? 'Tournament ended' : `Last updated ${format(dataUpdatedAt || Date.now(), 'h:mm a')}`}
                            </span>
                        </div>
                    </div>
                </div>
            </header>

            <div className="mx-auto max-w-lg px-4">
                <div className="grid grid-cols-2 gap-1 rounded-2xl p-1" style={{ backgroundColor: 'hsl(var(--event-on-ink)/0.08)' }}>
                    {(
                        [
                            { key: 'matchups', label: 'Matchups' },
                            { key: 'scoring', label: 'Scoring' },
                        ] as const
                    ).map((t) => (
                        <button
                            key={t.key}
                            type="button"
                            onClick={() => setTab(t.key)}
                            className="rounded-xl py-2 text-[13px] font-bold transition-colors"
                            style={
                                tab === t.key
                                    ? { backgroundColor: 'hsl(var(--event-ink))', color: 'hsl(var(--event-on-ink))' }
                                    : { color: 'hsl(var(--event-on-ink-muted))' }
                            }
                        >
                            {t.label}
                        </button>
                    ))}
                </div>
            </div>

            <main className="mx-auto max-w-lg space-y-3.5 px-4 pt-3.5">
                {tab === 'matchups' && (
                    <>
                        {started && (
                            <div className="space-y-3.5">
                                {!ended && (mine || myNext) && (
                                    <div className="rounded-2xl px-4 py-3" style={{ backgroundColor: 'hsl(var(--event-accent)/0.14)' }}>
                                        <p className="text-[13px] font-bold" style={{ color: accent }}>
                                            {mine ? `You're on Court ${mine.court} now` : `Up next — Game #${(myNext?.queueIndex ?? 0) + 1}`}
                                        </p>
                                    </div>
                                )}

                                {activeMatches.length > 0 && (
                                    <div className="space-y-2.5">
                                        <SectionLabel>On court now</SectionLabel>
                                        <div className="grid grid-cols-2 gap-2.5">
                                            {[...activeMatches]
                                                .sort((a, b) => (a.court ?? 0) - (b.court ?? 0))
                                                .map((m) => {
                                                    const next = nextPerCourt.find((n) => n.court === m.court);
                                                    return (
                                                        <div key={m.queueIndex} className="space-y-2.5">
                                                            <OrgCard className="space-y-2">
                                                                <div className="text-center">
                                                                    <p
                                                                        className="text-[13px] font-bold uppercase tracking-[0.1em]"
                                                                        style={{ color: courtColor(m.court ?? 1) }}
                                                                    >
                                                                        Court {m.court}
                                                                    </p>
                                                                    <p className="mt-0.5 text-[10px] tabular-nums" style={onInkMuted}>
                                                                        Game {m.queueIndex + 1}
                                                                    </p>
                                                                </div>
                                                                <div className="text-center">
                                                                    <Pair event={event} ids={m.teamA} size="text-[13px]" />
                                                                    <Versus />
                                                                    <Pair event={event} ids={m.teamB} size="text-[13px]" />
                                                                </div>
                                                            </OrgCard>

                                                            {!ended && next && !mexicano && (
                                                                <div
                                                                    className="space-y-2 rounded-2xl border px-3 py-2.5"
                                                                    style={{
                                                                        borderColor: 'hsl(var(--event-on-ink)/0.09)',
                                                                        backgroundColor: 'hsl(var(--event-on-ink)/0.03)',
                                                                    }}
                                                                >
                                                                    <div className="text-center">
                                                                        <ArrowUp className="mx-auto h-3.5 w-3.5" style={onInkMuted} aria-hidden="true" />
                                                                        <p className="mt-0.5 text-[10px] font-bold uppercase tracking-[0.1em]" style={onInkMuted}>
                                                                            Up next · Game {next.queueIndex + 1}
                                                                        </p>
                                                                    </div>
                                                                    <div className="text-center">
                                                                        <Pair event={event} ids={next.teamA} size="text-[12.5px]" />
                                                                        <Versus />
                                                                        <Pair event={event} ids={next.teamB} size="text-[12.5px]" />
                                                                    </div>
                                                                </div>
                                                            )}
                                                        </div>
                                                    );
                                                })}
                                        </div>
                                    </div>
                                )}

                                {!ended && bench.length > 0 && activeMatches.length > 0 && (
                                    <div
                                        className="rounded-2xl border px-3.5 py-3"
                                        style={{ borderColor: 'hsl(var(--event-on-ink)/0.09)', backgroundColor: 'hsl(var(--event-on-ink)/0.03)' }}
                                    >
                                        <p className="text-[11px] font-bold uppercase tracking-[0.08em]" style={onInkMuted}>
                                            On bench now
                                        </p>
                                        <p className="mt-1.5 text-[13px] font-medium leading-snug" style={onInk}>
                                            {bench.map((p) => p.name).join(' · ')}
                                        </p>
                                    </div>
                                )}

                                {completedMatches.length > 0 && (
                                    <button
                                        type="button"
                                        onClick={() => setCompletedOpen(true)}
                                        className="flex w-full items-center justify-between gap-3 rounded-2xl p-4 text-left"
                                        style={inkSoft}
                                    >
                                        <span className="text-[13px] font-semibold" style={onInk}>
                                            Completed matches
                                        </span>
                                        <span className="flex shrink-0 items-center gap-1 text-[12px] font-semibold tabular-nums" style={onInkMuted}>
                                            {completedMatches.length}
                                            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                                        </span>
                                    </button>
                                )}
                            </div>
                        )}

                        {!started && (
                            <OrgCard>
                                <p className="text-[14px]" style={onInk}>
                                    Scoring hasn't started yet — check back once Round 1 is under way.
                                </p>
                            </OrgCard>
                        )}
                    </>
                )}

                {tab === 'scoring' && (
                    <div className="overflow-hidden rounded-2xl" style={inkSoft}>
                        <div className="px-3.5 pb-1 pt-3">
                            <span className="text-[11px] font-bold uppercase tracking-[0.08em]" style={onInkMuted}>
                                {ended ? 'Final standings' : 'Live standings'}
                            </span>
                        </div>
                        {table.length === 0 ? (
                            <p className="px-3.5 pb-4 pt-1 text-[13px]" style={onInkMuted}>
                                No standings yet — check back once games are scored.
                            </p>
                        ) : (
                            <div>
                                <div
                                    className="grid gap-2 border-t px-3 py-2 text-[11px] font-semibold"
                                    style={{ ...onInkMuted, gridTemplateColumns: cols, borderColor: 'hsl(var(--event-on-ink)/0.08)' }}
                                >
                                    <span>#</span>
                                    <span>Player</span>
                                    <span className="text-right">Pts</span>
                                    <span className="text-right">P</span>
                                    <span className="text-right">W</span>
                                    {lastCol && <span className="text-right">{lastCol}</span>}
                                </div>
                                {table.map((r) => {
                                    const isMe = me && r.playerId === me.id;
                                    return (
                                        <div
                                            key={r.playerId}
                                            className="grid h-11 items-center gap-2 border-t px-3"
                                            style={{
                                                gridTemplateColumns: cols,
                                                borderColor: 'hsl(var(--event-on-ink)/0.08)',
                                                backgroundColor: isMe ? 'hsl(var(--event-on-ink)/0.07)' : undefined,
                                            }}
                                        >
                                            <span className="text-[13px] font-bold tabular-nums" style={RANK_COLOR[r.rank] ? { color: RANK_COLOR[r.rank] } : onInkMuted}>
                                                {r.rank}
                                            </span>
                                            <span className="min-w-0 truncate text-[13px] font-medium" style={onInk}>
                                                {r.name}
                                                {isMe && (
                                                    <span
                                                        className="ml-1.5 rounded-full px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-[0.08em]"
                                                        style={{ backgroundColor: 'hsl(var(--event-accent)/0.16)', color: accent }}
                                                    >
                                                        You
                                                    </span>
                                                )}
                                            </span>
                                            <span className="text-right text-[15px] font-bold tabular-nums" style={onInk}>
                                                {r.points}
                                            </span>
                                            <span className="text-right text-[13px] tabular-nums" style={onInkMuted}>
                                                {r.played}
                                            </span>
                                            <span className="text-right text-[13px] tabular-nums" style={onInkMuted}>
                                                {r.won}
                                            </span>
                                            {lastCol && (
                                                <span className="text-right text-[13px] tabular-nums" style={onInkMuted}>
                                                    {kingMode ? (r.topUpPoints ?? 0) : r.byes}
                                                </span>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                )}

                <p className="px-1 text-center text-xs" style={onInkMuted}>
                    <RefreshCw className="mx-auto mb-1 h-3 w-3" />
                    {ended ? 'These are the final results.' : 'Scores refresh on their own while the tournament is live.'}
                </p>
            </main>

            {completedOpen && (
                <div className="fixed inset-0 z-[60] flex items-end" style={{ backgroundColor: 'hsl(var(--event-ink)/0.7)' }} onClick={() => setCompletedOpen(false)}>
                    <div
                        className="mx-auto w-full max-w-lg rounded-t-[28px] p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))]"
                        style={{ backgroundColor: 'hsl(var(--event-ink-soft))' }}
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-center justify-between">
                            <SectionLabel>Completed matches</SectionLabel>
                            <button
                                type="button"
                                onClick={() => setCompletedOpen(false)}
                                className="rounded-full p-1.5"
                                style={{ backgroundColor: 'hsl(var(--event-on-ink)/0.12)' }}
                                aria-label="Close"
                            >
                                <X className="h-4 w-4" style={onInkMuted} />
                            </button>
                        </div>
                        <div className="mt-3 max-h-[60dvh] space-y-2 overflow-y-auto">
                            {[...completedMatches].reverse().map((m) => (
                                <div
                                    key={m.queueIndex}
                                    className="flex items-center gap-3 rounded-2xl px-4 py-3"
                                    style={{ backgroundColor: 'hsl(var(--event-on-ink)/0.05)' }}
                                >
                                    <div className="min-w-0 flex-1 leading-snug" style={onInk}>
                                        <p className="text-[12px] font-medium">{nameOf(event, m.teamA[0])}</p>
                                        <p className="text-[12px] font-medium">{nameOf(event, m.teamA[1])}</p>
                                    </div>
                                    <p className="shrink-0 text-[18px] font-extrabold tabular-nums" style={{ color: accent }}>
                                        {m.scoreA} – {m.scoreB}
                                    </p>
                                    <div className="min-w-0 flex-1 text-right leading-snug" style={onInk}>
                                        <p className="text-[12px] font-medium">{nameOf(event, m.teamB[0])}</p>
                                        <p className="text-[12px] font-medium">{nameOf(event, m.teamB[1])}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
