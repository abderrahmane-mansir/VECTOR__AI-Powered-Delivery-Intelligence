import { predict } from "./prediction";
export type Point = [number, number];
interface Raw {
  path: Point[];
  stops: number[];
}
export interface Route extends Raw {
  times: number[];
  id: number;
  length: number;
}
export interface Delivery {
  id: number;
  vehicle: number;
  point: Point;
  eta: number;
  risk: number;
}
export const center: Point = [-7.5898, 33.5731];
export const drivers =
  "Yassine Amrani,Salma Bennani,Mehdi Alaoui,Karim El Fassi,Nadia Tazi,Amine Idrissi,Hamza Berrada,Imane Lahlou,Omar Chraibi,Sara El Alami,Anas Tahiri,Ayoub Mansouri,Adil Rami,Meryem Saidi,Rachid Filali,Samir Azizi,Ali Naciri,Hajar Belkadi,Ilyas Dahbi,Othmane Kettani,Leila Cherkaoui,Reda Mekki,Sofiane Zaki,Badr Amani,Anas Sabri,Rania Fikri,Nabil Abdi,Walid Hakimi,Kenza Bahi,Younes Radi".split(
    ",",
  );
export const hubs = ["Anfa", "Roches Noires", "Mers Sultan"];
export const routes: Route[] = [],
  deliveries: Delivery[] = [];
export const pad = (n: number) => String(n).padStart(2, "0");
export const code = (i: number) => "V-" + String(i + 1).padStart(3, "0");
export const ref = (i: number) => "L-" + (1001 + i);
export function clock(t: number) {
  return pad(9 + Math.floor(t / 3600)) + ":" + pad(Math.floor(t / 60) % 60);
}
export async function load() {
  const raw: Raw[] = await (await fetch("/routes.json")).json();
  raw.forEach(({ path, stops }, id) => {
    const times = [0];
    for (let i = 1; i < path.length; i++) {
      const [x, y] = path[i - 1];
      times.push(
        times[i - 1] +
          Math.hypot((path[i][0] - x) * 92800, (path[i][1] - y) * 111000),
      );
    }
    const length = times.at(-1)!;
    const duration = 3000 + ((id * 137) % 601);
    const route = {
      path,
      stops,
      id,
      length,
      times: times.map((v) => (v / length) * duration),
    };
    routes.push(route);
    for (const i of stops) {
      const k = deliveries.length;
      deliveries.push({
        id: k,
        vehicle: id,
        point: path[i],
        eta: Math.ceil(route.times[i]),
        risk: predict(k),
      });
    }
  });
}
export function position(r: Route, t: number): Point {
  let a = 0,
    b = r.times.length - 1;
  if (t >= r.times[b]) return r.path[b];
  while (b - a > 1) {
    const m = (a + b) >> 1;
    if (r.times[m] > t) b = m;
    else a = m;
  }
  const u = (t - r.times[a]) / (r.times[b] - r.times[a] || 1);
  return [
    r.path[a][0] * (1 - u) + r.path[b][0] * u,
    r.path[a][1] * (1 - u) + r.path[b][1] * u,
  ];
}
