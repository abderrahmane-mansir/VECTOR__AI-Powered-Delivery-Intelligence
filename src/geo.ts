import {
  center,
  position,
  routes,
  deliveries,
  type Point,
  type Delivery,
} from "./data";
import { useSim, type State, score } from "./simulation";
export const key = import.meta.env.VITE_MAPTILER_KEY?.trim();
export const satelliteURL =
  "https://api.maptiler.com/tiles/satellite-v2/{z}/{x}/{y}.jpg?key=" +
  encodeURIComponent(key || "");
export const labels: [string, number, number][] = [
  ["Casablanca", -7.616, 33.596],
  ["Maârif", -7.635, 33.576],
  ["Anfa", -7.663, 33.596],
  ["Roches Noires", -7.568, 33.608],
  ["Hay Mohammadi", -7.553, 33.581],
  ["Sidi Moumen", -7.51, 33.571],
  ["Oasis", -7.638, 33.548],
  ["Mers Sultan", -7.599, 33.561],
  ["Aïn Chock", -7.595, 33.536],
  ["Ben M’Sik", -7.563, 33.553],
  ["Belvédère", -7.588, 33.594],
  ["Habous", -7.607, 33.579],
];
export const district = ([x, y]: Point) =>
  labels.reduce((a, b) =>
    Math.hypot(a[1] - x, a[2] - y) < Math.hypot(b[1] - x, b[2] - y) ? a : b,
  )[0];
export const duration = matchMedia("(prefers-reduced-motion:reduce)").matches
  ? 0
  : 720;
export const mobile = () => innerWidth <= 820;
export const homeZoom = () =>
  mobile()
    ? 11.85
    : Math.min(
        12.9,
        12.21 + Math.log2(Math.min(innerWidth / 1440, innerHeight / 900)),
      );
export const offset = (): Point =>
  mobile()
    ? [
        0,
        selected(useSim.getState()) >= 0
          ? -Math.max(130, innerHeight * 0.25)
          : -15,
      ]
    : [selected(useSim.getState()) >= 0 ? 0 : 185, -24];
export function focus(s: State, t = s.time) {
  return (
    deliveries[s.delivery]?.point ??
    (routes[s.vehicle] ? position(routes[s.vehicle], t) : center)
  );
}
export function selected(s: State) {
  return deliveries[s.delivery]?.vehicle ?? s.vehicle;
}
export type Camera = {
  zoom: (delta: number) => void;
  home: () => void;
  destroy: () => void;
};
export function bindCamera(go: (p: Point, zoom: number, ms: number) => void) {
  let following = false;
  const home = () => {
    following = false;
    go(center, homeZoom(), duration);
  };
  function select(s: State) {
    following = s.vehicle >= 0;
    go(focus(s), selected(s) < 0 ? homeZoom() : 13.62, duration);
  }
  const stop = useSim.subscribe((s, p) => {
    if (
      s.vehicle !== p.vehicle ||
      s.delivery !== p.delivery ||
      s.reset !== p.reset
    )
      select(s);
  });
  if (selected(useSim.getState()) >= 0) select(useSim.getState());
  return {
    stop,
    home,
    drag: () => {
      following = false;
    },
    follow: () => following,
  };
}
export const group = (id: number) => ["Fourgons", "Camions", "Motos"][id % 3];
export const byRoute = (i: number) => deliveries.filter((d) => d.vehicle === i);
export function delay(d: Delivery, s: State) {
  return Math.round(score(d, s) * 0.27 + ((d.id * 11) % 5));
}
export function facts(d: Delivery, s: State) {
  const done = s.ai && s.applied.includes(d.id);
  return {
    confirmed: done || (d.risk < 50 && d.id % 4 !== 0),
    address: done || d.risk < 70,
    traffic: delay(d, s) > 15 ? "Dense" : delay(d, s) > 7 ? "Modéré" : "Fluide",
  };
}
