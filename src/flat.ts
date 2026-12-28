import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { center, routes, deliveries, position, hubs, type Point } from "./data";
import {
  animate,
  vehicle,
  delivery,
  matches,
  score,
  useSim,
  type State,
} from "./simulation";
import {
  bindCamera,
  focus,
  homeZoom,
  key,
  labels,
  mobile,
  offset,
  satelliteURL,
  selected,
  type Camera,
} from "./geo";

const ll = ([x, y]: Point) => L.latLng(y, x);
const bounds = L.latLngBounds([33.43, -7.8], [33.74, -7.38]);
export function flat(node: HTMLElement): Camera {
  const m = L.map(node, {
    attributionControl: false,
    zoomControl: false,
    zoomSnap: 0.05,
    minZoom: 12.2,
    maxZoom: 17,
    maxBounds: bounds,
    zoomAnimation: false,
  });
  const target = (p: Point, z: number) =>
    m.unproject(m.project(ll(p), z).subtract(L.point(...offset())), z);
  const z = homeZoom() + 1;
  m.setView(target(center, z), z);
  L.imageOverlay("/streets.jpg", bounds).addTo(m);
  const photo = L.imageOverlay("/casablanca.jpg", bounds, {
    className: "photography",
  }).addTo(m);
  const online = key
    ? L.tileLayer(satelliteURL, { className: "photography", maxZoom: 18 })
    : null;
  online?.on("tileerror", () => online.remove());
  function style(s: State) {
    photo.setOpacity(s.satellite ? 1 : 0);
    if (online) {
      if (s.satellite) online.addTo(m);
      else online.remove();
    }
  }
  style(useSim.getState());
  const unstyle = useSim.subscribe((s, p) => {
    if (s.satellite !== p.satellite) style(s);
  });
  const canvas = document.createElement("canvas");
  canvas.className = "fleetCanvas";
  node.append(canvas);
  const c = canvas.getContext("2d")!;
  const camera = bindCamera((p, zoom, ms) => {
    const dest = target(p, zoom + 1);
    if (ms) m.flyTo(dest, zoom + 1, { duration: ms / 1000 });
    else m.setView(dest, zoom + 1);
  });
  m.on("dragstart", camera.drag);
  let t = useSim.getState().time,
    selectedAt = 0;
  const selection = useSim.subscribe((s, p) => {
    if (s.vehicle !== p.vehicle) selectedAt = performance.now();
  });
  const xy = (p: Point) => m.latLngToContainerPoint(ll(p));
  let hits: { p: L.Point; click: () => void }[] = [];
  function paint() {
    const s = useSim.getState(),
      id = selected(s),
      size = m.getSize(),
      dpr = Math.min(devicePixelRatio, 1.5);
    if (
      canvas.width !== Math.round(size.x * dpr) ||
      canvas.height !== Math.round(size.y * dpr)
    ) {
      canvas.width = Math.round(size.x * dpr);
      canvas.height = Math.round(size.y * dpr);
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    c.clearRect(0, 0, size.x, size.y);
    hits = [];
    function dot(p: L.Point, r: number, color: string, border = "transparent") {
      c.beginPath();
      c.arc(p.x, p.y, r, 0, Math.PI * 2);
      c.fillStyle = color;
      c.fill();
      c.lineWidth = 1.4;
      c.strokeStyle = border;
      c.stroke();
    }
    c.textAlign = "center";
    c.font = "500 12px sans-serif";
    c.fillStyle = "#ffffff99";
    for (const [name, x, y] of labels) {
      const p = xy([x, y]);
      c.fillText(name, p.x, p.y);
    }
    for (const d of deliveries) {
      if (!matches(d, s) && d.id !== s.delivery) continue;
      const p = xy(d.point),
        risk = d.eta <= s.time ? 0 : score(d, s);
      if (s.heat && risk >= 50) {
        const g = c.createRadialGradient(p.x, p.y, 1, p.x, p.y, 65);
        g.addColorStop(0, "#ed5151bd");
        g.addColorStop(1, "#eba44800");
        c.fillStyle = g;
        c.fillRect(p.x - 65, p.y - 65, 130, 130);
      }
      dot(
        p,
        d.id === s.delivery ? 8 : risk >= 50 ? 4 : 2,
        risk >= 75
          ? "#ed5151"
          : risk >= 50
            ? "#eba448"
            : d.eta <= s.time
              ? "#83d66ba0"
              : "#ffffff99",
        d.id === s.delivery ? "white" : "#1118",
      );
      hits.push({ p, click: () => delivery(d.id) });
    }
    for (const r of routes) {
      const active = r.id === id;
      const p = xy(position(r, t));
      c.lineJoin = "round";
      c.lineCap = "round";
      c.beginPath();
      const start = active
        ? 0
        : Math.max(0, r.times.findIndex((v) => v >= t - 185) - 1);
      for (let i = start; i < r.path.length; i++) {
        if (!active && r.times[i] > t) break;
        const v = xy(r.path[i]);
        c.lineTo(v.x, v.y);
      }
      if (!active) c.lineTo(p.x, p.y);
      c.strokeStyle = active ? "white" : id >= 0 ? "#ffffff42" : "#ffffffbe";
      c.lineWidth = active ? 2.4 : 1.45;
      c.stroke();
      if (s.traffic && !mobile())
        dot(xy(position(r, (t * 0.65 + r.id * 83) % 2900)), 1.5, "#dec69a");
      dot(p, active ? 14 : 9, "#ffffff26", "#ffffff55");
      dot(p, active ? 8 : 5, "#fff", "#252525");
      hits.push({ p, click: () => vehicle(r.id) });
    }
    hubs.forEach((_, i) => {
      const p = xy(routes[i].path[0]);
      c.fillStyle = "#151515";
      c.strokeStyle = "#eee";
      c.beginPath();
      c.roundRect(p.x - 11, p.y - 11, 22, 22, 6);
      c.fill();
      c.stroke();
      c.fillStyle = "white";
      c.fillText("C" + (i + 1), p.x, p.y + 4);
    });
  }
  m.on("click", (e) =>
    hits
      .slice()
      .reverse()
      .find((h) => h.p.distanceTo(e.containerPoint) < 10)
      ?.click(),
  );
  m.on("move resize", paint);
  const observer = new ResizeObserver(() => m.invalidateSize());
  observer.observe(node);
  const stop = animate((time, s) => {
    t = time;
    if (camera.follow() && performance.now() - selectedAt > 750) {
      const dest = target(focus(s, t), m.getZoom());
      if (
        m.latLngToContainerPoint(dest).distanceTo(m.getSize().divideBy(2)) > 3
      )
        m.panTo(dest, { animate: false });
    }
    paint();
  });
  return {
    home: camera.home,
    zoom: (n) => m.setZoom(m.getZoom() + n),
    destroy() {
      stop();
      observer.disconnect();
      selection();
      camera.stop();
      unstyle();
      m.off();
      m.remove();
      canvas.remove();
    },
  };
}
