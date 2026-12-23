// Run with Node 22.18+ using node --test scripts/test-city.mjs
// The deploy workflow runs this entry point for all map regressions.
import "./test-states.mjs";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { test } from "node:test";
import { buildChunkGeometry, buildPaletteRgb, CHUNK_CELLS, parseLagosBinary } from "../src/lib/lagos-voxel-mesher.ts";

test("merged ground covers every Lagos land cell exactly once", () => {
  const meta = JSON.parse(readFileSync(new URL("../public/data/lagos-meta.json", import.meta.url), "utf8"));
  const bytes = gunzipSync(readFileSync(new URL("../public/data/lagos-world.bin", import.meta.url)));
  const grid = parseLagosBinary(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), meta);
  const { gridW, gridH, cellM, halfWM, halfHM, surface } = grid;
  const seen = new Uint8Array(surface.length);
  const palette = buildPaletteRgb(meta.palette);
  let faces = 0;
  for (let z = 0; z < gridH; z += CHUNK_CELLS) {
    for (let x = 0; x < gridW; x += CHUNK_CELLS) {
      const mesh = buildChunkGeometry(grid, x / CHUNK_CELLS, z / CHUNK_CELLS, palette);
      if (!mesh) continue;
      const { position: p, normal } = mesh.attributes;
      for (let i = 0; i < p.count; i += 4) {
        if (normal.getY(i) !== 1 || Math.abs(p.getY(i) - 1.6) > .001) continue;
        const x0 = (p.getX(i) + halfWM) / cellM;
        const x1 = (p.getX(i+1) + halfWM) / cellM;
        const z0 = (p.getZ(i+2) + halfHM) / cellM;
        const z1 = (p.getZ(i) + halfHM) / cellM;
        const kind = surface[z0 * gridW + x0];
        assert.ok(kind && x0 >= x && x1 <= x + CHUNK_CELLS && z0 >= z && z1 <= z + CHUNK_CELLS);
        if (kind === 4) assert.equal((x1-x0)*(z1-z0), 1, "lamp cells stay separate");
        for (let row = z0; row < z1; row++) for (let col = x0; col < x1; col++) {
          const index = row * gridW + col;
          assert.equal(surface[index], kind, "rectangle crossed a surface boundary");
          assert.equal(seen[index]++, 0, "overlapping ground faces");
        }
        faces++;
      }
      mesh.dispose();
    }
  }
  let land = 0;
  for (let i = 0; i < surface.length; i++) {
    if (!surface[i]) continue;
    assert.equal(seen[i], 1, "missing ground cell " + i);
    land++;
  }
  assert.ok(faces < land / 2, "expected fewer than half as many ground quads as cells");
});
