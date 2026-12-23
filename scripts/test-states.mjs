// Run with Node 22.18+ from the repository root.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { NIGERIA_STATES, capitalFor } from "../src/data/nigeria-states.ts";
import { NIGERIA_PLACES } from "../src/data/nigeria-places.ts";
import { latLonToWorld } from "../src/lib/map/projection.ts";
import { countryBounds, frameRegion, mapInsets, FOV } from "../src/lib/map/framing.ts";

const json = file => JSON.parse(readFileSync(file, "utf8"));
const meta = json("public/data/map/grid.json");
const regions = json("src/data/state-regions.json");
const paths = json("src/data/state-paths.json");
const {width, height, cell, xMin, zMin} = meta;
const flags = gunzipSync(readFileSync("public/data/map/grid.dat")).subarray(2 * width * height);

function stateAt(x, z) {
  const pos = Math.floor((z-zMin)/cell) * width + Math.floor((x-xMin)/cell);
  return meta.states[(flags[pos] & 63) - 1]?.iso;
}

function inside(path, x, y) {
  let hit = false;
  for (const shape of path.matchAll(/M([^Z]+)Z/g)) {
    const points = shape[1].split(" ").map(p => p.split(",").map(Number));
    let [a,b] = points.at(-1);
    for (const [u,v] of points) {
      if ((b > y) !== (v > y) && x < (u-a) * (y-b) / (v-b) + a) hit = !hit;
      [a,b] = [u,v];
    }
  }
  return hit;
}

test("all 36 states and the FCT have distinct shapes, interior labels and correctly placed capitals", () => {
  assert.equal(regions.length, 37);
  assert.equal(new Set(regions.map(r => r.code)).size, 37);
  assert.equal(new Set(Object.values(paths)).size, 37);
  assert.equal(NIGERIA_STATES.length, regions.length);
  for (const region of regions) {
    const {slug, code, x, y} = region;
    const profile = NIGERIA_STATES.find(s => s.slug === slug);
    const capital = capitalFor(profile);
    const [cx, cz] = latLonToWorld(capital.lat, capital.lon);
    assert.equal(stateAt(cx,cz), "NG-" + code, capital.name);
    assert.equal(stateAt(xMin + x * cell, zMin + y * cell), "NG-" + code, slug);
    assert.ok(inside(paths[slug], x, y), slug);
    assert.ok(inside(paths[slug], (cx-xMin)/cell, (cz-zMin)/cell), capital.name);
  }
  assert.equal(regions.find(r => r.slug === "abuja").code, "FC");
  assert.equal(capitalFor(NIGERIA_STATES.find(s => s.slug === "lagos")).name, "Ikeja");
});

test("campuses and landmarks are in their listed state or on a boundary cell", () => {
  function check(slug, place) {
    const [x,z] = latLonToWorld(place.lat,place.lon);
    const id = "NG-" + regions.find(r => r.slug === slug).code;
    if (stateAt(x,z) === id) return;
    // Keep the real pin where GRID3 rounds the Niger/FCT boundary.
    assert.equal(place.id, "lm-zuma-rock");
    assert.ok([stateAt(x-cell,z),stateAt(x+cell,z),stateAt(x,z-cell),stateAt(x,z+cell)].includes(id));
  }
  for (const state of NIGERIA_STATES) for (const pin of state.landmarks) check(state.slug, pin);
  for (const place of NIGERIA_PLACES) check(place.stateSlug, place);
});

test("every state cell fits its region, including coastal and island cells", () => {
  for (let i=0; i<flags.length; i++) {
    const index = flags[i] & 63;
    if (!index) continue;
    const box = regions[index - 1];
    const x = xMin + i % width * cell;
    const z = zMin + Math.floor(i / width) * cell;
    assert.ok(x >= box.west && x+cell <= box.east && z >= box.north && z+cell <= box.south);
  }
});

test("38 overview cameras keep all corners in frame at seven screen sizes", () => {
  for (const [w,h] of [[320,568],[390,844],[430,932],[667,375],[844,390],[768,1024],[1440,900]]) {
    const inset = mapInsets(w,h);
    for (const box of [...regions, countryBounds(regions)]) {
      const pose = frameRegion(box, w, h, inset);
      const tilt = pose.tilt * Math.PI / 180;
      const focal = h / (2 * Math.tan(FOV * Math.PI / 360));
      for (const x of [box.west,box.east]) for (const z of [box.north,box.south]) {
        const scale = focal / (pose.dist - (z - pose.z) * Math.sin(tilt));
        const sx = w * (.5 + pose.shiftX) + scale * (x-pose.x);
        const sy = h * (.5 + pose.shiftY) + scale * (z-pose.z) * Math.cos(tilt);
        assert.ok(sx >= inset.left && sx <= w-inset.right && sy >= inset.top && sy <= h-inset.bottom,
          [box.slug,w,h,sx,sy].join(" "));
      }
    }
  }
});
