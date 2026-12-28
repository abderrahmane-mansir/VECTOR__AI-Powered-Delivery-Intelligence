import { selected as activeId } from "./geo";
import { TripsLayer } from "@deck.gl/geo-layers";
import { PathLayer, ScatterplotLayer } from "@deck.gl/layers";
import { HeatmapLayer } from "@deck.gl/aggregation-layers";
import type { Color } from "@deck.gl/core";
import {
  deliveries,
  position,
  routes,
  type Route,
  type Delivery,
} from "./data";
import { vehicle, delivery, matches, score, type State } from "./simulation";
const white: Color = [255, 255, 255];
const path = (r: Route) => r.path;
const point = (d: Delivery) => d.point;
export function makeLayers() {
  let prev = "",
    visible: Delivery[] = [],
    traffic: Route[] = [],
    selected: Route[] = [];
  let last = -2;
  const mobile = innerWidth < 720;
  for (let i = 0; i < (mobile ? 15 : 90); i++) {
    const r = routes[i % 30];
    traffic.push({
      ...r,
      times: r.times.map((t) => t * 1.6 - ((i * 389) % 1450)),
    });
  }
  return (t: number, s: State) => {
    const key = [
      s.filter,
      s.ai,
      s.applied.join(","),
      deliveries.filter((d) => d.eta <= s.time).length,
      s.delivery,
    ].join("|");
    if (key !== prev) {
      prev = key;
      visible = deliveries.filter((d) => matches(d, s) || s.delivery === d.id);
    }
    if (last !== activeId(s)) {
      selected = activeId(s) < 0 ? [] : [routes[activeId(s)]];
      last = activeId(s);
    }
    const heads = routes.map((r) => ({ id: r.id, p: position(r, t) }));
    return [
      s.heat &&
        new HeatmapLayer<Delivery>({
          id: "risks",
          data: visible,
          getPosition: point,
          getWeight: (d) => (d.eta > s.time ? score(d, s) ** 3 : 0),
          radiusPixels: mobile ? 38 : 70,
          opacity: 0.65,
          updateTriggers: { getWeight: key },
        }),
      new ScatterplotLayer<Delivery>({
        id: "points",
        data: visible,
        getPosition: point,
        pickable: true,
        radiusUnits: "pixels",
        billboard: true,
        getRadius: (d) =>
          d.id === s.delivery
            ? 8
            : d.eta <= s.time
              ? 2
              : score(d, s) >= 50
                ? 4
                : 2.6,
        getFillColor: (d) =>
          d.eta <= s.time
            ? [131, 214, 107, 155]
            : score(d, s) >= 75
              ? [237, 81, 81]
              : score(d, s) >= 50
                ? [235, 164, 72]
                : [255, 255, 255, 140],
        stroked: true,
        getLineColor: (d) =>
          d.id === s.delivery ? [255, 255, 255] : [6, 9, 15, 170],
        lineWidthUnits: "pixels",
        getLineWidth: 1,
        onClick: ({ object }) => {
          if (object) delivery(object.id);
        },
      }),
      s.traffic &&
        new TripsLayer<Route>({
          id: "traffic",
          data: traffic,
          getPath: path,
          getTimestamps: (r) => r.times,
          getColor: [235, 211, 167],
          widthMinPixels: 1.8,
          currentTime: t,
          trailLength: 29,
          opacity: 0.9,
        }),
      new PathLayer<Route>({
        id: "selection",
        data: selected,
        getPath: path,
        getColor: [255, 255, 255, 205],
        widthMinPixels: 2.4,
      }),
      ...[true, false].map(
        (glow) =>
          new TripsLayer<Route>({
            id: "trail" + glow,
            data: routes,
            getPath: path,
            getTimestamps: (r) => r.times,
            getColor: white,
            widthMinPixels: glow ? 4 : 1.6,
            opacity: glow ? 0.11 : activeId(s) >= 0 ? 0.32 : 1,
            jointRounded: true,
            capRounded: true,
            currentTime: t,
            trailLength: 210,
          }),
      ),
      ...[true, false].map(
        (glow) =>
          new ScatterplotLayer<(typeof heads)[number]>({
            id: "head" + glow,
            data: heads,
            getPosition: (h) => h.p,
            radiusUnits: "pixels",
            getRadius: (h) => (glow ? 12 : 5) + (activeId(s) === h.id ? 3 : 0),
            billboard: true,
            getFillColor: glow ? [255, 255, 255, 52] : [245, 245, 245],
            stroked: !glow,
            getLineColor: [30, 30, 30],
            lineWidthUnits: "pixels",
            getLineWidth: 2,
            pickable: glow,
            onClick: ({ object }) => {
              if (object) vehicle(object.id);
            },
          }),
      ),
    ];
  };
}
