// Rejouer le JavaScript effectivement émis par l’adaptateur Android.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const changes = [], tilts = [];
const context = vm.createContext({
  window: {},
  nativePad: null,
  sleeping: false,
  mode: "play",
  document: { hidden: false },
  gamepad() {
    const pad = vm.runInContext("nativePad", context);
    assert.equal(pad.id, 7);
    tilts.push(pad.axes[1]);
    changes.push(Array.from(pad.buttons, (b, i) => b.pressed ? i : -1).filter(i => i >= 0));
  },
});
vm.runInContext(fs.readFileSync(__dirname + "/../bridge.js", "utf8"), context);
const script=fs.readFileSync(0, "utf8");
vm.runInContext(script, context);
assert.deepEqual(changes, [[13, 14], [7], [7], [], [7], [], []]);
assert.ok(tilts.every(x=>x===0));
for(const mode of ["home","menu","talk"]){
  context.mode=mode;
  tilts.length=0;
  vm.runInContext(script,context);
  assert.deepEqual(tilts.slice(6),[0,.8,.45,0,-.9,0]);
}
console.log("Deux impulsions du stick en menu, aucune marche parasite");
console.log("Diagonale et deux pressions de gâchette conservées dans un seul événement");
