const assert = require("node:assert/strict");
const vm = require("node:vm");
const fs = require("node:fs");
const state = {
  window: {},
  nativePad: null,
  document: { hidden: false },
  sleeping: false,
  waitForRelease: false,
  ac: null,
  narrator: { wake() {}, sleep() {} },
  old: [],
  pad: null,
  lastPad: false,
  mode: "play",
  invalidations: 0,
  invalidateStillScenes() { state.invalidations++; },
  retries: 0,
  retryPendingSave() { state.retries++; },
  pauses: 0,
  pause() {
    state.pauses++;
  },
  gamepad() {
    state.pad = vm.runInContext("nativePad", state);
    state.lastPad = true;
  },
};
vm.createContext(state);
vm.runInContext(fs.readFileSync(__dirname + "/bridge.js", "utf8"), state);
const { berteKey: key, berteAxes: axes, berteReset: reset } = state.window;
const pressed = (i) => state.pad.buttons[i].pressed;
const neutral = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
for (const [button, axis, value] of [
  [6, 6, 1],
  [7, 7, 1],
  [6, 9, 1],
  [7, 8, 1],
  [12, 5, -1],
  [13, 5, 1],
  [14, 4, -1],
  [15, 4, 1],
]) {
  const motion = [...neutral];
  motion[axis] = value;
  key(button, true, 3);
  axes([0.8, ...neutral.slice(1)], 3);
  assert.equal(
    pressed(button),
    true,
    "stick must not release button " + button,
  );
  axes(motion, 3);
  key(button, false, 3);
  assert.equal(pressed(button), true, "analog input still held");
  axes(neutral, 3);
  assert.equal(pressed(button), false);
}
for (const axis of [6, 7, 8, 9]) {
  const button = axis === 6 || axis === 9 ? 6 : 7;
  for (const [level, expected] of [
    [0.32, false],
    [0.36, true],
    [0.34, true],
    [0.25, true],
    [0.18, false],
    [0.28, false],
  ]) {
    const motion = [...neutral];
    motion[axis] = level;
    axes(motion, 3);
    assert.equal(pressed(button), expected, "trigger " + axis + " at " + level);
  }
}
// Une seconde manette au repos ne doit pas interrompre la première.
key(7, true, 3);
key(7, false, 8);
axes([0.13, -0.12, 0, 0.07, 0, 0, 0.1, 0, 0, 0], 8);
assert.equal(state.pad.id, 3);
assert.equal(pressed(7), true);
axes([0, 0, 0, 0, 0, 0, 0, 0.6, 0, 0], 8);
assert.equal(state.pad.id, 8);
assert.equal(pressed(7), true);
key(7, false, 3);
axes(neutral, 3);
assert.equal(state.pad.id, 8);
axes(neutral, 8);
assert.equal(pressed(7), false);
for (const [pressure, expected] of [
  [0.51, true],
  [0.46, true],
  [0.36, true],
  [0.29, false],
  [0.48, false],
  [-0.6, false],
]) {
  axes([0, 0, 0, 0, pressure, 0, 0, 0, 0, 0], 3);
  assert.equal(pressed(15), expected);
}
assert.equal(pressed(14), true);
axes(neutral, 3);
for (const [i, y, x] of [
  [18, 12, 14],
  [19, 13, 14],
  [20, 12, 15],
  [21, 13, 15],
]) {
  key(i, true, 3);
  assert.deepEqual([12, 13, 14, 15].filter(pressed), [y, x]);
  axes(neutral, 3);
  key(x, true, 3);
  key(i, false, 3);
  assert.deepEqual([12, 13, 14, 15].filter(pressed), [x]);
  key(x, false, 3);
}
key(18, true, 3);
key(20, true, 3);
key(18, false, 3);
assert.deepEqual([12, 13, 14, 15].filter(pressed), [12, 15]);
key(20, false, 3);
key(7, true, 3);
state.waitForRelease = true;
reset(7);
assert.equal(state.waitForRelease, true);
assert.equal(pressed(7), true);
assert.equal(state.pauses, 0);
reset(3);
assert.equal(state.waitForRelease, true);
assert.equal(state.pad, null);
assert.equal(state.pauses, 1);
assert.equal(state.lastPad, false);
key(0, true, 5);
assert.equal(state.waitForRelease, false);
assert.equal(pressed(0), true);
assert.equal(pressed(7), false);
state.mode = "menu";
reset(5);
assert.equal(state.pauses, 1);
state.mode = "play";
state.window.berteSleep();
state.window.berteSleep();
assert.equal(state.pauses, 2);
for (const hidden of [false, true]) {
  if (hidden) {
    state.document.hidden = true;
    state.window.berteWake();
  }
  key(0, true, 5);
  axes([1, ...neutral.slice(1)], 5);
  assert.equal(state.pad, null);
  assert.equal(state.window.berteBack(), true);
  assert.equal(state.pauses, 2);
}
state.document.hidden = false;
key(3, true, 5);
assert.equal(pressed(3), true);
assert.equal(pressed(0), false);
assert.equal(state.pad.axes[0], 0);
const audioEvents = [];
state.ac = {
  suspend() {
    audioEvents.push("pause");
    return Promise.resolve();
  },
  resume() {
    audioEvents.push("reprise");
    return Promise.resolve();
  },
};
state.mode = "menu";
state.window.berteSleep();
state.window.berteSleep();
state.window.berteWake();
state.window.berteWake();
assert.deepEqual(audioEvents, ["pause", "reprise"]);
assert.equal(state.pauses, 2);
assert.equal(state.retries, 2);
state.mode = "talk";
state.window.berteSleep();
state.window.berteSleep();
state.window.berteWake();
assert.equal(state.retries, 4);
assert.equal(state.invalidations, 3);
assert.equal(state.pauses, 2);

// Le réveil ne doit pas transformer une gâchette maintenue en nouvelle
// attaque, ni déplacer la sélection avec le stick de la marche précédente.
const heldAxes = [.81,0,0,0,0,1,0,.77,0,0];
axes(heldAxes, 5);
state.window.berteSleep();
state.window.berteWake();
axes(heldAxes, 5);
assert.equal(state.pad.axes[0], 0);
assert.equal(pressed(13), false);
assert.equal(pressed(7), false);
axes([0,.7,.8,0,0,.4,1,0,.6,0], 5);
assert.equal(state.pad.axes[1], 0);
assert.equal(state.pad.axes[2], .8);
assert.equal(pressed(6), true);
assert.equal(pressed(7), false);
axes(neutral, 5);
axes(heldAxes, 5);
assert.equal(state.pad.axes[0], .81);
assert.equal(pressed(13), true);
assert.equal(pressed(7), true);
state.window.berteSleep();
state.window.berteWake();
axes(heldAxes, 8);
assert.equal(state.pad.axes[0], .81);
assert.equal(pressed(7), true);
// Une ancienne manette encore inclinée ne doit pas reprendre la main.
axes(heldAxes, 5);
assert.equal(state.pad.id, 8);
reset(5);
axes(heldAxes, 5);
assert.equal(state.pad.id, 5);
assert.equal(state.pad.axes[0], .81);

// Deux mises en veille successives avec des manettes différentes.
// La première reste inclinée pendant que la seconde reprend la partie.
state.window.berteSleep();
state.window.berteWake();
axes(heldAxes, 8);
state.window.berteSleep();
state.window.berteWake();
axes(neutral, 8);
axes(heldAxes, 8);
axes(heldAxes, 5);
assert.equal(state.pad.id, 8, "La manette 5 n’a pas encore été recentrée");
axes(neutral, 5);
axes(heldAxes, 5);
assert.equal(state.pad.id, 5);


// Changer de manette en pleine course ne doit pas faire alterner les deux
// appareils à chaque échantillon. Les groupes non engagés restent libres.
for (const [i, strength] of [[0,.79],[1,-.84],[2,.53],[3,-.91],[4,-1],[5,1],[6,.79],[7,.8],[8,.87],[9,.75]]) {
  reset(34);
  reset(35);
  const first = [...neutral];
  first[i] = strength;
  axes(first,34);
  key(0,true,35);
  axes(first,34);
  assert.equal(state.pad.id,35,"Commande maintenue sur l’axe " + i);
  assert.equal(pressed(0),true);
  const fresh = [...first];
  const other = i < 2 ? 2 : 0;
  fresh[other] = .91;
  axes(fresh,34);
  assert.equal(state.pad.id,34);
  assert.equal(state.pad.axes[other],.91);
  if(i<4)assert.equal(state.pad.axes[i],0);
  else assert.ok(![6,7,12,13,14,15].some(pressed));
  axes(neutral,34);
  key(0,true,35);
  axes(first,34);
  assert.equal(state.pad.id,34,"Groupe recentré sur l’axe " + i);
}
console.log("Commandes simultanées, relais entre manettes, déconnexion et recentrage validés");

reset();
axes(neutral,88);
const buffer = state.pad.axes;
for (let i=0; i<512; i++) {
  const x=i%2 ? 1 : -1, y=i%4 < 2 ? 1 : -1;
  const sample=Object.freeze([x,y,-y,-x,x,y,0,0,+!!(i&4),+!!(i&8)]);
  axes(sample,88);
  assert.equal(state.pad.axes,buffer);
  assert.deepEqual(Array.from(buffer),sample.slice(0,4));
  assert.deepEqual([12,13,14,15,6,7].map(pressed),[y<0,y>0,x<0,x>0,!!(i&8),!!(i&4)]);
}
console.log("512 changements sans remplacement du tableau des sticks");

// Une ancienne position neutre ne doit libérer que le stick concerné
// sur la bonne manette, et seulement quand la page est visible.
state.mode="play";
axes([.8,0,.9,0,0,0,0,.8,0,0],88);
state.window.berteSleep();
state.window.berteMenuAxes(neutral,88);
state.window.berteWake();
state.document.hidden=true;
state.window.berteMenuAxes(neutral,88);
state.document.hidden=false;
state.window.berteMenuAxes(neutral,89);
const held=Object.freeze([.8,0,.9,0,0,0,0,.8,0,0]);
axes(held,88);
assert.deepEqual(Array.from(state.pad.axes),[0,0,0,0]);
state.window.berteMenuAxes([.2,0,0,-.21,0,0,0,0,0,0],88);
axes(held,88);
assert.deepEqual(Array.from(state.pad.axes),[.8,0,0,0]);
assert.equal(pressed(7),false);
console.log("Veille, page masquée, autre appareil et gâchette isolés");
