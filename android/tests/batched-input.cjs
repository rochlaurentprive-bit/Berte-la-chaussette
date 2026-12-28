// Rejouer le JavaScript effectivement émis par l’adaptateur Android.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const changes = [];
const context = vm.createContext({
  window: {},
  sleeping: false,
  document: { hidden: false },
  gamepad() {
    const pad = vm.runInContext("nativePad", context);
    assert.equal(pad.id, 7);
    changes.push(Array.from(pad.buttons, (b, i) => b.pressed ? i : -1).filter(i => i >= 0));
  },
});
vm.runInContext(fs.readFileSync(__dirname + "/../bridge.js", "utf8"), context);
vm.runInContext(fs.readFileSync(0, "utf8"), context);
assert.deepEqual(changes, [[13, 14], [7], [7], [], [7], []]);
console.log("Diagonale et deux pressions de gâchette conservées dans un seul événement");
