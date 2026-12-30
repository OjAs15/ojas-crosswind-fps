import fs from "node:fs";
import { region } from "./terrain.js";
import * as T from "three";
const { bvh } = region(fs.readFileSync("public/village.bin").buffer);
const ray = new T.Ray(new T.Vector3(), new T.Vector3(0, -1, 0)),
  grid = new Float32Array(301 * 301).fill(-99);
for (let i = 0; i < grid.length; i++) {
  let x = ((i % 301) - 150) * 0.2,
    z = (Math.floor(i / 301) - 150) * 0.2;
  ray.origin.set(x, 15, z);
  const hits = bvh
    .raycast(ray, T.DoubleSide)
    .sort((a, b) => a.distance - b.distance);
  if (!process.argv.includes("--upper")) hits.reverse();
  for (let hit of hits) {
    let y = hit.point.y;
    if (
      y > 3.39 ||
      y < -0.44 ||
      Math.abs(hit.face.normal.y) < 0.65 ||
      hits.some((h) => h.point.y > y + 0.16 && h.point.y < y + 1.83)
    )
      continue;
    grid[i] = y;
    break;
  }
}
fs.writeFileSync("/tmp/grid", new Uint8Array(grid.buffer));
let clean = grid.slice();
const sphere = new T.Sphere(new T.Vector3(), 0.32);
for (let i = 0; i < grid.length; i++) {
  const y = grid[i],
    x = ((i % 301) - 150) * 0.2,
    z = (Math.floor(i / 301) - 150) * 0.2;
  if (y < -5 || Math.abs(x) > 23 || Math.abs(z) > 26) {
    clean[i] = -99;
    continue;
  }
  for (let h of [0.66, 1.04, 1.48]) {
    sphere.center.set(x, y + h, z);
    if (bvh.intersectsSphere(sphere)) {
      clean[i] = -99;
      break;
    }
  }
}
fs.writeFileSync(
  process.argv.includes("--upper") ? "public/upper.bin" : "public/nav.bin",
  new Uint8Array(clean.buffer),
);
