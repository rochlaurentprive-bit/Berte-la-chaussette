import assert from "node:assert/strict";
import { mobileResolution } from "./resolution.mjs";
const scale = mobileResolution();
function drive(fps, seconds) {
  let changes = 0;
  for (let i = 0; i < fps * seconds; i++)
    changes += Number(scale.sample(1 / fps));
  return changes;
}
assert.equal(scale.ratio(3), 1.15);
assert.equal(drive(30, 12), 0);
assert.equal(drive(20, 1), 0);
scale.sample(2);
assert.equal(drive(20, 1), 0);
assert.equal(drive(20, 6), 2);
assert.equal(scale.ratio(1), 0.76);
scale.reset();
assert.equal(drive(60, 5), 0);
assert.equal(drive(60, 2), 1);
assert.equal(scale.ratio(1), 0.88);
assert.equal(drive(35, 12), 0);
assert.equal(drive(60, 7), 1);
assert.equal(scale.ratio(1), 1);
assert.equal(drive(120, 16), 0);
