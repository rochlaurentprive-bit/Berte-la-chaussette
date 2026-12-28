import assert from "node:assert/strict";
import { loadGame, storeGame, readOptions, assignable } from "./storage.mjs";
const entries = new Map();
const blocked = new Set();
const storage = {
  getItem: (key) => entries.get(key) ?? null,
  setItem(key, value) {
    if (blocked.has(key)) throw new Error("Quota");
    entries.set(key, value);
  },
};
const cfg = readOptions(null);
assert.equal(loadGame(null).step, 0);
assert.deepEqual(storeGame(null, { step: 1 }, cfg), {
  progress: false,
  settings: false,
});
entries.set(
  "berteOptions",
  JSON.stringify({
    theme: 300,
    voice: -5,
    speed: "non",
    ambient: null,
    keys: null,
  }),
);
assert.deepEqual(readOptions(storage), { ...cfg, theme: 100 });
entries.set(
  "berteOptions",
  JSON.stringify({
    keys: { jump: "KeyE", use: "Space", dash: "ArrowDown", book: "<b>" },
  }),
);
assert.deepEqual(readOptions(storage).keys, { jump: "KeyE", use: "Space" });
entries.set("berteOptions", JSON.stringify({ keys: { jump: "KeyE" } }));
assert.deepEqual(readOptions(storage).keys, {});
entries.set(
  "berteOptions",
  JSON.stringify({ keys: { jump: "KeyC", use: "Space" } }),
);
assert.deepEqual(readOptions(storage).keys, {
  jump: "KeyC",
  use: "Space",
  center: "KeyE",
});
assert.equal(assignable("Escape"), false);
assert.equal(assignable("Numpad1"), true);
entries.set("berteSave", "{");
entries.set("berteBackup", '{"step":8}');
assert.equal(loadGame(storage).step, 8);
const island = { step: 10, gift: "lunettes" };
assert.deepEqual(storeGame(storage, island, cfg), {
  progress: true,
  settings: true,
});
assert.equal(loadGame(storage).gift, "lunettes");
assert.equal(JSON.parse(entries.get("berteBackup")).step, 8);
blocked.add("berteSave");
assert.deepEqual(storeGame(storage, { step: 11 }, cfg), {
  progress: false,
  settings: true,
});
assert.equal(loadGame(storage).step, 10);
blocked.clear();
blocked.add("berteBackup");
blocked.add("berteOptions");
assert.deepEqual(storeGame(storage, { step: 11 }, { ...cfg, theme: 32 }), {
  progress: true,
  settings: false,
});
assert.equal(loadGame(storage).step, 11);
blocked.clear();
storeGame(storage, { step: 12 }, cfg);
storeGame(storage, { step: 12 }, cfg);
assert.equal(JSON.parse(entries.get("berteBackup")).step, 11);
entries.set("berteSave", "corrompue");
assert.equal(loadGame(storage).step, 11);

import { storeOptions } from "./storage.mjs";
const report = {};
entries.clear();
loadGame(storage, report);
assert.equal(report.source, "empty");
storeOptions(storage, cfg);
assert.equal(entries.has("berteSave"), false);
storeGame(storage, { step: 6 }, cfg);
assert.equal(entries.get("berteBackup"), entries.get("berteSave"));
assert.equal(storeGame(storage, { step: 55 }, cfg).progress, false);
assert.equal(loadGame(storage, report).step, 6);
assert.equal(report.source, "primary");
entries.set("berteSave", "?");
assert.equal(loadGame(storage, report).step, 6);
assert.equal(report.source, "backup");
storeOptions(storage, { ...cfg, fx: 4 });
assert.equal(entries.get("berteSave"), "?");
entries.set("berteBackup", "?");
loadGame(storage, report);
assert.equal(report.source, "unreadable");
