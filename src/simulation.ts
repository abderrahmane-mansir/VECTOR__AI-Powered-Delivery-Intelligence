import { create } from "zustand";
import type { Delivery } from "./data";
export type Filter = "Toutes" | "À risque" | "Critiques" | "Livrées";
const initial = {
  time: 1420,
  playing: !matchMedia("(prefers-reduced-motion: reduce)").matches,
  speed: 1,
  ai: true,
  traffic: false,
  heat: false,
  buildings: false,
  satellite: true,
  vehicle: -1,
  delivery: -1,
  filter: "Toutes" as Filter,
  applied: [] as number[],
  reset: 0,
};
export type State = typeof initial;
export const useSim = create<State>(() => initial);
export const set = useSim.setState;
export const vehicle = (vehicle: number) => set({ vehicle, delivery: -1 });
export const delivery = (delivery: number) => set({ delivery, vehicle: -1 });
export const reset = () =>
  set({ ...initial, reset: useSim.getState().reset + 1 });
export function score(d: Delivery, s: State) {
  return s.ai && s.applied.includes(d.id) ? Math.round(d.risk * 0.33) : d.risk;
}
export function matches(d: Delivery, s: State) {
  return (
    s.filter === "Toutes" ||
    (s.filter === "Livrées"
      ? d.eta <= s.time
      : d.eta > s.time && score(d, s) >= (s.filter === "À risque" ? 50 : 75))
  );
}
export function animate(draw: (time: number, s: State) => void) {
  let frame = 0,
    last = 0,
    published = 0,
    t = 0,
    prev = -1,
    prior: State | undefined;
  function run(now: number) {
    frame = requestAnimationFrame(run);
    const s = useSim.getState();
    if (!s.playing && s === prior) {
      last = now;
      return;
    }
    if (last && now - last < 32 && s === prior) return;
    if (s.time !== prev) t = s.time;
    else if (last && s.playing)
      t = Math.min(3600, t + Math.min(now - last, 250) * 0.008 * s.speed);
    last = now;
    // Publish at most eight clock ticks per second, even at accelerated speeds.
    prev = s.time;
    if ((now - published >= 125 || t === 3600) && Math.floor(t) !== s.time) {
      published = now;
      prev = Math.floor(t);
      set({ time: prev, playing: prev < 3600 && s.playing });
    }
    prior = useSim.getState();
    draw(t, prior);
  }
  function visibility() {
    cancelAnimationFrame(frame);
    last = 0;
    if (!document.hidden) frame = requestAnimationFrame(run);
  }
  document.addEventListener("visibilitychange", visibility);
  visibility();
  return () => {
    cancelAnimationFrame(frame);
    document.removeEventListener("visibilitychange", visibility);
  };
}
