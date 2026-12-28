import assert from "node:assert/strict";
import { inside, planRoute } from "./route.mjs";
const obstacles = [
  { left: -4, right: 4, top: -3, bottom: 3 },
  { left: 4, right: 8, top: -6, bottom: 1 },
  { left: -6, right: -2, top: 2, bottom: 6 },
];
for (let i = 0; i < 36; i++) {
  const a = (i * Math.PI) / 18;
  const start = { x: Math.cos(a) * 11, z: Math.sin(a) * 11 },
    end = { x: -start.x, z: -start.z };
  const path = planRoute(start, end, obstacles, 12);
  assert.equal(path.at(-1), end);
  let p = start;
  for (const target of path) {
    for (let n = 0; n <= 100; n++) {
      const point = {
        x: p.x + ((target.x - p.x) * n) / 100,
        z: p.z + ((target.z - p.z) * n) / 100,
      };
      assert.ok(!obstacles.some((box) => inside(point, box)));
    }
    p = target;
  }
}
assert.deepEqual(planRoute({ x: 0, z: 0 }, { x: 0, z: -8 }, obstacles, 12), [
  { x: 0, z: -8 },
]);
