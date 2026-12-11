// Pick a photo: it's square-cropped from the centre and uploaded to PlayPass. Shown as a round preview.
import { useRef, useState } from 'react';
import { Camera } from 'lucide-react';
import { onInk, onInkMuted } from '../events/manual/lib/event-theme';
import { uploadPhoto } from './profile-api';

export default function PhotoPicker({ value, onChange }: { value?: string | null; onChange: (url: string) => void }) {
    const input = useRef<HTMLInputElement>(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const pick = async (file?: File) => {
        if (!file) return;
        if (!file.type.startsWith('image/')) return setError('Choose an image file.');
        if (file.size > 15 * 1024 * 1024) return setError('That photo is too large. Pick one under 15 MB.');
        setBusy(true);
        setError('');
        try {
            onChange(await uploadPhoto(file));
        } catch {
            setError('Could not upload the photo. Try again.');
        } finally {
            setBusy(false);
            if (input.current) input.current.value = '';
        }
    };
    return (
        <div className="flex flex-col items-center gap-3">
            <button type="button" onClick={() => input.current?.click()} disabled={busy} aria-label={value ? 'Change photo' : 'Add photo'}
                className="relative flex h-28 w-28 items-center justify-center overflow-hidden rounded-full border active:opacity-70"
                style={{ borderColor: 'hsl(var(--event-on-ink) / 0.2)', backgroundColor: 'hsl(var(--event-on-ink) / 0.08)' }}>
                {value ? <img src={value} alt="" className="h-full w-full object-cover" /> : <Camera className="h-7 w-7" style={onInkMuted} />}
                {busy && <span className="absolute inset-0 flex items-center justify-center bg-black/50 text-xs font-semibold" style={onInk}>Uploading…</span>}
            </button>
            <span className="text-sm font-semibold" style={onInk}>{value ? 'Change photo' : 'Add a photo'}</span>
            {error && <span role="alert" className="text-xs" style={{ color: 'hsl(var(--event-full))' }}>{error}</span>}
            <input ref={input} type="file" accept="image/jpeg,image/png,image/webp,image/heic" className="hidden" onChange={(e) => pick(e.target.files?.[0])} />
        </div>
    );
}
