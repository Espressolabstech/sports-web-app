// The host dashboard's look: the event theme's ink with a soft colour wash, and liquid-glass cards.
import type { CSSProperties } from "react";

export const dashBg: CSSProperties = {
  backgroundColor: "hsl(var(--event-ink))",
  backgroundImage:
    "radial-gradient(90% 520px at 100% 0%, hsl(var(--event-teal) / 0.38), transparent 62%), radial-gradient(70% 420px at 0% 30%, hsl(var(--event-accent) / 0.07), transparent 60%)",
  backgroundRepeat: "no-repeat",
  color: "hsl(var(--event-on-ink))",
};

export const glass: CSSProperties = {
  border: "1px solid hsl(var(--event-on-ink) / 0.12)",
  backgroundImage:
    "linear-gradient(145deg, hsl(var(--event-on-ink) / 0.11), hsl(var(--event-on-ink) / 0.03) 45%, hsl(var(--event-on-ink) / 0.06))",
  boxShadow: "inset 0 1px 0 hsl(var(--event-on-ink) / 0.2), 0 24px 48px -28px hsl(var(--event-ink))",
  WebkitBackdropFilter: "blur(28px) saturate(1.4)",
  backdropFilter: "blur(28px) saturate(1.4)",
};

export const roundButton: CSSProperties = {
  backgroundColor: "hsl(var(--event-on-ink) / 0.1)",
  border: "1px solid hsl(var(--event-on-ink) / 0.1)",
  color: "hsl(var(--event-on-ink))",
};
