const assert = require("node:assert/strict");
const vm = require("node:vm");
const fs = require("node:fs");
const state = {
  window: {},
  old: [],
  pad: null,
  lastPad: false,
  mode: "play",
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
key(7, true, 3);
reset(7);
assert.equal(pressed(7), true);
assert.equal(state.pauses, 0);
reset(3);
assert.equal(state.pad, null);
assert.equal(state.pauses, 1);
assert.equal(state.lastPad, false);
key(0, true, 5);
assert.equal(pressed(0), true);
assert.equal(pressed(7), false);
state.mode = "menu";
reset(5);
assert.equal(state.pauses, 1);
console.log("OK: simultaneous inputs, disconnect and reconnect");
