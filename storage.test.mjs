import { guardianSpots } from "./progress.mjs";
import assert from "node:assert/strict";
import { loadGame, storeGame, readOptions, assignable } from "./storage.mjs";
import { rails } from "./cables.mjs";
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

// Les deux copies illisibles sont remplacées après un nouveau départ accepté.
assert.equal(storeGame(storage, { step: 0 }, cfg, report).progress, true);
assert.equal(entries.get("berteBackup"), entries.get("berteSave"));
entries.delete("berteBackup");
blocked.add("berteBackup");
assert.equal(storeGame(storage, { step: 1 }, cfg, report).progress, true);
blocked.clear();
storeGame(storage, { step: 1 }, cfg, report);
assert.equal(JSON.parse(entries.get("berteBackup")).step, 1);

// Un ancien écran ne doit ni annuler un effacement ni écraser une autre fenêtre.
const second = {};
loadGame(storage, second);
storeGame(storage, { step: 2 }, cfg, report);
const snapshot = [...entries];
assert.equal(storeGame(storage, { step: 3 }, cfg, second).conflict, true);
assert.deepEqual([...entries], snapshot);
entries.clear();
assert.equal(storeGame(storage, { step: 4 }, cfg, report).conflict, true);
assert.equal(entries.size, 0);
entries.set("berteBackup", '{"step":7}');
loadGame(storage, second);
entries.set("berteBackup", '{"step":8}');
assert.equal(storeGame(storage, { step: 7 }, cfg, second).conflict, true);
assert.equal(loadGame(storage).step, 8);

// Ancienne copie encore lisible, mais trop ancienne après une panne temporaire.
entries.clear();
loadGame(storage, report);
for (const step of [7, 8]) storeGame(storage, { step }, cfg, report);
blocked.add("berteBackup");
const card = { step: 9, pendingGift: "chemise" };
assert.equal(storeGame(storage, card, cfg, report).progress, true);
assert.equal(JSON.parse(report.pendingBackup).step, 8);
assert.equal(JSON.parse(entries.get("berteBackup")).step, 7);
blocked.clear();
storeGame(storage, card, cfg, report);
assert.equal(report.pendingBackup, undefined);
assert.equal(JSON.parse(entries.get("berteBackup")).step, 8);
const silent = { getItem: storage.getItem, setItem() {} };
assert.equal(storeGame(silent, { step: 10 }, cfg, report).progress, false);
assert.equal(loadGame(storage).pendingGift, "chemise");
assert.equal(JSON.parse(entries.get("berteBackup")).step, 8);

// Une relecture indisponible ne doit pas être confondue avec une autre fenêtre.
let afterWrite = false;
const temporary = {
  getItem(key) {
    if (afterWrite && key === "berteSave") {
      afterWrite = false;
      throw Error("Lecture");
    }
    return storage.getItem(key);
  },
  setItem(key, value) {
    storage.setItem(key, value);
    if (key === "berteSave") afterWrite = true;
  },
};
assert.equal(storeGame(temporary, island, cfg, report).progress, false);
assert.equal(storeGame(storage, island, cfg, report).progress, true);
assert.equal(JSON.parse(entries.get("berteBackup")).pendingGift, "chemise");
assert.equal(storeGame(temporary, { step: 11 }, cfg, report).progress, false);
entries.set("berteSave", '{"step":12}');
assert.equal(storeGame(storage, island, cfg, report).conflict, true);

// Une suppression refusée ou ignorée conserve la dernière partie jouable.
import { eraseGame } from "./storage.mjs";
assert.equal(storeOptions(silent, { ...cfg, theme: 37 }), false);
for (const primary of ['{"step":8}', "!"]) {
  const valid = primary !== "!";
  const keep = valid ? "berteSave" : "berteBackup";
  for (const failure of ["ignore", "throw"]) {
    entries.set("berteSave", primary);
    entries.set("berteBackup", '{"step":7}');
    loadGame(storage, report);
    const flaky = {
      ...storage,
      removeItem(key) {
        if (key !== keep) entries.delete(key);
        else if (failure === "throw") throw Error("indisponible");
      },
    };
    assert.throws(() => eraseGame(flaky, report));
    assert.equal(loadGame(storage).step, valid ? 8 : 7);
    assert.equal(
      eraseGame({ ...storage, removeItem: (k) => entries.delete(k) }, report),
      true,
    );
    assert.equal(entries.has("berteSave") || entries.has("berteBackup"), false);
    assert.ok(entries.has("berteOptions"));
  }
}
loadGame(storage, report);
entries.set("berteSave", '{"step":11}');
assert.equal(
  eraseGame(
    {
      ...storage,
      removeItem() {
        assert.fail();
      },
    },
    report,
  ),
  false,
);

// Après une suppression effective, la lecture de confirmation peut échouer.
for (const primary of ['{"step":8}', "!"]) {
  for (const interrupted of ["berteSave", "berteBackup"]) {
    for (const replaced of [false, true]) {
      entries.set("berteSave", primary);
      entries.set("berteBackup", '{"step":7}');
      loadGame(storage, report);
      let failed = false;
      const store = {
        getItem(key) {
          if (!failed && key === interrupted && !entries.has(key)) {
            failed = true;
            throw Error("Lecture interrompue");
          }
          return storage.getItem(key);
        },
        removeItem(key) {
          entries.delete(key);
        },
      };
      assert.throws(() => eraseGame(store, report), /Lecture interrompue/);
      if (replaced) entries.set(interrupted, '{"step":12}');
      assert.equal(eraseGame(store, report), !replaced);
      if (replaced) assert.equal(entries.get(interrupted), '{"step":12}');
      else assert.equal(loadGame(storage).step, 0);
    }
  }
}

// Si la lecture de la copie échoue avant même de renvoyer son texte,
// sa réapparition doit bloquer toute écriture depuis une partie vide.
for (const primary of [null, "!"]) {
  entries.clear();
  if (primary) entries.set("berteSave", primary);
  entries.set("berteBackup", JSON.stringify({ step: 12, gift: "chemise" }));
  const original = [...entries];
  const interrupted = {
    getItem(key) {
      if (key === "berteBackup") throw Error("Lecture interrompue");
      return storage.getItem(key);
    },
  };
  const blank = loadGame(interrupted, report);
  assert.equal(report.source, "unreadable");
  assert.equal(storeGame(storage, blank, cfg, report).conflict, true);
  assert.equal(eraseGame(storage, report), false);
  assert.deepEqual([...entries], original);
  assert.equal(loadGame(storage, report).gift, "chemise");
  assert.equal(report.conflict, false);
}

// Une restauration depuis la copie de secours doit conserver les nouvelles
// étapes fines, même si la réparation de la partie principale échoue une fois.
for (const state of [
  { step: 0, intro: "timi" },
  { step: 0, intro: "portrait" },
  { step: 0, intro: "fly" },
  { step: 0, intro: "kitten" },
  { step: 3, stitches: 1, stitchDraft: "BRBR" },
  { step: 9, stitches: 3, bowThread: "Lagon" },
  {
    step: 4,
    pos: [-18, 0.05, 19],
    fight: { id: 0, hp: 3, hearts: 4, foam: true, dash: 0.73, inv: 0.15 },
  },
  {
    step: 5,
    spin: {
      passed: 1, miss: 0, x: 1.2,
      motion: { t: 1.7, x: 1.2, y: 1.1, vy: 5, jumps: 1, target: 1 },
    },
  },
  { step: 8, pos: [18, 0.05, 19.6], call: "albert" },
  {
    step: 4,
    pos: [18, 0.05, 4],
    fight: { id: 1, hp: 4, hearts: 3, jammed: 2.62 },
  },
]) {
  entries.clear();
  loadGame(storage, report);
  storeGame(storage, state, undefined, report);
  const expected = loadGame(storage);
  const field = ["intro", "fight", "spin", "call", "stitchDraft", "bowThread"]
    .find(name => Object.hasOwn(state, name));
  assert.ok(field);
  assert.deepEqual(expected[field], state[field]);
  storeGame(storage, { step: state.step + 1 }, undefined, report);
  entries.set("berteSave", "{");
  const recovered = loadGame(storage, report);
  assert.equal(report.source, "backup");
  assert.deepEqual(recovered, expected);
  blocked.add("berteSave");
  assert.equal(storeGame(storage, recovered, undefined, report).progress, false);
  assert.deepEqual(loadGame(storage), expected);
  blocked.clear();
  assert.equal(storeGame(storage, recovered, undefined, report).progress, true);
  assert.deepEqual(loadGame(storage, report), expected);
  assert.equal(report.source, "primary");
}

// Entre la confirmation de la carte de Tahiti et une nouvelle tentative,
// une autre fenêtre peut avoir avancé ou effacé l’enquête.
for (const change of ["primary", "backup", "erase"]) {
  entries.clear();
  const pending = { step: 9, pendingGift: "lunettes", pos: [-3, 1.59, -12] };
  entries.set("berteSave", "{");
  entries.set("berteBackup", JSON.stringify(pending));
  const resumed = loadGame(storage, report);
  assert.equal(report.source, "backup");
  blocked.add("berteSave");
  assert.equal(storeGame(storage, resumed, undefined, report).progress, false);
  blocked.clear();
  if (change === "erase") entries.clear();
  else entries.set(
    change === "primary" ? "berteSave" : "berteBackup",
    JSON.stringify({ step: 10, gift: "chemise" }),
  );
  const external = new Map(entries);
  const retry = storeGame(storage, resumed, undefined, report);
  assert.equal(retry.conflict, true);
  assert.equal(retry.progress, false);
  assert.deepEqual(entries, external);
}

// Une seconde fenêtre peut intervenir entre la vérification de la partie
// principale et la rotation. Ne pas recréer une copie après un effacement.
// Tester aussi une copie identique et une pause sans nouvelle progression.
for (const [previous, step] of [[5, 7], [6, 7], [5, 6], [6, 6]]) {
  for (const change of ["erase", "advance"]) {
    entries.clear();
    entries.set("berteSave", JSON.stringify({ step: 6 }));
    entries.set("berteBackup", JSON.stringify({ step: previous }));
    loadGame(storage, report);
    const other = new Map();
    if (change === "advance") {
      other.set("berteSave", JSON.stringify({ step: 8 }));
      other.set("berteBackup", JSON.stringify({ step: 7 }));
    }
    const race = {
      ...storage,
      getItem(key) {
        const value = storage.getItem(key);
        if (key === "berteBackup") {
          entries.clear();
          for (const pair of other) entries.set(...pair);
        }
        return value;
      },
    };
    const result = storeGame(race, { step }, cfg, report);
    assert.equal(result.conflict, true, change);
    assert.equal(result.progress, false);
    assert.equal(report.conflict, true);
    assert.equal(report.pendingBackup, undefined);
    assert.deepEqual(entries, other);
  }
}

// Si la dernière vérification tombe en panne, la principale déjà relue
// reste valide et la copie attend une nouvelle tentative, sans faux conflit.
entries.clear();
entries.set("berteSave", JSON.stringify({ step: 0, intro: "evening" }));
entries.set("berteBackup", JSON.stringify({ step: 0 }));
loadGame(storage, report);
let checking = false;
const flaky = {
  ...storage,
  getItem(key) {
    if (key === "berteBackup") checking = true;
    else if (checking && key === "berteSave") throw Error("Stockage indisponible");
    return storage.getItem(key);
  },
};
const afterReply = { step: 0, intro: "reply" };
const interrupted = storeGame(flaky, afterReply, undefined, report);
assert.equal(interrupted.progress, true);
assert.equal(report.conflict, false);
assert.equal(JSON.parse(report.pendingBackup).intro, "evening");
assert.equal(loadGame(storage).intro, "reply");
assert.equal(storeGame(storage, afterReply, undefined, report).progress, true);
assert.equal(report.pendingBackup, undefined);
assert.equal(JSON.parse(entries.get("berteBackup")).intro, "evening");

// Si la fin est interrompue, la copie doit restituer la dernière réplique
// et le bon souvenir. Une nouvelle validation doit pouvoir conclure la partie.
for (const gift of ["chemise", "lunettes"]) {
  entries.clear();
  const scene = { step: 11, pos: [0, 0.05, 15], gift, coins: [2, 9], won: [0, 4] };
  loadGame(storage, report);
  for (const reunion of ["micheline", "berte"])
    assert.ok(storeGame(storage, { ...scene, reunion }, undefined, report).progress);
  const end = { ...scene, step: 12 };
  assert.ok(storeGame(storage, end, undefined, report).progress);
  entries.set("berteSave", entries.get("berteSave").slice(0, -1));
  const rescued = loadGame(storage, report);
  assert.equal(report.source, "backup");
  assert.equal(rescued.reunion, "berte");
  assert.equal(rescued.gift, gift);
  assert.deepEqual(rescued.coins, scene.coins);
  assert.deepEqual(rescued.won, scene.won);
  assert.ok(storeGame(storage, end, undefined, report).progress);
  const restored = loadGame(storage, report);
  assert.equal(report.source, "primary");
  assert.equal(restored.step, 12);
  assert.equal(restored.gift, gift);
  assert.equal(restored.reunion, undefined);
}

// Une panne au changement de chapitre ne doit pas faire sauter le dernier
// indice, ni faire oublier le cadeau après le vol de retour.
for (const checkpoint of [
  { step:7, pos:[18,.05,-15], tag:"drawing" },
  { step:10, pos:[0,.05,13.55], gift:"lunettes", boarding:true },
  { step:10, pos:[0,.05,13.55], gift:"chemise", boarding:true },
]) {
  entries.clear();
  const progress = { coins:[2,9,14], won:[0], timi:true };
  const start = { ...progress, ...checkpoint };
  const next = { ...progress, step:start.step+1, pos:[0,.05,20] };
  if (start.gift) next.gift = start.gift;
  loadGame(storage,report);
  assert.ok(storeGame(storage,start,undefined,report).progress);
  blocked.add("berteSave");
  assert.equal(storeGame(storage,next,undefined,report).progress,false);
  blocked.clear();
  assert.equal(loadGame(storage).step,start.step);
  assert.ok(storeGame(storage,next,undefined,report).progress);
  entries.set("berteSave","{");
  const recovered = loadGame(storage,report);
  assert.equal(report.source,"backup");
  for (const [key,value] of Object.entries(start))
    assert.deepEqual(recovered[key],value,key);
  assert.ok(storeGame(storage,next,undefined,report).progress);
  const final = loadGame(storage,report);
  assert.equal(final.tag,undefined);
  assert.equal(final.boarding,undefined);
  assert.equal(final.gift,start.gift);
  assert.equal(final.step,next.step);
}

// Le carnet d’une ancienne partie peut ne pas encore contenir l’atelier.
for (const step of [3, 6, 11, 12]) {
  entries.clear();
  const legacy = {step, coins:[1,3,6], won:step>=6?[0]:[], pos:[0,.05,15]};
  if (step>=11) legacy.gift="lunettes";
  if (step===12) legacy.bestRings=12;
  entries.set("berteSave",JSON.stringify(legacy));
  const player = loadGame(storage,report);
  assert.equal(player.stitches,undefined);
  for(let level=1;level<=3;level++) {
    player.stitches=level;
    assert.ok(storeGame(storage,player,undefined,report).progress);
    const restored=loadGame(storage,report);
    assert.equal(restored.stitches,level);
    assert.equal(restored.step,step);
    assert.equal(restored.gift,legacy.gift);
    assert.equal(restored.bestRings,legacy.bestRings);
    assert.deepEqual(restored.coins,legacy.coins);
  }
  entries.set("berteSave","!");
  assert.equal(loadGame(storage,report).stitches,2);
  assert.equal(report.source,"backup");
}

// Après une panne sans copie lisible, dupliquer le dernier modèle réussi.
for (const raw of [null, "{"]) {
  entries.clear();
  const before = JSON.stringify({ step: 3, stitches: 1 });
  entries.set("berteSave", before);
  if (raw) entries.set("berteBackup", raw);
  const next = { step: 3, stitches: 2 };
  loadGame(storage, report);
  blocked.add("berteBackup");
  assert.ok(storeGame(storage, next, undefined, report).progress);
  blocked.clear();
  assert.equal(report.pendingBackup, before);
  assert.ok(storeGame(storage, next, undefined, report).progress);
  assert.equal(entries.get("berteBackup"), JSON.stringify(next));
  assert.equal(report.pendingBackup, undefined);
}

// Une nouvelle partie peut aussi arriver pendant la confirmation de la copie.
for (const replacement of [null, '{"step":9}']) {
  entries.clear();
  entries.set("berteSave", '{"step":3}');
  loadGame(storage, report);
  const concurrent = {
    ...storage,
    setItem(key, value) {
      storage.setItem(key, value);
      if (key === "berteBackup") {
        entries.clear();
        if (replacement) entries.set("berteSave", replacement);
      }
    },
  };
  const result = storeGame(concurrent, { step: 4 }, cfg, report);
  assert.equal(result.conflict, true);
  assert.equal(result.progress, false);
  assert.equal(report.pendingBackup, undefined);
  assert.equal(storage.getItem("berteSave"), replacement);
  assert.equal(entries.has("berteOptions"), false);
}

// Après la visite chez José, un incident ne doit pas effacer les récompenses de Tahiti.
{
  entries.clear();
  const end = { step: 12, side: true, gift: "lunettes", bestRings: 12,
    stitches: 3, medals: [0, 1], won: [0, 1], coins: [0, 1, 2, 3, 4, 5] };
  entries.set("berteSave", JSON.stringify(end));
  const player = loadGame(storage, report);
  assert.equal(player.bestPairs, undefined);
  player.bestPairs = 5;
  assert.ok(storeGame(storage, player, undefined, report).progress);
  blocked.add("berteSave");
  player.bestPairs = 3;
  assert.equal(storeGame(storage, player, undefined, report).progress, false);
  assert.equal(loadGame(storage).bestPairs, 5);
  blocked.clear();
  assert.ok(storeGame(storage, player, undefined, report).progress);
  assert.equal(loadGame(storage).bestPairs, 3);
  entries.set("berteSave", "{");
  const rescued = loadGame(storage, report);
  assert.equal(report.source, "backup");
  assert.deepEqual(rescued, { ...player, bestPairs: 5 });
}

// La dernière carte et la paire précédente restent deux reprises indépendantes.
{
  entries.clear();
  const start = { step:12, side:true, pos:[0,.05,1.65], bestPairs:5, gift:"chemise" };
  const deck = [2,1,0,2,1,0];
  const matched = { deck, found:[0,3], open:[], turns:1, column:3 };
  const next = { ...matched, open:[5], column:5 };
  loadGame(storage,report);
  assert.ok(storeGame(storage,{...start,pairs:matched},undefined,report).progress);
  blocked.add("berteSave");
  assert.equal(storeGame(storage,{...start,pairs:next},undefined,report).progress,false);
  assert.deepEqual(loadGame(storage).pairs,matched);
  blocked.clear();
  assert.ok(storeGame(storage,{...start,pairs:next},undefined,report).progress);
  assert.deepEqual(loadGame(storage).pairs,next);
  entries.set("berteSave","!");
  const state = loadGame(storage,report);
  assert.equal(report.source,"backup");
  assert.deepEqual(state.pairs,matched);
  assert.equal(state.bestPairs,5);
  assert.equal(state.gift,"chemise");
}

// Le brouillon précédent reste jouable si la dernière maille est illisible.
{
  entries.clear();
  entries.set("berteSave", JSON.stringify({
    step: 12, stitches: 2, coins: [0, 2], gift: "lunettes", bestRings: 11,
  }));
  const player = loadGame(storage, report);
  for (const prefix of ["R", "RB", "RBB"]) {
    player.stitchDraft = prefix;
    assert.ok(storeGame(storage, player, undefined, report).progress);
    assert.deepEqual(loadGame(storage), player);
  }
  entries.set("berteSave", "{");
  assert.deepEqual(loadGame(storage, report), { ...player, stitchDraft: "RB" });
  assert.equal(report.source, "backup");
}

// Une pause sans déplacement ne doit pas écraser le point précédent si
// seule la lecture de la copie de secours a été interrompue.
for (const backup of ['{"step":9}', "invalide", null]) {
  entries.clear();
  const current = { step: 10, gift: "lunettes" };
  entries.set("berteSave", JSON.stringify(current));
  if (backup !== null) entries.set("berteBackup", backup);
  loadGame(storage, report);
  const unavailable = {
    ...storage,
    getItem(key) {
      if (key === "berteBackup") throw Error("Veille");
      return storage.getItem(key);
    },
  };
  assert.equal(storeGame(unavailable, current, undefined, report).progress, true);
  assert.ok(report.pendingBackup);
  assert.equal(storeGame(storage, current, undefined, report).progress, true);
  assert.equal(report.pendingBackup, undefined);
  assert.equal(JSON.parse(entries.get("berteBackup")).step, backup === '{"step":9}' ? 9 : 10);
}

// Chaque réplique de Timi doit survivre à la perte de la principale,
// y compris quand une seconde commission reste à transmettre.
for (const step of [3, 4, 5, 6, 7, 8, 11, 12]) {
  for (const teddyPart of ["question", "hot", "dry", "cold", "thanks"]) {
    entries.clear();
    const tracking = {};
    entries.set("berteSave", JSON.stringify({
      step, pos: [-14, 1.29, 4], timi: true, coldWash: true,
      apology: "message", followTimi: true, teddyPart,
    }));
    const previous = loadGame(storage, tracking);
    assert.equal(previous.teddyPart, teddyPart);
    const after = { ...previous };
    delete after.teddyPart;
    if (teddyPart === "thanks") after.teddy = true;
    assert.ok(storeGame(storage, after, undefined, tracking).progress);
    assert.deepEqual(loadGame(storage), after);
    entries.set("berteSave", "{");
    assert.deepEqual(loadGame(storage, tracking), previous);
    assert.equal(tracking.source, "backup");
    assert.ok(storeGame(storage, previous, undefined, tracking).progress);
    assert.deepEqual(loadGame(storage, tracking), previous);
    assert.equal(tracking.source, "primary");
  }
}

// Une autre fenêtre termine son écriture pendant la consultation du secours.
// La copie encore en mémoire ne doit permettre ni réparation ni effacement.
for (const op of ["save", "erase"]) {
  for (const primary of [null, "{", '{"step":6}']) {
    if (op === "save" && primary?.includes("step")) continue;
    entries.clear();
    if (primary) entries.set("berteSave", primary);
    entries.set("berteBackup", '{"step":5}');
    const snapshot = {};
    const player = loadGame(storage, snapshot);
    const changes = [];
    const race = {
      getItem(key) {
        const result = storage.getItem(key);
        if (key === "berteBackup") entries.set("berteSave", '{"step":12}');
        return result;
      },
      removeItem(key) { changes.push(key); entries.delete(key); },
      setItem(key, value) { changes.push(key); storage.setItem(key, value); },
    };
    if (op === "save")
      assert.equal(storeGame(race, player, undefined, snapshot).progress, false);
    else assert.equal(eraseGame(race, snapshot), false);
    assert.equal(snapshot.conflict, true);
    assert.deepEqual(changes, []);
    assert.equal(loadGame(storage).step, 12);
  }
}

// Une autre WebView reprend ou efface la partie entre setItem et la
// première relecture. Signaler le conflit avant de toucher aux options.
for (const replacement of [null, '{"step":12}']) {
  for (const recovered of [false,true]) {
    entries.clear();
    entries.set("berteSave", recovered ? "{" : '{"step":5}');
    entries.set("berteBackup", '{"step":4}');
    const tracking = {};
    loadGame(storage, tracking);
    tracking.pendingBackup = '{"step":3}';
    const concurrent = {
      ...storage,
      setItem(key,value) {
        storage.setItem(key,value);
        if (key === "berteSave") {
          entries.clear();
          if (replacement) entries.set(key, replacement);
        }
      }
    };
    const result = storeGame(concurrent, {step:6}, cfg, tracking);
    assert.equal(result.conflict,true,"Conflit non détecté dès la première relecture");
    assert.equal(result.progress,false);
    assert.equal(tracking.unverified,undefined);
    assert.equal(tracking.pendingBackup,undefined);
    assert.equal(storage.getItem("berteSave"),replacement);
    assert.equal(entries.has("berteBackup"),false);
    assert.equal(entries.has("berteOptions"),false);
  }
}
entries.clear();
entries.set("berteSave",'{"step":5}');
loadGame(storage,report);
assert.equal(storeGame(silent,{step:6},undefined,report).conflict,undefined);
assert.equal(storeGame(storage,{step:6},undefined,report).progress,true);

// La photo ne doit pas disparaître si le checkpoint suivant est tronqué.
// Le deuxième passage couvre une rotation interrompue par manque de place.
for (const quota of [false, true]) {
  entries.clear();
  const tracking = {};
  const shot = {
    step: 12, alarm: 78, onTime: true, peg: true, photo: 3,
    shells: [1, 0, 2], shellHeard: true, pos: [0, .05, 14],
    gift: "lunettes", coins: [2, 5], won: [0, 1, 2],
  };
  entries.set("berteSave", JSON.stringify({...shot, photo: 0}));
  loadGame(storage, tracking);
  assert.ok(storeGame(storage, shot, undefined, tracking).progress);
  const next = {...shot, pos: [0, .05, 18]};
  if (quota) blocked.add("berteBackup");
  assert.ok(storeGame(storage, next, undefined, tracking).progress);
  blocked.clear();
  if (quota) {
    assert.equal(JSON.parse(tracking.pendingBackup).photo, 3);
    assert.ok(storeGame(storage, next, undefined, tracking).progress);
  }
  assert.equal(tracking.pendingBackup, undefined);
  entries.set("berteSave", '{"step":12,"photo":');
  const restored = loadGame(storage, tracking);
  assert.equal(tracking.source, "backup");
  assert.equal(restored.photo, 3);
  assert.equal(restored.peg, true);
  assert.equal(restored.shellHeard, true);
  for (const name of ["shells", "gift", "coins", "won", "pos"])
    assert.deepEqual(restored[name], shot[name]);
}

// Une ancienne préférence mal typée ne doit pas inverser une commande.
entries.set("berteOptions",JSON.stringify({invertTouch:"false",invertStick:true,reduceMotion:1,speed:20}));
const comfortPrefs=readOptions(storage);
assert.equal(comfortPrefs.invertTouch,false);
assert.equal(comfortPrefs.invertStick,true);
assert.equal(comfortPrefs.reduceMotion,false);
comfortPrefs.reduceMotion=true;
entries.set("berteOptions",JSON.stringify({invertStick:true,speed:40}));
assert.ok(storeOptions(storage,comfortPrefs,new Set(["reduceMotion"])));
assert.equal(readOptions(storage).speed,40);
assert.equal(readOptions(storage).reduceMotion,true);

// Si deux fenêtres ont enregistré la même principale, un nouvel essai
// après quota ne doit pas détruire la copie distincte de l'autre fenêtre.
for (const incident of ["quota", "ignore", "read", "replace"]) {
  for (const initial of [null, '{"step":1}']) {
    entries.clear();
    if (initial) entries.set("berteBackup", initial);
    entries.set("berteSave", '{"step":3}');
    const tracking = {};
    loadGame(storage, tracking);
    const foreign = '{"step":12,"gift":"lunettes"}';
    let attempted = false;
    const faulty = {
      ...storage,
      setItem(key, value) {
        if (key === "berteBackup") {
          attempted = true;
          if (incident === "quota") throw Error("Quota");
          if (incident === "ignore") return;
          if (incident === "replace") value = foreign;
        }
        storage.setItem(key, value);
      },
      getItem(key) {
        if (incident === "read" && attempted && key === "berteBackup")
          throw Error("Lecture interrompue");
        return storage.getItem(key);
      },
    };
    const result = storeGame(faulty, {step:4}, undefined, tracking);
    assert.ok(attempted);
    if (incident === "replace") assert.ok(result.conflict);
    else {
      assert.ok(result.progress && tracking.pendingBackup);
      entries.set("berteBackup", foreign);
    }
    const retry = storeGame(storage, {step:5}, cfg, tracking);
    assert.equal(retry.conflict, true, incident);
    assert.equal(entries.get("berteBackup"), foreign);
    assert.equal(entries.get("berteSave"), '{"step":4}');
    assert.equal(entries.has("berteOptions"), false);
  }
}

// La copie est bien sur le disque, seul le contrôle a échoué. Une nouvelle
// tentative doit l’accepter sans la réécrire ni déclencher un faux conflit.
for (const primary of [null, '{"step":3}']) {
  entries.clear();
  if (primary) entries.set("berteSave", primary);
  const tracking = {};
  loadGame(storage, tracking);
  let writes = 0, interrupted = false;
  const flakyBackup = {
    setItem(key, value) {
      if (key === "berteBackup") writes++;
      storage.setItem(key, value);
    },
    getItem(key) {
      if (key === "berteBackup" && writes && !interrupted) {
        interrupted = true;
        throw Error("Contrôle interrompu");
      }
      return storage.getItem(key);
    },
  };
  const next = { step: 4 };
  assert.ok(storeGame(flakyBackup, next, undefined, tracking).progress);
  assert.ok(tracking.pendingBackup);
  assert.ok(storeGame(flakyBackup, next, undefined, tracking).progress);
  assert.equal(tracking.conflict, false);
  assert.equal(tracking.pendingBackup, undefined);
  assert.equal(tracking.unverifiedBackup, undefined);
  assert.equal(writes, 1);
  assert.equal(entries.get("berteBackup"), primary ?? JSON.stringify(next));
}

// Les parties 1.0 conservent le joystick à gauche, même si un ancien
// réglage contient une chaîne ou un nombre à la place du booléen.
for (const value of [undefined, 1, "true", false, true]) {
  entries.set("berteOptions", JSON.stringify({ stickRight: value, speed: 27 }));
  assert.equal(readOptions(storage).stickRight, value === true);
}
assert.ok(storeOptions(storage,{stickRight:false},new Set(["stickRight"])));
assert.equal(readOptions(storage).stickRight,false);
assert.equal(readOptions(storage).speed,27);

// Après une fermeture en plein dialogue, la copie précédente doit rouvrir
// le bon modèle avec son texte, y compris le premier identifiant (zéro).
for (const hasBackup of [true,false]) for (const scene of [
  {shells:[1,0], beachTrip:{pos:[7,.05,9],found:0,pin:2}},
  {shells:[0,1,2], shellGift:2, shellLine:0},
  {shells:[2,0,1], shellGift:0, shellLine:2},
]) {
  entries.clear();
  const tracking = {};
  const previous = {step:12, pos:[0,.05,14], gift:"lunettes", ...scene};
  entries.set("berteSave", JSON.stringify(previous));
  if (hasBackup) entries.set("berteBackup",JSON.stringify({step:10}));
  loadGame(storage, tracking);
  const next = scene.beachTrip
    ? {...previous, beachTrip:{pos:[7,.05,9],pin:2}}
    : {...previous, shellLine:scene.shellLine+1};
  blocked.add("berteBackup");
  assert.ok(storeGame(storage,next,undefined,tracking).progress);
  blocked.clear();
  assert.ok(tracking.pendingBackup);
  assert.ok(storeGame(storage,next,undefined,tracking).progress);
  assert.equal(tracking.pendingBackup,undefined);
  entries.set("berteSave",'{"step":12,"shells":[');
  const restored = loadGame(storage, tracking);
  assert.equal(tracking.source,"backup");
  // Sans copie valide, la réparation duplique directement la dernière partie.
  for (const [field, value] of Object.entries(hasBackup ? previous : next))
    assert.deepEqual(restored[field],value);
}

// Une autre WebView peut changer uniquement la copie entre la lecture
// du secours et la dernière vérification de la principale.
for (const initial of [null, '{"step":1}']) {
  for (const replacement of ['{"step":12,"gift":"chemise"}', null, '{"step":3}']) {
    if (initial === replacement) continue;
    entries.clear();
    if (initial) entries.set("berteBackup", initial);
    entries.set("berteSave", '{"step":3}');
    const tracking = {};
    loadGame(storage, tracking);
    let readBackup = false, replaced = false, writes = 0;
    const shared = {
      getItem(key) {
        if (key === "berteBackup") readBackup = true;
        if (key === "berteSave" && readBackup && !replaced) {
          replaced = true;
          if (replacement === null) entries.delete("berteBackup");
          else entries.set("berteBackup", replacement);
        }
        return storage.getItem(key);
      },
      setItem(key, value) {
        if (key === "berteBackup") writes++;
        storage.setItem(key, value);
      },
    };
    const result = storeGame(shared, {step:4}, cfg, tracking);
    assert.ok(replaced);
    assert.equal(writes, 0, "La copie concurrente doit rester intacte");
    assert.equal(storage.getItem("berteBackup"), replacement);
    assert.equal(storage.getItem("berteSave"), '{"step":4}');
    if (replacement === '{"step":3}') {
      assert.ok(result.progress && !result.conflict);
      assert.equal(tracking.pendingBackup, undefined);
    } else {
      assert.ok(result.conflict && tracking.conflict);
      assert.equal(entries.has("berteOptions"), false);
    }
  }
}

// Deux fenêtres règlent des champs différents juste avant l’écriture.
for (const mode of ["replace", "create", "delete", "busy", "same"]) {
  const initial = mode === "create" ? null : JSON.stringify({theme:22,fx:40});
  const concurrent = mode === "delete" ? null :
    JSON.stringify({theme:73,fx:mode === "same" ? 64 : 40});
  let raw = initial, reads = 0, writes = 0;
  const shared = {
    getItem(key) {
      assert.equal(key, "berteOptions");
      if (++reads === 2) raw = concurrent;
      if (mode === "busy") raw = JSON.stringify({theme:reads,fx:40});
      return raw;
    },
    setItem(key,value) {
      assert.equal(key, "berteOptions");
      writes++;
      raw = value;
    },
  };
  const ok = storeOptions(shared,{theme:22,fx:64},new Set(["fx"]));
  if (mode === "busy" || mode === "delete") {
    assert.equal(ok,false,mode);
    assert.equal(writes,0);
    assert.ok(reads <= 4);
    if (mode === "delete") assert.equal(raw,null);
  } else {
    assert.equal(ok,true,mode);
    assert.deepEqual(JSON.parse(raw),{theme:73,fx:64},mode);
    assert.equal(writes,mode === "same" ? 0 : 1);
  }
}

// Une autre fenêtre efface ou remplace la partie durant la dernière
// lecture de la copie. Ne pas ressusciter une partie effacée.
for (const replacement of [null, '{"step":12}']) {
  entries.clear();
  entries.set("berteSave", '{"step":3}');
  const tracking = {};
  loadGame(storage, tracking);
  let reads = 0, writes = 0;
  const shared = {
    getItem(key) {
      if (key === "berteBackup" && ++reads === 2) {
        if (replacement === null) entries.delete("berteSave");
        else entries.set("berteSave", replacement);
      }
      return storage.getItem(key);
    },
    setItem(key, value) {
      if (key === "berteBackup") writes++;
      storage.setItem(key, value);
    },
  };
  assert.equal(storeGame(shared, {step:4}, undefined, tracking).conflict, true);
  assert.equal(writes, 0);
  assert.equal(storage.getItem("berteSave"), replacement);
  assert.equal(storage.getItem("berteBackup"), null);
  assert.equal(tracking.pendingBackup, undefined);
}

// L’attache doit rester exploitable depuis la copie de secours après
// une panne de quota suivie d’une interruption pendant la traversée.
for (const [id, {x,z}] of rails.entries()) {
  entries.clear();
  const tracking = {};
  loadGame(storage, tracking);
  const ride = { id, t:0, attached:true, twin:[x+1.7,.05,z] };
  const state = { step:12, pos:[x,.05,z], ride, gift:"lunettes" };
  blocked.add("berteSave");
  assert.equal(storeGame(storage,state,undefined,tracking).progress,false);
  assert.equal(entries.size,0);
  blocked.clear();
  assert.ok(storeGame(storage,state,undefined,tracking).progress);
  const middle = {...state, ride:{id,t:.51}};
  assert.ok(storeGame(storage,middle,undefined,tracking).progress);
  entries.set("berteSave",'{"step":12,"ride":');
  const restored = loadGame(storage,tracking);
  assert.equal(tracking.source,"backup");
  assert.deepEqual(restored.ride,ride);
  assert.equal(restored.gift,"lunettes");
}

// Après un changement de correspondant, une écriture interrompue doit
// restaurer ensemble l’identité du message et le dernier passage lisible.
for (const caller of [{timeo:true}, {}]) {
  entries.clear();
  const tracking = {};
  loadGame(storage, tracking);
  const base = {step:12, pos:[18,.05,18], gift:"lunettes"};
  const previous = {mission:8, line:1, ...caller};
  const other = {mission:8, line:0, ...(!caller.timeo ? {timeo:true} : {})};
  for (const visit of [other, {...previous,line:0}, previous, {...previous,line:2}])
    assert.ok(storeGame(storage,{...base,visit},undefined,tracking).progress);
  entries.set("berteSave",'{"step":12,"visit":');
  const restored = loadGame(storage,tracking);
  assert.equal(tracking.source,"backup");
  assert.deepEqual(restored.visit,previous);
  assert.equal(restored.gift,base.gift);
}

// Au micro de Timi, une autre fenêtre peut terminer le reportage pendant
// que la première est en veille avec une réplique encore en attente.
{
  entries.clear();
  const first = {}, second = {};
  const state = {step:12,timi:true,apology:"delivered",pos:[-13.6,.05,4.3],gift:"lunettes"};
  const line = n => ({...state,visit:{mission:"timi",line:n}});
  loadGame(storage,first);
  assert.ok(storeGame(storage,line(2),undefined,first).progress);
  blocked.add("berteSave");
  assert.equal(storeGame(storage,line(3),undefined,first).progress,false);
  blocked.clear();
  assert.deepEqual(loadGame(storage,second).visit,line(2).visit);
  assert.ok(storeGame(storage,line(4),undefined,second).progress);
  assert.ok(storeGame(storage,state,undefined,second).progress);
  const finished = new Map(entries);
  assert.equal(storeGame(storage,line(3),undefined,first).conflict,true);
  assert.deepEqual(entries,finished);
  assert.equal(loadGame(storage).visit,undefined);
  entries.set("berteSave","{");
  assert.deepEqual(loadGame(storage).visit,line(4).visit);
}

// Une ancienne rencontre avec la Reine ne doit pas masquer la révélation
// au téléphone, même si seule la copie de secours reste lisible.
{
  entries.clear();
  const report = {};
  const state = {step:8,pos:[18,.05,19],call:"reveal",coins:[2,5],won:[0],
    fight:{id:2,hearts:1,hp:3,phase:1}};
  entries.set("berteSave",'{"step":8,');
  entries.set("berteBackup",JSON.stringify(state));
  const recovered=loadGame(storage,report);
  assert.equal(report.source,"backup");
  assert.equal(recovered.call,"reveal");
  assert.equal(recovered.fight,undefined);
  assert.deepEqual(recovered.coins,state.coins);
  assert.ok(storeGame(storage,recovered,undefined,report).progress);
  assert.deepEqual(loadGame(storage),recovered);
  assert.equal(JSON.parse(entries.get("berteSave")).fight,undefined);
}

// Comparer deux cadeaux ne valide ni la carte ni le départ de Tahiti.
{
  entries.clear();
  const session = {};
  loadGame(storage, session);
  for (const pendingGift of ["chemise", "lunettes"])
    assert.equal(storeGame(storage, {step: 9, pendingGift}, cfg, session).progress, true);
  assert.equal(loadGame(storage).pendingGift, "lunettes");
  entries.set("berteSave", "{");
  const restored = loadGame(storage, session);
  assert.equal(session.source, "backup");
  assert.equal(restored.step, 9);
  assert.equal(restored.pendingGift, "chemise");
  assert.ok(!restored.gift);
}

// Si la sauvegarde revient après plusieurs comparaisons, seule la dernière
// proposition peut être confirmée. Une autre partie reste prioritaire.
for (const gift of ["lunettes", "chemise"]) {
  const other = gift === "chemise" ? "lunettes" : "chemise";
  for (const concurrent of [false, true]) {
    entries.clear();
    const session = {};
    loadGame(storage, session);
    const start = {step: 9, pos: [-3, 1.59, -10.95], coins: [2, 7]};
    assert.ok(storeGame(storage, start, undefined, session).progress);
    blocked.add("berteSave");
    for (const pendingGift of [other, gift, other, gift]) {
      const change = storeGame(storage, {...start, pendingGift}, undefined, session);
      assert.equal(change.progress, false);
      assert.deepEqual(JSON.parse(entries.get("berteSave")), start);
    }
    blocked.clear();
    if (concurrent)
      entries.set("berteSave", JSON.stringify({...start, step:10, gift:other}));
    const snapshot = new Map(entries);
    const retry = storeGame(storage, {...start, pendingGift:gift}, undefined, session);
    if (concurrent) {
      assert.equal(retry.conflict, true);
      assert.deepEqual(entries, snapshot);
      continue;
    }
    assert.ok(retry.progress);
    assert.equal(loadGame(storage).pendingGift, gift);
    assert.ok(storeGame(storage, {...start, step:10, gift}, undefined, session).progress);
    const saved = loadGame(storage);
    assert.equal(saved.step, 10);
    assert.equal(saved.gift, gift);
    assert.equal(saved.pendingGift, undefined);
    assert.deepEqual(saved.coins, start.coins);
    assert.deepEqual(JSON.parse(entries.get("berteBackup")), {...start, pendingGift:gift});
  }
}

// Une caméra tournée après le combat ne détermine pas le côté de Berte.
for (const [id,[x,z]] of guardianSpots.entries()) {
  if (!id) continue;
  for (const flank of [-1,1]) {
    entries.clear();
    const session = {};
    loadGame(storage, session);
    const state = {step:12,pos:[x,.05,z+2],won:[0],
      fight:{id,hp:3,hearts:2,flank},view:{yaw:Math.PI,pitch:.38}};
    assert.ok(storeGame(storage,state,undefined,session).progress);
    assert.ok(storeGame(storage,{...state,view:{yaw:0,pitch:.38}},undefined,session).progress);
    entries.set("berteSave","{");
    const restored=loadGame(storage,session);
    assert.equal(session.source,"backup");
    assert.deepEqual(restored.fight,state.fight);
    assert.deepEqual(restored.view,state.view);
  }
}

// Pendant le flash, la place peut revenir après qu’une autre fenêtre
// a déjà avancé jusqu’au témoin. Le portrait ne doit pas effacer cet indice.
for (const intro of ["evening","timi","reply","portrait","fly","kitten"]) {
  entries.clear();
  const viewer = {}, player = {};
  const start = {step:0};
  loadGame(storage, viewer);
  assert.ok(storeGame(storage,start,undefined,viewer).progress);
  loadGame(storage, player);
  blocked.add("berteSave");
  const line = {...start,intro};
  assert.equal(storeGame(storage,line,undefined,viewer).progress,false);
  blocked.clear();
  const advanced = {step:1,pos:[0,.05,14],coins:[1]};
  assert.ok(storeGame(storage,advanced,undefined,player).progress);
  const snapshot = new Map(entries);
  assert.equal(storeGame(storage,line,undefined,viewer).conflict,true);
  assert.deepEqual(entries,snapshot);
  assert.equal(loadGame(storage).step,1);
}
