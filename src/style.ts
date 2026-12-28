import type { StyleSpecification } from "maplibre-gl";
export const style: StyleSpecification = {
  version: 8,
  sources: {
    city: {
      type: "vector",
      tiles: [location.origin + "/tiles/{z}-{x}-{y}.mvt"],
      minzoom: 11,
      maxzoom: 13,
      bounds: [-7.8, 33.43, -7.38, 33.74],
      attribution:
        '<a href="https://www.openstreetmap.org/copyright" target="_blank">© OpenStreetMap</a> · ODbL',
    },
  },
  layers: [
    {
      type: "background",
      id: "ground",
      paint: { "background-color": "#111c29" },
    },
    {
      type: "fill",
      source: "city",
      "source-layer": "city",
      id: "ocean",
      filter: ["==", "level", 5],
      paint: { "fill-color": "#04101b" },
    },
    {
      type: "fill",
      source: "city",
      "source-layer": "city",
      id: "park",
      filter: ["==", "level", 4],
      paint: { "fill-color": "#123034" },
    },
    ...["#202e40", "#2b3c50", "#43576c", "#5b7187"].map((color, i) => ({
      type: "line" as const,
      id: "road" + i,
      source: "city",
      "source-layer": "city",
      filter: ["==", "level", i] as ["==", string, number],
      paint: {
        "line-color": color,
        "line-width": [
          "interpolate",
          ["linear"],
          ["zoom"],
          11,
          0.45 + i * 0.23,
          13,
          0.85 + i * 0.6,
          16,
          2 + i * 2,
        ] as [
          "interpolate",
          ["linear"],
          ["zoom"],
          number,
          number,
          number,
          number,
          number,
          number,
        ],
      },
    })),
    {
      type: "fill-extrusion",
      id: "buildings",
      source: "city",
      "source-layer": "blocks",
      minzoom: 12,
      paint: {
        "fill-extrusion-color": "#28394a",
        "fill-extrusion-height": ["get", "h"],
        "fill-extrusion-opacity": 0.72,
      },
    },
  ],
};
