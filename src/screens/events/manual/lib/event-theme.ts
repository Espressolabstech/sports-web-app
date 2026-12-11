// Shared dark "event theme" primitives used across tournament screens (organizer + player).

export const ink = { backgroundColor: "hsl(var(--event-ink))" };
export const inkSoft = { backgroundColor: "hsl(var(--event-ink-soft))" };
export const onInk = { color: "hsl(var(--event-on-ink))" };
export const onInkMuted = { color: "hsl(var(--event-on-ink-muted))" };
export const accentBg = {
  backgroundColor: "hsl(var(--event-accent))",
  color: "hsl(var(--event-accent-foreground))",
};

export type FillTone = "open" | "filling" | "full";

/**
 * Fill-bar progression colours.
 *
 * A full tournament is a *good* state, so it uses the brand lime, never
 * `--event-full` — that red is reserved for validation errors and warnings.
 */
export function fillColor(status: FillTone) {
  return status === "full"
    ? "hsl(var(--event-fill-full))"
    : status === "filling"
      ? "hsl(var(--event-filling))"
      : "hsl(var(--event-fill-open))";
}
