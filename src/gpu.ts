import { Map, Marker, setWorkerUrl } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url";
import { MapLibreOverlay } from "@deck.gl/maplibre";
import { center, routes, hubs } from "./data";
import { animate, useSim, type State } from "./simulation";
import {
  bindCamera,
  focus,
  offset,
  homeZoom,
  mobile,
  key,
  labels,
  satelliteURL,
  type Camera,
} from "./geo";
import { makeLayers } from "./layers";
import { style } from "./style";
setWorkerUrl(workerUrl);
export function gpu(node: HTMLElement, fail: () => void): Camera {
  const ratio = Math.min(devicePixelRatio, 1.5);
  const m = new Map({
    container: node,
    style,
    center,
    zoom: homeZoom(),
    pitch: mobile() ? 0 : 30,
    minZoom: 11.2,
    maxZoom: 16,
    maxBounds: [
      [-7.8, 33.43],
      [-7.38, 33.74],
    ],
    pixelRatio: ratio,
    attributionControl: false,
  });
  let alive = true;
  let online = !!key;
  const clean: (() => void)[] = [];
  const destroy = () => {
    alive = false;
    clean.forEach((f) => f());
    m.remove();
  };
  try {
    m.easeTo({ center, offset: offset(), duration: 0 });
    m.on("webglcontextlost", fail);
    m.on("error", (e) => {
      if ("sourceId" in e && e.sourceId === "online") {
        online = false;
        if (m.getLayer("online"))
          m.setLayoutProperty("online", "visibility", "none");
      } else fail();
    });
    function visibility(s: State) {
      for (const name of ["road0", "road1", "road2", "road3", "park", "ocean"])
        if (m.getLayer(name))
          m.setLayoutProperty(
            name,
            "visibility",
            s.satellite ? "none" : "visible",
          );
      for (const name of ["local", "online", "buildings"]) {
        if (m.getLayer(name))
          m.setLayoutProperty(
            name,
            "visibility",
            (
              name === "buildings"
                ? s.buildings
                : s.satellite && (name === "local" || online)
            )
              ? "visible"
              : "none",
          );
      }
    }
    m.once("idle", () => {
      node.dataset.ready = "true";
    });
    m.once("style.load", () => {
      if (!alive) return;
      const paint = {
        "raster-saturation": -0.61,
        "raster-brightness-max": 0.48,
        "raster-contrast": 0.13,
      };
      m.addSource("local", {
        type: "image",
        url: "/casablanca.jpg",
        coordinates: [
          [-7.8, 33.74],
          [-7.38, 33.74],
          [-7.38, 33.43],
          [-7.8, 33.43],
        ],
      });
      m.addLayer(
        { id: "local", type: "raster", source: "local", paint },
        "buildings",
      );
      if (key) {
        m.addSource("online", {
          type: "raster",
          tileSize: 256,
          tiles: [satelliteURL],
          maxzoom: 19,
        });
        m.addLayer(
          { id: "online", type: "raster", source: "online", paint },
          "buildings",
        );
      }
      visibility(useSim.getState());
    });
    clean.push(
      useSim.subscribe((s, p) => {
        if (s.satellite !== p.satellite || s.buildings !== p.buildings)
          visibility(s);
      }),
    );
    for (const [name, x, y] of labels) {
      const element = document.createElement("div");
      element.className = "district";
      element.textContent = name;
      new Marker({ element }).setLngLat([x, y]).addTo(m);
    }
    hubs.forEach((name, i) => {
      const element = document.createElement("div");
      element.className = "hub";
      element.title = name;
      element.textContent = "C" + (i + 1);
      new Marker({ element }).setLngLat(routes[i].path[0]).addTo(m);
    });
    const layers = makeLayers();
    const overlay = new MapLibreOverlay({
      interleaved: false,
      parameters: { depthCompare: "always", depthWriteEnabled: false },
      useDevicePixels: ratio,
      pickingRadius: 4,
      onError: fail,
    });
    m.addControl(overlay);
    const camera = bindCamera((center, zoom, duration) =>
      m.easeTo({ center, zoom, duration, offset: offset() }),
    );
    m.on("dragstart", camera.drag);
    clean.push(
      camera.stop,
      animate((t, s) => {
        try {
          overlay.setProps({ layers: layers(t, s) });
          if (camera.follow() && !m.isMoving()) {
            const p = focus(s, t),
              v = m.project(p),
              [x, y] = offset();
            if (
              Math.hypot(
                v.x - node.clientWidth / 2 - x,
                v.y - node.clientHeight / 2 - y,
              ) > 2
            )
              m.easeTo({ center: p, offset: [x, y], duration: 0 });
          }
        } catch {
          fail();
        }
      }),
    );
    return {
      destroy,
      home: camera.home,
      zoom: (n) => m.zoomTo(m.getZoom() + n),
    };
  } catch (error) {
    destroy();
    throw error;
  }
}
