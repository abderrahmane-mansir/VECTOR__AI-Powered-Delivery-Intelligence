import { GeoJSONVT } from "@maplibre/geojson-vt";
import { fromGeojsonVt } from "@maplibre/vt-pbf";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
const read = (name) => JSON.parse(readFileSync("public/" + name + ".geojson"));
const city = read("city");
city.features = city.features.flatMap((f) =>
  f.geometry.type === "MultiLineString"
    ? f.geometry.coordinates.map((coordinates) => ({
        ...f,
        geometry: { type: "LineString", coordinates },
      }))
    : [f],
);
const options = { maxZoom: 14, tolerance: 2 };
const roads = new GeoJSONVT(city, options);
const blocks = new GeoJSONVT(read("buildings"), options);
mkdirSync("public/tiles", { recursive: true });
for (let z = 11; z <= 13; z++) {
  const x = (lng) => Math.floor(((lng + 180) / 360) * 2 ** z);
  const y = (lat) =>
    Math.floor(
      ((1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) / 2) *
        2 ** z,
    );
  for (let i = x(-7.8); i <= x(-7.38); i++)
    for (let j = y(33.74); j <= y(33.43); j++) {
      const tile = roads.getTile(z, i, j);
      const b = z > 11 ? blocks.getTile(z, i, j) : null;
      const bytes = fromGeojsonVt(
        { city: tile || { features: [] }, ...(b ? { blocks: b } : {}) },
        { version: 2 },
      );
      writeFileSync("public/tiles/" + [z, i, j].join("-") + ".mvt", bytes);
    }
}
