// Rejouer le JavaScript effectivement émis par l’adaptateur Android.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const changes = [], tilts = [], directions = [];
let previous = null;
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
    const next = context.stickDirection(...pad.axes);
    if (next != null && next !== previous) directions.push(next);
    previous = context.menuDirection = next;
    changes.push(Array.from(pad.buttons, (b, i) => b.pressed ? i : -1).filter(i => i >= 0));
  },
});
vm.runInContext(fs.readFileSync(__dirname + "/../bridge.js", "utf8"), context);
const game=fs.readFileSync(__dirname + "/../../game.js","utf8");
context.menuDirection=null;
vm.runInContext(game.slice(game.indexOf("function stickDirection("),game.indexOf("let waitForRelease")),context);
const [script,restart]=fs.readFileSync(0, "utf8").trim().split("\n");
vm.runInContext(script, context);
assert.deepEqual(changes, [[13, 14], [7], [7], [], [7], [], [], []]);
assert.ok(tilts.every(x=>x===0));
for(const mode of ["home","menu","talk"]){
  context.mode=mode;
  directions.length=0;
  tilts.length=0;
  vm.runInContext(script,context);
  assert.deepEqual(tilts.slice(6,12),[0,.8,.45,0,-.9,0]);
  assert.deepEqual(directions,[13,12,15,13]);
}
console.log("Impulsions et virage du stick en menu, aucune marche parasite");
console.log("Diagonale et deux pressions de gâchette conservées dans un seul événement");

context.mode="play";
for (const mode of ["play","menu"]) {
  context.mode=mode;
  vm.runInContext("suspendedAxes.set(7,[true,true,false,false,false])",context);
  const before=changes.length;
  vm.runInContext(restart,context);
  assert.deepEqual(Array.from(context.nativePad.axes),[.29,0,-.72,0]);
  if(mode==="play")assert.equal(changes.length-before,1);
}
console.log("Recentrages décalés des deux sticks dans un seul MOVE");
