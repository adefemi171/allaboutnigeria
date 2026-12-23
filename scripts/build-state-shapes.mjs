// Rebuild after scripts/build-map-data.mjs. Use the same GRID3 / geoBoundaries
// cells for the SVG, globe and camera extents as the 3D terrain.
import { readFileSync, writeFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { worldToLatLon } from "../src/lib/map/projection.ts";

const { width, height, xMin, zMin, cell, states } = JSON.parse(readFileSync("public/data/map/grid.json", "utf8"));
const flags = gunzipSync(readFileSync("public/data/map/grid.dat")).subarray(width * height * 2);
const stride = width + 1;
const xy = (id) => [id % stride, Math.floor(id / stride)];
const region = (x, y) => x < 0 || y < 0 || x >= width || y >= height ? 0 : flags[y * width + x] & 63;

// Trace clockwise around each cell. Shared borders have opposite winding.
// Keep junctions fixed, so neighbouring polygons meet after simplification.
const edges = Array.from({ length: states.length + 1 }, () => new Map());
const fixed = new Set();
function edge(i, j, a, b) {
  if (i === j) return;
  for (const index of j ? [i] : [i, 0]) {
    const next = edges[index].get(a) ?? [];
    next.push(b);
    edges[index].set(a, next);
  }
}
for (let y = 0; y < height; y++) {
  for (let x = 0; x < width; x++) {
    const i = region(x, y);
    const a = y * stride + x;
    if (new Set([i, region(x-1,y), region(x,y-1), region(x-1,y-1)]).size > 2) fixed.add(a);
    if (!i) continue;
    edge(i, region(x,y-1), a, a+1);
    edge(i, region(x+1,y), a+1, a+1+stride);
    edge(i, region(x,y+1), a+1+stride, a+stride);
    edge(i, region(x-1,y), a+stride, a);
  }
}

function rings(graph) {
  const result = [];
  while (graph.size) {
    const first = graph.keys().next().value;
    const ring = [first];
    let id = first;
    do {
      const next = graph.get(id);
      const end = next.pop();
      if (!next.length) graph.delete(id);
      ring.push(end);
      id = end;
    } while (id !== first);
    result.push(ring);
  }
  return result.sort((a,b) => b.length - a.length);
}

// Douglas-Peucker with a stable tie break in either direction.
function simplify(line, tolerance) {
  const [x,y] = xy(line[0]);
  const [u,v] = xy(line.at(-1));
  let best = -1;
  let max = tolerance;
  for (let k = 1; k < line.length - 1; k++) {
    const [a,b] = xy(line[k]);
    const d = x === u && y === v ? Math.hypot(a-x,b-y)
      : Math.abs((a-x)*(v-y)-(b-y)*(u-x)) / Math.hypot(u-x,v-y);
    if (d > max || (d === max && best > 0 && line[k] < line[best])) {
      best = k;
      max = d;
    }
  }
  if (best < 0) return [line[0], line.at(-1)];
  return [...simplify(line.slice(0,best+1), tolerance).slice(0,-1), ...simplify(line.slice(best), tolerance)];
}

function path(ring) {
  const ids = ring.slice(0, -1);
  const start = Math.max(0, ids.findIndex(id => fixed.has(id)));
  const loop = [...ids.slice(start), ...ids.slice(0, start+1)];
  let from = 0;
  const points = [];
  for (let i = 1; i < loop.length; i++) {
    if (!fixed.has(loop[i]) && i < loop.length - 1) continue;
    points.push(...simplify(loop.slice(from,i+1), .8).slice(0,-1));
    from = i;
  }
  const draw = points.length < 3 ? ids : points;
  return "M" + draw.map(id => xy(id).join(",")).join(" ") + "Z";
}

const country = rings(edges[0])[0];
const outline = simplify(country, 2).map(id => {
  const [x,y] = xy(id);
  const [lat,lon] = worldToLatLon(xMin + x * cell, zMin + y * cell);
  return [+lon.toFixed(4), +lat.toFixed(4)];
});
const paths = {};
const regions = states.map(({iso, name, label, x, z}, i) => {
  const polygons = rings(edges[i+1]);
  const points = polygons.flat().map(xy);
  const xs = points.map(([col]) => xMin + col * cell);
  const zs = points.map(([,row]) => zMin + row * cell);
  const slug = iso === "NG-FC" ? "abuja" : name.toLowerCase().replaceAll(" ", "-");
  paths[slug] = polygons.map(path).join("");
  return {slug, label, code: iso.slice(3), x: (x-xMin)/cell, y: (z-zMin)/cell,
    west: Math.min(...xs), east: Math.max(...xs), north: Math.min(...zs), south: Math.max(...zs)};
});
function save(name, value) {
  const file = "src/data/" + name + ".json";
  const data = JSON.stringify(value) + "\n";
  if (process.argv.includes("--check")) {
    if (data !== readFileSync(file, "utf8")) throw new Error("Stale map data in " + file);
  } else writeFileSync(file, data);
}
save("state-paths", paths);
save("state-regions", regions);
save("nigeria-outline", outline);
