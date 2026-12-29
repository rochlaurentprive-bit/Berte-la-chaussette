import { restoreProgress, ringLanes, guardianSpots } from "./progress.mjs";
import { guardians, reactionTime } from "./guardians.mjs";
import assert from "node:assert/strict";
const read = (data) => restoreProgress(JSON.stringify(data));
for (const step of [null, -1, 1.5, 13, "2"])
  assert.throws(() => read({ step }));
assert.throws(() => restoreProgress("{"));
assert.equal(read({ step: 4, won: [0] }).step, 5);
assert.equal(read({ step: 9, pos: [27, 0, 20] }).pos, undefined);
assert.deepEqual(
  read({ step: 2, coins: [1, 1, 2, -1, 24, null] }).coins,
  [1, 2],
);
assert.deepEqual(read({ step: 11, pos: [1, 0, 3] }).pos, [1, 0, 3]);
assert.deepEqual(read({ step: 3, won: "err" }).won, []);
assert.equal(read({ step: 9, power: 3 }).power, 0);
assert.equal(read({ step: 6, power: 1, coins: [0, 1] }).power, 1);
import { availableNotes } from "./casebook.mjs";
for (let step = 0; step <= 12; step++)
  assert.equal(availableNotes(step).length, step);
assert.equal(
  availableNotes(8).some((page) => page.join(" ").includes("Tahiti")),
  false,
);
assert.equal(read({ step: 9, gift: "lunettes" }).gift, undefined);
assert.equal(read({ step: 12, gift: "lunettes" }).gift, "lunettes");
assert.equal(read({ step: 12, gift: "autre" }).gift, undefined);
assert.deepEqual(read({ step: 12, won: [2, 3] }).won, [2, 3, 0]);
assert.equal(read({ step: 0, timi: true }).timi, true);
assert.equal(read({ step: 12, timi: "oui" }).timi, undefined);
assert.equal(read({ step: 11, medals: [0] }).medals, undefined);
assert.deepEqual(
  read({ step: 12, won: [1], medals: [1, 1, 0, 2, 9] }).medals,
  [1, 0],
);
assert.equal(read({ step: 12, medals: [0], costume: 4 }).costume, 0);
assert.equal(
  read({ step: 12, won: [1, 2, 3, 4], medals: [0, 1, 2, 3, 4], costume: 4 })
    .costume,
  4,
);

const spin = { passed: 6, miss: 2, x: -2.35 };
assert.deepEqual(read({ step: 5, spin }).spin, spin);
assert.equal(read({ step: 6, spin }).spin, undefined);
for (const invalid of [
  { passed: 13 },
  { passed: 1 },
  { passed: 2.5 },
  { miss: 6 },
  { x: 2.37 },
  { x: null },
]) {
  assert.equal(
    read({ step: 5, spin: { ...spin, ...invalid } }).spin,
    undefined,
  );
}
assert.equal(
  read({ step: 5, spin: { ...spin, story: true } }).spin.story,
  undefined,
);
assert.equal(
  read({ step: 5, spin: { ...spin, miss: 5, story: true } }).spin.story,
  true,
);

const air = {
  step: 3,
  pos: [0, 1, 20],
  view: { yaw: -0.7, pitch: 0.5 },
  flight: { vy: 6.2, jumps: 2 },
};
assert.deepEqual(read(air).flight, air.flight);
assert.deepEqual(read(air).view, air.view);
for (const flight of [
  { vy: 11, jumps: 1 },
  { vy: 4, jumps: 0 },
  { vy: 0, jumps: 3 },
  { vy: -40, jumps: 1 },
  null,
])
  assert.equal(read({ ...air, flight }).flight, undefined);
for (const view of [{ yaw: 42, pitch: 0.38 }, { yaw: 1, pitch: 0 }, null])
  assert.equal(read({ ...air, view }).view, undefined);
assert.equal(read({ ...air, pos: null }).flight, undefined);

for (const program of [1, 2, 3])
  assert.equal(read({ step: 5, program }).program, program);
for (const program of [0, 4, -1, "2", null, 1.5])
  assert.equal(read({ step: 5, program }).program, undefined);
assert.equal(read({ step: 6, program: 3 }).program, undefined);
assert.equal(read({ step: 5, program: 2, spin }).program, undefined);

for (const pendingGift of ["chemise", "lunettes"]) {
  assert.equal(read({ step: 9, pendingGift }).pendingGift, pendingGift);
  assert.equal(read({ step: 10, pendingGift }).pendingGift, undefined);
}
for (const pendingGift of ["autre", null, 0, {}])
  assert.equal(read({ step: 9, pendingGift }).pendingGift, undefined);

for (const apology of ["message", "delivered"]) {
  assert.equal(read({ step: 3, timi: true, apology }).apology, apology);
  assert.equal(read({ step: 12, timi: true, apology }).apology, apology);
  assert.equal(read({ step: 3, apology }).apology, undefined);
  assert.equal(read({ step: 2, timi: true, apology }).apology, undefined);
}
assert.equal(read({ step: 4, timi: true, apology: true }).apology, undefined);
const message = { timi: true, apology: "message", followTimi: true };
for (const step of [3, 4, 8, 11, 12])
  assert.equal(read({ step, ...message }).followTimi, true);
for (const step of [0, 9, 10])
  assert.equal(read({ step, ...message }).followTimi, undefined);
assert.equal(
  read({ step: 4, ...message, apology: "delivered" }).followTimi,
  undefined,
);
const fighting = {
  step: 4,
  pos: [-18, 0.05, 19],
  fight: { id: 0, hp: 3, hearts: 2 },
};
function atGuardian(fight) {
  const [x,z]=guardianSpots[fight.id];
  return {...fighting, pos:[x,.05,z+2], fight};
}
assert.deepEqual(read(fighting).fight, fighting.fight);
for (const [id,[x,z]] of guardianSpots.entries()) {
  const fight={id,hp:2,hearts:3};
  for(const distance of [5.79,5.81]){
    const pos=[x,.05,z-Math.sign(z||1)*distance];
    assert.deepEqual(read({...fighting,pos,fight}).fight,distance<5.8?fight:undefined);
  }
}
for (const change of [
  { step: 3 },
  { won: [0] },
  { pos: null },
  { fight: { id: 0, hp: 0, hearts: 2 } },
  { fight: { id: 0, hp: 3, hearts: 6 } },
  { fight: { id: 2, hp: 8, hearts: 1 } },
  { step: 9, fight: { id: 1, hp: 2, hearts: 4 } },
])
  assert.equal(read({ ...fighting, ...change }).fight, undefined);
const cable = {
  step: 12,
  pos: [-14, 0.05, -13],
  ride: { id: 2, t: 0.44 },
  flight: { vy: 2, jumps: 1 },
};
assert.deepEqual(read(cable).ride, cable.ride);
const attached={id:2,t:0,attached:true};
assert.deepEqual(read({...cable,ride:attached}).ride,attached);
for (const flag of [false,1,"true",null])
  assert.equal(read({...cable,ride:{...attached,attached:flag}}).ride,undefined);
assert.deepEqual(read({...cable,ride:{...cable.ride,attached:true}}).ride,cable.ride);
for (const manual of [true, false, 1, "true", null]) {
  const restored = read({ ...cable, ride: { ...cable.ride, manual } });
  assert.equal(restored.ride.manual, manual === true ? true : undefined);
}
assert.equal(read(cable).flight, undefined);
for (const change of [
  { step: 9 },
  { step: 10 },
  { pos: [0, 0.05, 0] },
  { ride: { id: 0, t: 0.2 } },
  { ride: { id: 2, t: 1 } },
  { ride: { id: 4, t: 0.25 } },
  { ride: { id: 2, t: 0 } },
  { ride: { id: 2, t: "1" } },
])
  assert.equal(read({ ...cable, ...change }).ride, undefined);

const via = {
  step: 1,
  pos: [0, 0.05, 20],
  detour: { id: 0, step: 1, x: -14, z: -13 },
};
assert.deepEqual(read(via).detour, via.detour);
for (const change of [
  { id: -1 },
  { id: 4 },
  { id: "0" },
  { x: 29 },
  { z: null },
  { step: 2 },
])
  assert.equal(
    read({ ...via, detour: { ...via.detour, ...change } }).detour,
    undefined,
  );
for (const step of [9, 10])
  assert.equal(
    read({ ...via, step, detour: { ...via.detour, step } }).detour,
    undefined,
  );
assert.equal(read({ ...via, pos: null }).detour, undefined);

const phone = { step: 8, pos: [18, 0.05, 19], call: "reveal" };
assert.equal(read(phone).call, "reveal");
assert.equal(read({ ...phone, call: "albert" }).call, "albert");
for (const change of [
  { step: 9 },
  { pos: null },
  { pos:[13,.05,19] },
  { pos:[18,1.25,19] },
  { call: "next" },
  { call: 1 },
  { pos:[19,.05,18], fight: { id: 3, hp: 3, hearts: 5 } },
])
  assert.equal(read({ ...phone, ...change }).call, undefined);

assert.equal(read({...phone,fight:{id:2,hp:3,hearts:5}}).call,phone.call);
for (const phase of [1, 0, 2, "1", null]) {
  const fight = { id: 3, phase, hp: 6, hearts: 4 };
  assert.equal(
    read(atGuardian(fight)).fight.phase,
    phase === 1 ? 1 : undefined,
  );
  assert.equal(
    read({ ...fighting, fight: { ...fight, id: 0, hp: 3 } }).fight.phase,
    undefined,
  );
}

const motion = { t: 9, x: 1.4, y: 0.63, vy: 5.2, jumps: 1, target: 1 };
const restoreSpin = (m) => read({ step: 5, spin: { ...spin, motion: m } }).spin;
assert.deepEqual(restoreSpin(motion), { ...spin, motion });
for (const bad of [
  { t: 7 },
  { t: 11 },
  { x: -3 },
  { y: 6 },
  { vy: 11 },
  { target: 2 },
  { jumps: 0 },
  { jumps: 3 },
  { y: null },
]) {
  assert.deepEqual(restoreSpin({ ...motion, ...bad }), spin);
}

assert.equal(read({ step: 12, bestRings: 12 }).bestRings, 12);
for (const bestRings of [-1, 2.5, 13, "12", null])
  assert.equal(read({ step: 12, bestRings }).bestRings, undefined);
assert.equal(read({ step: 5, bestRings: 8 }).bestRings, undefined);

// Vérifier les deux côtés de chaque seuil en utilisant le calcul du tambour.
for (const hz of [20, 24, 30, 45, 60, 90, 120, 144]) {
  let passed = 0;
  for (let t = 0; passed < 12; t += 1 / hz) {
    if (7 * t >= 12 + passed * 10 - 0.24) passed++;
    if (passed === 12) break;
    const motion = { x: 2, y: 0, t, vy: 0, jumps: 0, target: -1 };
    const save = JSON.stringify({
      step: 5,
      spin: { passed, miss: 0, x: 2, motion },
    });
    assert.deepEqual(restoreProgress(save).spin.motion, motion);
  }
}

for (const recharge of [2, 3]) {
  for (const spell of [0.1, recharge, recharge + 1.75, recharge + 2]) {
    const fight = { ...fighting.fight, recharge, spell, inv: 0.25, attack: 0.46, dash: 0.9 };
    assert.deepEqual(read(atGuardian(fight)).fight, fight);
  }
}
for (const bad of [
  { attack: 0.47, dash: 0.91 },
  { attack: "0.25", dash: "0.3" },
  { attack: -1, dash: 0 },
  { recharge: 1, spell: 3, inv: 2 },
  { recharge: 2, spell: 5, inv: -1 },
  { recharge: 3, spell: "4", inv: "1" },
  { spell: 1 },
  { recharge: 2, spell: -1 },
]) {
  assert.deepEqual(
    read({ ...fighting, fight: { ...fighting.fight, ...bad } }).fight,
    fighting.fight,
  );
}

const board = { ...cable, ride: { id: 2, t: 0.08, twin: [-12.3, 0.05, -13] } };
assert.deepEqual(read(board).ride, board.ride);
for (const twin of [
  null,
  [],
  [1, 2, 3],
  [-13, -1, -13],
  [-13, 9, -13],
  [-13, "0", -13],
]) {
  assert.deepEqual(read({ ...board, ride: { ...board.ride, twin } }).ride, {
    id: 2,
    t: 0.08,
  });
}
assert.equal(read({ ...board, step: 8 }).ride.twin, undefined);
assert.equal(
  read({ ...board, ride: { ...board.ride, t: 0.23 } }).ride.twin,
  undefined,
);

for (const id of [0, 1, 2, 3, 4]) {
  for (const foam of [true, false, "true", 1]) {
    const fight = { ...fighting.fight, id, foam };
    assert.equal(read(atGuardian(fight)).fight.foam,
      id === 0 && foam === true ? true : undefined);
  }
}
for (const id of [0, 1, 2]) {
  for (const jammed of [2.8, 2.4, 1.85, 2.81, -1, "2.5", null]) {
    const fight = { ...fighting.fight, id, jammed };
    assert.equal(
      read(atGuardian(fight)).fight.jammed,
      id === 1 && [2.8, 2.4].includes(jammed) ? jammed : undefined,
    );
  }
}
for (const intro of ["evening", "timi", "reply", "portrait", "fly", "kitten"]) {
  assert.equal(read({ step: 0, intro }).intro, intro);
  assert.equal(read({ step: 0, intro, pos: [1, 0, 3] }).intro, undefined);
  assert.equal(read({ step: 1, intro }).intro, undefined);
}
assert.equal(read({ step: 0, intro: "other" }).intro, undefined);
for (const reunion of ["micheline", "berte"]) {
  const saved = {step:11,pos:[0,.05,15],reunion};
  assert.equal(read(saved).reunion, reunion);
  assert.equal(read({...saved,step:12}).reunion, undefined);
  assert.equal(read({...saved,pos:null}).reunion, undefined);
  for (const pos of [[0,0.05,20],[0,1.3,14],[2,0.05,16]]) {
    const result = read({...saved,pos,coins:[0,1]});
    assert.equal(result.reunion, undefined);
    assert.equal(result.step,11);
    assert.deepEqual(result.pos,pos);
    assert.deepEqual(result.coins,[0,1]);
  }
  assert.equal(read({...saved,pos:[2.54,1.19,14]}).reunion,reunion);
  assert.equal(read({...saved,reunion:"autre"}).reunion, undefined);
}

for (const tag of ["code","drawing"]) {
  const state = {step:7,pos:[18,.05,-15.2],tag};
  assert.equal(read(state).tag,tag);
  for (const change of [{pos:null},{pos:[18,4,-16]},{pos:[0,0,0]},{tag:"?"},{step:8}])
    assert.equal(read({...state,...change}).tag,undefined);
}

const boarded = {step:10,pos:[0,.05,13.55],gift:"chemise",boarding:true};
assert.equal(read(boarded).boarding,true);
for(const change of [{step:11},{boarding:1},{pos:[0,.05,20]},{pos:[0,3,15]}]){
  const result=read({...boarded,...change});
  assert.equal(result.boarding,undefined);
  assert.equal(result.gift,"chemise");
}

for (const broadcast of ["question","lavender","kitten","suitcase"]) {
  const saved = {step:6,pos:[0,.05,-15.5],broadcast};
  assert.equal(read(saved).broadcast,broadcast);
  for(const change of [{step:7},{pos:null},{pos:[0,.05,0]},{pos:[0,4,-17]},{broadcast:true}]){
    assert.equal(read({...saved,...change}).broadcast,undefined);
  }
}

for (const witness of ["intro","tease","albert","reply","thread","again","match","clue"]) {
  const saved = {step:1,pos:[-18,.05,-15.45],witness};
  assert.equal(read(saved).witness,witness);
  for(const change of [{step:2},{pos:null},{pos:[0,.05,0]},{pos:[-18,3,-17]},{witness:"other"}])
    assert.equal(read({...saved,...change}).witness,undefined);
}

for(const stitches of [1,2,3]){
  assert.equal(read({step:3,stitches}).stitches,stitches);
  assert.equal(read({step:2,stitches}).stitches,undefined);
}
for(const stitches of [0,4,1.5,"3",null])assert.equal(read({step:12,stitches}).stitches,undefined);

// Le défi des paires appartient à José, après les retrouvailles.
for (const bestPairs of [3,4,29]) {
  const data={step:12,side:true,bestPairs,gift:"lunettes",bestRings:12,stitches:3};
  assert.equal(read(data).bestPairs,bestPairs);
  assert.deepEqual(read(read(data)),read(data));
  assert.equal(read({...data,side:false}).bestPairs,undefined);
  assert.equal(read({...data,step:11}).bestPairs,undefined);
}
for (const bestPairs of [null,-1,0,2,3.2,"3",1e19])
  assert.equal(read({step:12,side:true,bestPairs}).bestPairs,undefined);

// Une partie de mémoire interrompue ne peut pas ajouter des récompenses.
{
  const base = {step:12, side:true, gift:"chemise", bestPairs:4, pos:[0,.05,1.65]};
  const round = {deck:[1,2,1,2,0,0], found:[2,0], open:[3,4], turns:2, column:4};
  const restored = read({...base,pairs:round});
  assert.deepEqual(restored.pairs,round);
  assert.deepEqual(read(restored),restored);
  for (const bad of [
    {deck:[0,1,2]}, {deck:[0,1,2,0,1,1]}, {deck:null},
    {found:[3,4]}, {found:[0]}, {found:[0,0]}, {found:[2,0,1,3,4,5]},
    {open:[1,3]}, {open:[1,2]}, {open:[1,1]}, {open:[-1]}, {open:[6]},
    {open:[1,3,5]}, {open:["1"]}, {found:[],open:[]}, {found:null},
    {turns:1}, {turns:2.5}, {turns:"2"}, {column:6}, {column:-1}
  ]) assert.deepEqual(read({...base,pairs:{...round,...bad}}),read(base));
  for(const changes of [{step:11},{side:false},{pos:[0,.05,2]},{pos:null},{pos:[0,2,0]}])
    assert.equal(read({...base,...changes,pairs:round}).pairs,undefined);
}

// Les 90 distributions de José, quel que soit l’ordre des deux premiers choix.
{
  const base = { step: 12, side: true, pos: [0, .05, 1.65] };
  let deals = 0;
  for (let code = 0; code < 3 ** 6; code++) {
    const deck = Array.from({ length: 6 }, (_, i) => Math.floor(code / 3 ** i) % 3);
    if (![0,1,2].every(id => deck.filter(v => v === id).length === 2)) continue;
    deals++;
    for (const first of deck.keys()) {
      const start = { deck, found: [], open: [first], turns: 0, column: first };
      assert.deepEqual(read({ ...base, pairs: start }).pairs, start);
      for (const second of deck.keys()) {
        if (second === first) continue;
        const choices = [first, second];
        const match = deck[first] === deck[second];
        const pairs = {
          deck, found: match ? choices : [], open: match ? [] : choices,
          turns: 1, column: second,
        };
        assert.deepEqual(read({ ...base, pairs }).pairs, pairs);
      }
    }
  }
  assert.equal(deals, 90);
}

// Les modèles terminés restent acquis, même si le brouillon est illisible.
for (const [stitches, pattern] of ["RRB","BRBRR","RBBRRBR"].entries()) {
  const base = {step:3, stitches, coins:[2,4]};
  for (let n=1; n<pattern.length; n++) {
    const stitchDraft = pattern.slice(0,n);
    const loaded = read({...base, stitchDraft});
    assert.equal(loaded.stitchDraft, stitchDraft);
    assert.deepEqual(read(loaded), loaded);
  }
  for (const stitchDraft of [true, {}, 1, "", pattern, pattern+"R", "XYZ", ["B"]])
    assert.deepEqual(read({...base, stitchDraft}), read(base));
}
for (const data of [{step:2}, {step:3,stitches:3}, {step:5,program:2}])
  assert.equal(read({...data,stitchDraft:"R"}).stitchDraft, undefined);

for (const bowThread of ["Lavande", "Lagon", "Soleil"]) {
  for (const step of [3, 9, 10, 12]) {
    const loaded = read({step, stitches:3, bowThread});
    assert.equal(loaded.bowThread, bowThread);
    assert.deepEqual(read(loaded), loaded);
    assert.equal(read({step, stitches:2, bowThread}).bowThread, undefined);
  }
}
for (const bowThread of [null, true, ["Lagon"], 1, "Rose", "Inconnu"])
  assert.equal(read({step:12, stitches:3, bowThread}).bowThread, undefined);

// Une sauvegarde hybride ne doit jamais abandonner la scène principale.
for (const [key,state] of [
  ["fight",{step:4,pos:[-18,.05,19],fight:{id:0,hp:3,hearts:4}}],
  ["spin",{step:5,spin:{passed:1,miss:0,x:1.2}}],
  ["broadcast",{step:6,pos:[0,.05,-17],broadcast:"kitten"}],
  ["tag",{step:7,pos:[18,.05,-16],tag:"drawing"}],
  ["call",{step:8,pos:[18,.05,18],call:"reaction"}],
  ["pendingGift",{step:9,pendingGift:"chemise"}],
  ["boarding",{step:10,pos:[0,.05,15],boarding:true}],
  ["reunion",{step:11,pos:[0,.05,14],reunion:"berte"}],
  ["pairs",{step:12,side:true,pos:[0,.05,1.65],
    pairs:{deck:[0,0,1,1,2,2],found:[],open:[0],turns:0,column:0}}],
]) {
  const loaded = read({...state,stitchDraft:"RR"});
  assert.ok(loaded[key], key);
  assert.deepEqual(loaded, read(state));
}

// Le repère ne remplace jamais l’enquête ni un bouton déjà ramassé.
for (let pin=0;pin<24;pin++) {
  assert.equal(read({step:12,pin}).pin,pin);
  assert.equal(read({step:11,pin}).pin,undefined);
  assert.equal(read({step:12,pin,coins:[pin]}).pin,undefined);
}
for (const pin of ["1",null,-1,24,2.5,false])
  assert.equal(read({step:12,pin}).pin,undefined);

for (const signature of ["fleur", "chaton", "inconnu", ["chaton"], 1]) {
  assert.equal(read({step: 12, signature}).signature,
    ["fleur", "chaton"].includes(signature) ? signature : undefined);
  assert.equal(read({step: 1, signature}).signature, undefined);
}

for (const [id, {period}] of guardians.entries()) {
  for (const cooldown of [0, reactionTime, 1.16, period, period+.01, "1.5", null]) {
    const fight = { ...fighting.fight, id, cooldown };
    assert.equal(read(atGuardian(fight)).fight.cooldown,
      cooldown===period || cooldown===1.16 ? cooldown : undefined);
  }
}
assert.equal(read(atGuardian({...fighting.fight,id:1,jammed:2.4,cooldown:1.5})).fight.cooldown,undefined);

const visit = {step:12, pos:[26,.05,20], shells:[1,1,-1,3,2], pin:0,
  beachTrip:{pos:[3,2,4],view:{yaw:.3,pitch:.45},flight:{vy:3,jumps:1}}};
assert.deepEqual(read(visit).beachTrip,visit.beachTrip);
assert.deepEqual(read(visit).shells,[1,2]);
for (const pos of [null,[24,0,0],[0,9,0],[0,0,"0"]])
  assert.equal(read({...visit,beachTrip:{pos}}).beachTrip,undefined);
assert.equal(read({...visit,step:9}).shells,undefined);
assert.equal(read({...visit,step:10}).beachTrip,undefined);
assert.equal(read({...visit,fight:{id:3,hp:2,hearts:3}}).beachTrip,undefined);
assert.deepEqual(read({...visit,fight:{id:2,hp:2,hearts:3}}).beachTrip,visit.beachTrip);

for (const pin of [0,1,2,3,-1,"0",.5])
  assert.equal(read({...visit,beachTrip:{...visit.beachTrip,pin}}).beachTrip.pin, pin===0 ? 0 : undefined);

const discovery = {pos:[7,.05,9],found:0,pin:2};
const picked = {...visit,shells:[1,0],beachTrip:discovery};
assert.deepEqual(read(picked).beachTrip, discovery);
for (const found of [null, "0", 1, 2, 3, -1, .5])
  assert.equal(read({...picked,beachTrip:{...discovery,found}}).beachTrip.found,undefined);
for (const pos of [[7,1.21,9],[8.75,0,9],[0,0,0]])
  assert.equal(read({...picked,beachTrip:{...discovery,pos}}).beachTrip.found,undefined);
assert.equal(read({...picked,shells:[0,1]}).beachTrip.found,undefined);

const listened = {step:12,pos:[0,.05,20],shells:[0,1,2],shellLine:0};
for (const shellLine of [0,1,2,3,4,-1,.1,"1",null])
  assert.equal(read({...listened,shellLine}).shellLine,
    [0,1,2,3].includes(shellLine) ? shellLine : undefined);
for (const invalid of [{shells:[1,1,2]}, {pos:null}, {shellHeard:true},
  {step:11}, {beachTrip:{pos:[2,.05,4]}}])
  assert.equal(read({...listened,...invalid}).shellLine,undefined);
assert.equal(read({...listened,shellHeard:true}).shellHeard,true);
for (const shellGift of [0,1,2,-1,3,"1",false,.5]) {
  const expected = [0,1,2].includes(shellGift) ? shellGift : undefined;
  assert.equal(read({...listened,shellGift}).shellGift,expected);
  assert.equal(read({...listened,shellHeard:true,shellGift}).shellGift,expected);
  assert.equal(read({...listened,shells:[1,2],shellGift}).shellGift,undefined);
  assert.equal(read({...listened,shellLine:null,shellGift}).shellGift,undefined);
}

const windowClue = {step:3,pos:[-18,.05,2.6],examinedPocket:true,stitchDraft:"R"};
for(const pocket of [0,1,2]) {
  const state=read({...windowClue,pocket});
  assert.equal(state.pocket,pocket);
  assert.equal(state.examinedPocket,pocket===2?undefined:true);
  assert.equal(state.stitchDraft,undefined);
}
for(const invalid of [{pocket:-1},{pocket:3},{pocket:"1"},{step:4},{pos:[-11,.05,2]}]) {
  const state=read({...windowClue,pocket:0,...invalid});
  assert.equal(state.pocket,undefined);
  assert.equal(state.examinedPocket,undefined);
}

const bearVisit = {step:3, coldWash:true, followTimi:true, pos:[-14,.05,4], teddyPart:"question"};
for(const teddyPart of ["question","hot","cold","dry","thanks"]) {
  const resumed=read({...bearVisit,teddyPart,stitchDraft:"R"});
  assert.equal(resumed.teddyPart,teddyPart);
  assert.equal(resumed.followTimi,true);
  assert.equal(resumed.stitchDraft,undefined);
}
for(const invalid of [{step:2},{step:9},{step:10},{coldWash:false},{pos:null},
    {pos:[-18,.05,1]},{teddyPart:"finish"},{teddy:true,timi:true}])
  assert.equal(read({...bearVisit,...invalid}).teddyPart,undefined);
const thanked=read({...bearVisit,timi:true,teddy:true});
assert.ok(thanked.teddy&&!thanked.followTimi);
assert.ok(read({...thanked,apology:"message",followTimi:true}).followTimi);
// Même zone que l’invite du jeu, y compris juste avant l’atterrissage.
assert.equal(read({...bearVisit,pos:[-14,1.29,4]}).teddyPart,"question");
assert.equal(read({...bearVisit,pos:[-14,1.3,4]}).teddyPart,undefined);

// Un premier récit n’exige pas l’étiquette. Une excuse exige le message.
for (const step of [0,1,2,3,4,5,6,7,8,11,12]) {
  const visit = {step, pos:[-13.6,.05,4], teddyPart:"little"};
  assert.equal(read(visit).teddyPart, "little");
  assert.equal(read({...visit,timi:true}).teddyPart, undefined);
  const reply = {...visit, timi:true, teddyPart:"forgive"};
  for (const apology of [undefined, "delivered", "message"]) {
    for (const gift of [{},{coldWash:true},{coldWash:true,teddy:true}]) {
      assert.equal(read({...reply,apology,...gift}).teddyPart,
        step >= 3 && apology === "message" ? "forgive" : undefined);
    }
  }
}

import { airTime, dialStep, dialTime, turnDial } from "./alarm.mjs";
assert.equal(dialTime(airTime), "06 h 30");
for (let i = 60; i <= 95; i++) {
  const restored = read({step: 1, alarm: i, onTime: true});
  assert.equal(restored.alarm, i);
  assert.equal(!!restored.onTime, i === airTime);
  assert.equal(read({step: 0, alarm: i}).alarm, undefined);
}
for (const alarm of [-1,59,96,78.5,true,null,"78",{}]) {
  const state = read({step:12,alarm,onTime:true});
  assert.equal(state.alarm,undefined);
  assert.equal(state.onTime,undefined);
}
assert.equal(turnDial(61,-5),60);
assert.equal(turnDial(94,3),95);
for (const sign of [-1,1]) {
  const a = Math.PI*11/12*sign;
  assert.ok(Math.abs(dialStep(a,-a)-sign)<1e-8);
}
const memoryPhoto={step:12,alarm:78,onTime:true,peg:true,photo:0};
for(const photo of [0,1,2])assert.equal(read({...memoryPhoto,photo}).photo,photo);
for(const patch of [{alarm:77},{onTime:1},{peg:"yes"},{step:11},{photo:-1},{photo:3},{photo:1.5}]){
  assert.equal(read({...memoryPhoto,...patch}).photo,undefined);
}
// La pince traverse les chapitres. Une pose abîmée ne doit jamais la faire perdre.
for (let step = 1; step <= 12; step++) {
  const state = read({ ...memoryPhoto, step });
  assert.equal(state.peg, true);
  assert.equal(state.photo, step === 12 ? 0 : undefined);
  assert.deepEqual(read(state), state);
}
for (const photo of [null, false, true, "0", [], {}, -1, 3, 1.5]) {
  const state = read({ ...memoryPhoto, photo });
  assert.equal(state.peg, true);
  assert.equal(state.photo, undefined);
  assert.equal(state.step, 12);
}
const sunsetPhoto = {...memoryPhoto, photo:3, shells:[1,0,2], shellHeard:true};
assert.equal(read(sunsetPhoto).photo,3);
for (const patch of [{shells:[0,0,1]}, {shellHeard:1}, {photo:4}, {peg:false}, {step:10}])
  assert.equal(read({...sunsetPhoto,...patch}).photo, undefined);

for (const [mission,x,z,count] of [[0,-3.8,14,6],[1,-18,-17,2],[3,-18,1,4],[6,0,-17,3],[8,18,18,4]]) {
  const base = {step:12,pos:[x,.05,z],visit:{mission,line:count-1}};
  assert.deepEqual(read(base).visit,base.visit);
  for (const patch of [{step:11},{pos:[x+3,0,z]},{pos:[x,2,z]},
      {visit:{mission,line:count}}, {visit:{mission:String(mission),line:0}},
      {visit:{mission,line:-1}}, {visit:{mission,line:.5}},
      {beachTrip:{pos:[0,.05,18]}},{shells:[0,1,2],shellLine:0}])
    assert.equal(read({...base,...patch}).visit,undefined);
  for (const timeo of [true,false,1,"true",null]) {
    for (let line=0;line<count;line++) {
      const restored=read({...base,visit:{mission,line,timeo}}).visit;
      assert.deepEqual(restored,mission===8&&timeo===true?{mission,line,timeo}:{mission,line});
    }
  }
  const extra={mission,line:6};
  assert.deepEqual(read({...base,bestRings:12,visit:extra}).visit,mission===6?extra:undefined);
  for (const draft of ["choice","chaton","fleur","autre",42]) {
    const visit={mission,line:1,draft};
    assert.equal(read({...base,visit}).visit.draft,mission===1&&["choice","chaton","fleur"].includes(draft)?draft:undefined);
  }
}

// La pince est sur trois serviettes, Albert et Bernadette au sol.
for (const [step,pos,parts] of [
  [0,[0,.05,15.6],["albert","suspicion","cart","belt","witness"]],
  [2,[-4,1.59,4],["thread","stitches","deduction"]],
  [3,[-18,.05,2.6],["washer","timi","explanation","kraken","defence","signoff","retort"]],
]) {
  for (const enquiry of parts) {
    const base = {step,pos,enquiry};
    assert.equal(read(base).enquiry,enquiry);
    for (const patch of [{step:step+1},{pos:[0,.05,20]},{pos:[pos[0],4,pos[2]]},
                         {enquiry:[]},{enquiry:"unknown"},{pos:null}])
      assert.equal(read({...base,...patch}).enquiry,undefined);
  }
}
assert.equal(read({step:2,pos:[-4,.05,4],enquiry:"stitches"}).enquiry,undefined);
for (const other of [{pocket:0},{stitchDraft:"R"}])
  assert.equal(read({step:3,pos:[-18,.05,2],enquiry:"washer",...other}).enquiry,undefined);

for (const [id,[x,z]] of guardianSpots.entries()){
  const win={step:id===0?4:12,won:[0,id],pos:[x,.05,z+2],victory:id};
  assert.equal(read(win).victory,id);
  assert.equal(read(read(win)).victory,id);
  assert.equal(read({...win,fight:{id:id===1?2:1,hp:1,hearts:2}}).victory,id);
  for(const patch of [{victory:String(id)},{won:[]},{pos:null},{pos:[x,.05,z+5]},
    {step:9},{step:10},{stitchDraft:"R"}])
    assert.equal(read({...win,...patch}).victory,undefined,JSON.stringify([id,patch]));
}
assert.equal(read({step:4,won:[0],pos:[-18,.05,18]}).victory,0);
assert.equal(read({step:5,won:[0],pos:[-18,.05,18]}).victory,undefined);

const atWasher={step:5,pos:[-18,.05,2],washMode:"start"};
assert.equal(read(atWasher).washMode,"start");
for(const patch of [{pos:null},{pos:[1,0,1]},{step:3},{program:1},{spin},{washMode:"away"}])
  assert.equal(read({...atWasher,...patch}).washMode,undefined);
for(const program of [1,2]){
  const away={...atWasher,program,washMode:"away"};
  assert.equal(read(away).washMode,"away");
  const knitting=read({...away,stitchDraft:"R"});
  assert.equal(knitting.stitchDraft,"R");
  assert.equal(knitting.program,program);
  const legacy=read({step:5,pos:[18,.05,2],program,won:[0,1],victory:1});
  assert.equal(legacy.washMode,"away");
  assert.equal(legacy.victory,1);
  assert.deepEqual(read(legacy),legacy);
}

for(const startLane of [-1,0,1]){
  const ready={step:5,program:3,startLane};
  assert.equal(read(ready).startLane,startLane);
  const postponed=read({...ready,washMode:"away",pos:[-18,.05,2]});
  assert.equal(postponed.washMode,"away");
  assert.equal(postponed.startLane,startLane);
  assert.deepEqual(read(postponed),postponed);
  for(const patch of [{step:6},{program:2},{spin},{startLane:"1"},{startLane:1.5},{startLane:-2}])
    assert.equal(read({...ready,...patch}).startLane,undefined);
}

const parked={step:5,pos:[-18,.05,2],pausedSpin:{
  passed:4,x:2,miss:1,motion:{t:6.5,x:-2,y:1,vy:4,jumps:1,target:1},
}};
assert.deepEqual(read(parked).pausedSpin,parked.pausedSpin);
assert.deepEqual(read(read(parked)),read(parked));
assert.equal(read({...parked,program:3}).program,undefined);
assert.equal(read({...parked,spin}).pausedSpin,undefined);
for(const invalid of [true, {}, {...spin,x:999}, {...spin,passed:-1}, {...spin,miss:9}]){
  assert.deepEqual(read({...parked,spin:invalid}),read(parked));
}
assert.equal(read({...parked,step:6}).pausedSpin,undefined);
assert.equal(read({...parked,stitchDraft:"R"}).stitchDraft,"R");
for(const patch of [{passed:12},{passed:5,miss:5},{passed:-1},{x:88}]){
  assert.equal(read({...parked,pausedSpin:{...parked.pausedSpin,...patch}}).pausedSpin,undefined);
}

for(let joseLine=0;joseLine<7;joseLine++){
  const jose={step:12,side:true,pos:[0,.05,1.65],gift:"lunettes",joseLine};
  assert.equal(read(jose).joseLine,joseLine);
  for(const patch of [{side:false},{step:11},{pos:[0,.05,2.2]},{pos:[0,2,0]},
    {joseLine:7},{joseLine:"1"},{stitchDraft:"R"},{beachTrip:{pos:[0,.05,1]}}])
    assert.equal(read({...jose,...patch}).joseLine,undefined);
}

// Le meilleur sprint peut être relu après la restauration de la WebView.
const mistakes = [
  {i:0, startX:0, x:0, jumped:false},
  {i:3, startX:0, x:2, jumped:true},
];
const sprintRecord = {step:12,bestRings:10,bestMisses:mistakes};
assert.deepEqual(read(sprintRecord).bestMisses,mistakes);
assert.deepEqual(read(read(sprintRecord)),read(sprintRecord));
for(const patch of [{i:0},{i:12},{x:-2},{x:2.37},{startX:null},{jumped:1}]){
  const save=read({...sprintRecord,bestMisses:[mistakes[0],{...mistakes[1],...patch}]});
  assert.equal(save.bestRings,10);
  assert.equal(save.bestMisses,undefined);
}
for(const patch of [{step:9},{bestRings:12},{bestRings:9},{bestMisses:{}},
  {bestMisses:[null,null]},{bestMisses:[...mistakes].reverse()},
  {bestRings:7,bestMisses:[0,1,3,5,6].map(i=>({...mistakes[0],i}))}]){
  assert.equal(read({...sprintRecord,...patch}).bestMisses,undefined);
}

// Deux anneaux manqués de suite partagent la même position au passage.
// Après une réussite, le départ de l’exercice doit provenir du cercle précédent.
for (const [i,startX,valid] of [[1,0,true],[1,.4,false],[3,.95,true],[3,.951,false]]) {
  const bestMisses=[mistakes[0],{i,startX,x:0,jumped:true}];
  const state=read({...sprintRecord,bestMisses});
  assert.equal(state.bestRings,10);
  assert.deepEqual(state.bestMisses,valid ? bestMisses : undefined);
}

// Chaque combinaison de réussites et d’erreurs d’un record de 1 à 11,
// avec deux positions latérales et des sauts pour éviter les éliminations.
for (let mask=1; mask<(1<<ringLanes.length)-1; mask++) for (const side of [-1,1]) {
  let startX=0;
  const bestMisses=[];
  for (const [i,lane] of ringLanes.entries()) {
    const goal=-2*lane, miss=mask & (1<<i);
    const x=miss ? (goal===0 ? 2*side : 0) : (goal===0 ? side*.95 : goal*.8);
    if (miss) bestMisses.push({i,startX,x,jumped:true});
    startX=x;
  }
  const bestRings=ringLanes.length-bestMisses.length;
  const record=read({step:12,bestRings,bestMisses});
  assert.deepEqual(record.bestMisses,bestMisses);
  assert.equal(record.bestRings,bestRings);
}

for (let line=0;line<5;line++) {
  const visit={mission:"timi",line};
  const base={step:12,timi:true,pos:[-13.6,.05,4.3],visit};
  assert.deepEqual(read(base).visit,visit);
  for (const patch of [{timi:false},{step:11},{pos:[-13.6,.05,5.1]},
      {apology:"message"},{visit:{...visit,line:5}},{visit:{...visit,line:"2"}}])
    assert.equal(read({...base,...patch}).visit,undefined);
}
for (const y of [1.25,1.3]) {
  const visit={mission:"timi",line:2};
  const state=read({step:12,timi:true,pos:[-13.6,y,4.3],visit});
  assert.deepEqual(state.visit,y<1.3?visit:undefined);
}

for (const flank of [-1,1,0,2,"1",true,null,{},[1]]) {
  const save = atGuardian({id:1,hp:3,hearts:2,flank});
  assert.equal(read(save).fight.flank, undefined);
  assert.equal(read({...save,step:12}).fight.flank,
    [-1,1].includes(flank) ? flank : undefined);
}
