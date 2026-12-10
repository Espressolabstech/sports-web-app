// Large: light tilt and sheen that follow the pointer. Same maths as the design file, one listener for the page.
import { useEffect } from "react";

let users = 0;
function onMove(e: PointerEvent) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches || e.pointerType === "touch") return;
  const target = e.target as Element | null;
  const card = target && target.closest ? (target.closest("[data-tilt]") as HTMLElement | null) : null;
  document.querySelectorAll<HTMLElement>("[data-tilt].tilting").forEach((c) => {
    if (c !== card) { c.classList.remove("tilting"); c.style.transform = ""; }
  });
  if (!card) return;
  const r = card.getBoundingClientRect();
  const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
  card.classList.add("tilting");
  card.style.setProperty("--mx", (x * 100).toFixed(1) + "%");
  card.style.setProperty("--my", (y * 100).toFixed(1) + "%");
  card.style.transform = `perspective(900px) rotateY(${((x - 0.5) * 7).toFixed(2)}deg) rotateX(${((0.5 - y) * 7).toFixed(2)}deg)`;
}

export function useTilt() {
  useEffect(() => {
    if (users++ === 0) document.addEventListener("pointermove", onMove);
    return () => { if (--users === 0) document.removeEventListener("pointermove", onMove); };
  }, []);
}
