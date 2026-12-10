const DEVICE_KEY = 'playpass:device-id';

/** A random id for this browser, so "Interested" taps count once per device without signing in. */
export function deviceId(): string {
    try {
        const saved = window.localStorage.getItem(DEVICE_KEY);
        if (saved && /^[A-Za-z0-9-]{16,64}$/.test(saved)) return saved;
        const id = crypto.randomUUID();
        window.localStorage.setItem(DEVICE_KEY, id);
        return id;
    } catch {
        return crypto.randomUUID();
    }
}
