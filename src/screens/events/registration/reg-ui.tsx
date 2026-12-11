// Shared pieces of the registration screens (from the prototype's demo-ui), on the graphite registration theme.
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Check, X } from 'lucide-react';
import { Button } from '../../../components/ui/button';
import { Input } from '../../../components/ui/input';
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '../../../components/ui/sheet';

export const currency = (n: number) => `₹${n.toLocaleString('en-IN')}`;

export function RegShell({ children, title, subtitle, back, action, className = '' }: { children: ReactNode; title: string; subtitle?: string; back?: string; action?: ReactNode; className?: string }) {
    return (
        <div className={`registration-demo min-h-screen bg-background pb-24 text-foreground ${className}`}>
            <header className="sticky top-0 z-20 border-b border-border bg-background">
                <div className="mx-auto flex h-[72px] max-w-5xl items-center gap-3 px-4">
                    {back && (
                        <Button asChild variant="ghost" size="icon" className="h-11 w-11 shrink-0">
                            <Link to={back} aria-label="Back">
                                <ArrowLeft />
                            </Link>
                        </Button>
                    )}
                    <div className="min-w-0 flex-1">
                        <h1 className="truncate text-lg font-bold leading-tight">{title}</h1>
                        <p className="truncate text-[13px] text-muted-foreground">{subtitle ?? 'PlayPass Events'}</p>
                    </div>
                    {action}
                </div>
            </header>
            <main className="mx-auto max-w-5xl px-4">{children}</main>
        </div>
    );
}

export function Field({ label, children, optional }: { label: string; children: ReactNode; optional?: boolean }) {
    return (
        <label className="block space-y-2 text-sm font-medium">
            <span>
                {label}
                {optional && <span className="ml-2 text-xs font-normal text-muted-foreground">Optional</span>}
            </span>
            {children}
        </label>
    );
}

export function TextField({ label, value, onChange, optional, type = 'text', placeholder }: { label: string; value: string; onChange: (value: string) => void; optional?: boolean; type?: string; placeholder?: string }) {
    return (
        <Field label={label} optional={optional}>
            <Input aria-label={label} type={type} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} className="h-12 bg-background text-base" />
        </Field>
    );
}

/** A tick box styled like the prototype's (role=checkbox + data-state, which the registration CSS keys on). */
export function Tick({ checked, onChange, label, className = '' }: { checked: boolean; onChange: (v: boolean) => void; label: string; className?: string }) {
    return (
        <button
            type="button"
            role="checkbox"
            aria-checked={checked}
            aria-label={label}
            data-state={checked ? 'checked' : 'unchecked'}
            onClick={(e) => {
                e.preventDefault();
                onChange(!checked);
            }}
            className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-sm border border-primary ${checked ? 'bg-primary text-primary-foreground' : ''} ${className}`}
        >
            {checked && <Check className="h-3 w-3" strokeWidth={3} />}
        </button>
    );
}

export function Avatar({ name, image, size = 'normal' }: { name: string; image?: string | null; size?: 'normal' | 'large' }) {
    const cls = size === 'large' ? 'h-20 w-20 text-2xl' : 'h-11 w-11 text-sm';
    return image ? (
        <img src={image} alt={name} className={`${cls} shrink-0 rounded-full object-cover`} />
    ) : (
        <div className={`${cls} flex shrink-0 items-center justify-center rounded-full bg-secondary font-semibold text-muted-foreground`}>
            {name
                .split(' ')
                .slice(0, 2)
                .map((x) => x[0])
                .join('')}
        </div>
    );
}

export function RegSheet({ title, open, onClose, children, className = '' }: { title: string; open: boolean; onClose: () => void; children: ReactNode; className?: string }) {
    return (
        <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
            <SheetContent side="bottom" className={`registration-demo mx-auto max-h-[90dvh] max-w-xl overflow-y-auto rounded-t-lg border-border bg-background px-5 pb-8 text-foreground [&>button]:hidden ${className}`}>
                <div className="mx-auto mb-5 h-1 w-10 rounded bg-border" />
                <div className="mb-5 flex items-center justify-between">
                    <SheetTitle className="text-xl text-foreground">{title}</SheetTitle>
                    <Button variant="ghost" size="icon" aria-label="Close" onClick={onClose}>
                        <X />
                    </Button>
                </div>
                <SheetDescription className="sr-only">{title}</SheetDescription>
                {children}
            </SheetContent>
        </Sheet>
    );
}

export function StatusPill({ tone, children }: { tone: 'neutral' | 'info' | 'success' | 'warning' | 'danger'; children: ReactNode }) {
    return (
        <span className={`rd-status rd-status-${tone} max-w-[9.5rem] shrink-0`}>
            <span className="truncate">{children}</span>
        </span>
    );
}

export const ratingLabel = (p: { ratingSource: string; ratingVerified: boolean }) =>
    p.ratingSource === 'Not rated yet' ? 'Not rated yet' : `${p.ratingSource}${p.ratingSource === 'DUPR' ? (p.ratingVerified ? ' · Host-verified' : ' · Unverified') : ''}`;
