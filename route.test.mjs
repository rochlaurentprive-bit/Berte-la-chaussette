import assert from "node:assert/strict";
import { inside, planRoute, crosses } from "./route.mjs";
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

// Une tangente ne doit pas imposer de détour au fil ou à Berte.
for (const [x, z, u, v, hit] of [
  [-4, -6, -4, 6, false],
  [4, 6, 4, -6, false],
  [-6, -3, 6, -3, false],
  [6, 3, -6, 3, false],
  [-6, 1, -2, 5, false],
  [-6, 1, -2, 4.99, true],
  [0, 0, 0, 0, true],
  [7, 0, 7, 0, false],
  [-4, 0, 0, 0, true],
  [-5, 0, 5, 0, true],
  [0, 4, 0, -4, true],
  [-6, -5, 6, 5, true],
]) {
  const a = { x, z },
    b = { x: u, z: v };
  assert.equal(crosses(a, b, obstacles[0]), hit);
  assert.equal(crosses(b, a, obstacles[0]), hit);
}

// Au contact d'un meuble, la marge de confort ne doit pas le rendre traversable.
const core = {left:-2,right:2,top:-1,bottom:1};
const padded = {left:-2.12,right:2.12,top:-1.12,bottom:1.12,core};
for (const offset of [0,.025,.06,.119]) {
  for (const [a,b] of [
    [{x:-2-offset,z:0},{x:2+offset,z:0}],
    [{x:0,z:-1-offset},{x:0,z:3}],
    [{x:-3,z:0},{x:2+offset,z:0}],
  ]) {
    let previous = a;
    const path = planRoute(a,b,[padded],5);
    assert.equal(path.at(-1),b);
    for (const point of path) {
      assert.ok(!crosses(previous,point,core),"Passage au travers du meuble");
      previous = point;
    }
  }
}
const top = {x:0,z:0};
assert.deepEqual(planRoute({x:0,z:-3},top,[padded],5),[top]);
