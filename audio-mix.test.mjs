import assert from "node:assert/strict";
import { levels, blendSeam, arenaImpact } from "./audio-mix.mjs";
const mix = (opts = {}) =>
  levels({
    step: 1,
    position: { x: -14, z: -3.3 },
    yaw: 0,
    settings: { theme: 60, ambient: 65, fx: 65 },
    ...opts,
  });
assert.ok(mix().washPan < 0 && mix({ yaw: Math.PI }).washPan > 0);
assert.equal(mix({ position: { x: 20, z: 4 } }).targets.wash, 0);
assert.equal(mix({ step: 9 }).targets.wash, 0);
assert.ok(mix({ step: 10 }).targets.wave > 0);
assert.ok(mix({ step: 11 }).targets.island > 0);
assert.ok(mix({ step: 12 }).targets.theme > 0);
assert.ok(mix({ talk: true }).targets.theme < mix().targets.theme);
for (const scene of [{}, { combat: true }, { spin: true }, { step: 9 }]) {
  const normal = mix(scene).targets;
  const menu = mix({ ...scene, menu: true }).targets;
  for (const track of Object.keys(normal))
    assert.ok(Math.abs(menu[track] - normal[track] * 0.65) < 1e-8);
}
assert.ok(mix({ spin: true }).targets.battle > 0);
assert.equal(mix({ spin: true }).washPan, 0);
assert.ok(mix({ spin: true }).wet > mix().wet);
for (const step of [0, 4, 9, 10, 11, 12]) {
  for (const combat of [true, false]) {
    assert.deepEqual(
      Object.values(mix({ step, combat, hidden: true }).targets),
      [0, 0, 0, 0, 0],
    );
    const { theme, island, battle } = mix({ step, combat }).targets;
    assert.equal([theme, island, battle].filter(Boolean).length, 1);
  }
}
const samples = [
  Float32Array.from({ length: 50 }, (_, i) => i / 100),
  Float32Array.from({ length: 50 }, (_, i) => -i / 100),
];
const offset = blendSeam(
  {
    sampleRate: 10,
    length: 50,
    numberOfChannels: 2,
    getChannelData: (c) => samples[c],
  },
  1,
);
assert.equal(offset, 1);
for (const ch of samples) assert.equal(ch.at(-1), ch[9]);

import { cues, stereoPan } from "./audio-mix.mjs";
assert.equal(cues.left[0], "foley");
assert.ok(cues.left[1] + cues.left[2] < cues.right[1]);
const origin = { x: 0, z: 0 },
  east = { x: 12, z: 0 };
assert.equal(stereoPan(origin, origin, 0), 0);
assert.ok(stereoPan(origin, east, 0) > 0.7);
assert.ok(stereoPan(origin, east, Math.PI) < -0.7);
assert.ok(Math.abs(stereoPan(origin, east, Math.PI / 2)) < 1e-6);
const drumRoom = mix({ spin: true, roll: Math.PI / 2 });
const hint = mix({ spin: true, cue: true, roll: -Math.PI / 2 });
assert.equal(drumRoom.washPan, 0.15);
assert.equal(hint.washPan, -0.15);
assert.ok(hint.targets.wash < drumRoom.targets.wash);
assert.equal(hint.alert, true);
assert.equal(hint.targets.battle, drumRoom.targets.battle * 0.68);
for (const extra of [
  { menu: true },
  { hidden: true },
  { talk: true },
  { settings: { theme: 60, ambient: 65, fx: 0 } },
]) {
  assert.deepEqual(
    mix({ spin: true, cue: true, ...extra }),
    mix({ spin: true, ...extra }),
  );
}
assert.equal(mix({ spin: true, cue: true, hidden: true }).targets.wash, 0);
const live = mix({ step: 12, studio: true, talk: true, combat: true });
assert.equal(live.targets.wash, 0);
assert.equal(live.targets.battle, 0);
assert.equal(live.targets.theme, mix({ step: 12, talk: true }).targets.theme);
assert.ok(live.wet < mix().wet);
assert.ok(
  mix({ talk: true, speaking: true }).targets.theme <
    mix({ talk: true }).targets.theme,
);
const scene = { combat: true, settings: { theme: 60, ambient: 65, fx: 85 } };
const charge = mix({ ...scene, incoming: true });
assert.equal(charge.alert, true);
assert.equal(charge.targets.battle, mix(scene).targets.battle * 0.74);
assert.equal(charge.targets.wash, mix(scene).targets.wash * 0.5);
for (const extra of [
  { menu: true },
  { talk: true },
  { combat: false },
  { settings: { ...scene.settings, fx: 0 } },
]) {
  const base = { ...scene, ...extra };
  assert.deepEqual(mix({ ...base, incoming: true }), mix(base));
}

// Sur l’île, les vagues suivent le bord de mer, même après un demi-tour.
for (const step of [9, 10]) {
  for (let x = -23; x <= 23; x++) {
    for (let z = -23; z <= 23; z++) {
      const point = { step, position: { x, z } };
      const first = mix(point);
      const second = mix({ ...point, yaw: Math.PI });
      assert.ok(Math.abs(first.wavePan) <= 0.421);
      assert.ok(Math.abs(first.wavePan + second.wavePan) < 1e-8);
      assert.equal(first.targets.wave, second.targets.wave);
    }
  }
}
assert.equal(mix({ step: 10, position: { x: 23, z: 0 } }).wavePan, 0.42);
assert.equal(mix({ step: 9, talk: true }).wavePan, 0);
assert.equal(mix({ step: 12 }).wavePan, 0);

const preview = mix({ menu: true, speaking: true });
assert.equal(
  preview.targets.theme,
  mix({ talk: true, speaking: true }).targets.theme,
);
assert.ok(preview.targets.wash < mix({ menu: true }).targets.wash);

const low = mix().targets;
for (const flight of [0, 0.5, 1]) {
  const high = mix({ flight }).targets;
  assert.ok(Math.abs(high.wash - low.wash * (1 - 0.58 * flight)) < 1e-8);
  assert.equal(high.theme, low.theme);
}
assert.deepEqual(mix({ flight: 1, spin: true }), mix({ spin: true }));
assert.deepEqual(mix({ flight: 1, step: 9 }), mix({ step: 9 }));

for (const speaking of [false, true]) {
  const talk = { step: 2, talk: true, speaking };
  const wide = mix(talk), close = mix({ ...talk, closeUp: true });
  assert.equal(close.targets.wash, wide.targets.wash * 0.32);
  assert.equal(close.targets.theme, wide.targets.theme);
  assert.equal(close.washTreble, -14);
}
assert.equal(mix({ flight: 0.5 }).washTreble, -4);
assert.equal(mix({ flight: 1 }).washTreble, -8);
assert.equal(mix({ flight: 1, combat: true }).washTreble, 0);
assert.deepEqual(mix({ closeUp: true }), mix());

const outdoors = { position: { x: 18, z: -16 } };
for (let n = 0; n <= 40; n++) {
  const edge = 7 + n / 10;
  const expected = 0.145 - 0.075 * n / 40;
  for (const [x, z] of [[edge, -16], [18, -edge], [edge, -edge]]) {
    const levels = mix({ position: { x, z } });
    assert.ok(Math.abs(levels.wet - expected) < 1e-8);
    assert.equal(levels.targets.theme, mix().targets.theme);
  }
}
for (const scene of [{ studio: true }, { spin: true }, { step: 9 }])
  assert.equal(mix({ ...outdoors, ...scene }).wet, mix(scene).wet);
assert.ok(cues.clog[3] < cues.button[3]);
const message = { step: 12, talk: true, voicemail: true };
assert.ok(mix(message).targets.wave > 0);
assert.equal(mix(message).targets.theme, mix({ step: 12, talk: true }).targets.theme);
assert.equal(mix(message).wavePan, 0);
assert.equal(mix(message).waveTreble,-12);
assert.equal(mix({...message,voicemail:false}).waveTreble,0);
assert.equal(mix({...message,step:10}).waveTreble,0);
for (const change of [{ hidden: true }, { talk: false }, { studio: true }, { combat: true }])
  assert.equal(mix({ ...message, ...change }).targets.wave, 0);
assert.ok(mix({ ...message, speaking: true }).targets.wave < mix(message).targets.wave);

// Un tour sur place change le timbre de la machine, sans effet sur les niveaux.
const back = { yaw: -Math.PI / 2 };
assert.equal(mix(back).washTreble, -6);
assert.equal(mix({ yaw: Math.PI / 2 }).washTreble, 0);
assert.equal(mix({ ...back, spin: true }).washTreble, 0);
assert.equal(mix({ ...back, studio: true }).washTreble, 0);
assert.equal(mix({ ...back, talk: true, closeUp: true }).washTreble, -14);
assert.equal(mix({ ...back, flight: 1 }).washTreble, -8);
let previous = mix();
for (let i = 1; i <= 360; i++) {
  const next = mix({ yaw: i * Math.PI / 180 });
  assert.deepEqual(next.targets, previous.targets);
  assert.ok(Math.abs(next.washTreble - previous.washTreble) < 0.11);
  previous = next;
}

for (const reunion of ["micheline", "berte"]) {
  const replay = { step: 12, talk: true, reunion };
  const shot = mix(replay);
  assert.deepEqual(shot, mix({ ...replay, step: 11, position: {x:0,z:15} }));
  assert.ok(shot.targets.island > 0);
  assert.equal(shot.targets.theme + shot.targets.wash, 0);
  assert.equal(shot.targets.wave > 0, reunion === "berte");
  const speech = mix({...replay,speaking:true});
  assert.ok(speech.targets.island < shot.targets.island);
  if (reunion === "berte") assert.ok(speech.targets.wave < shot.targets.wave);
  assert.ok(Object.values(mix({...replay,hidden:true}).targets).every(v=>v===0));
  assert.equal(mix({...replay,talk:false}).targets.island,0);
}

const taxi = {step:10,talk:true};
const seaplane = mix(taxi).targets;
for (const wakeAngle of [-Math.PI/2,-.55,.47]) {
  for (const airborne of [0,.25,.5,.75,1]) {
    const view = mix({...taxi,wakeAngle,airborne});
    assert.deepEqual(view.targets,mix({...taxi,airborne}).targets);
    assert.equal(view.waveTreble,-8*airborne);
    assert.ok(Math.abs(view.wavePan-.34*Math.cos(wakeAngle)*(1-airborne))<1e-8);
    if(wakeAngle===-Math.PI/2 || airborne===1) assert.ok(Math.abs(view.wavePan)<1e-8);
  }
}
assert.deepEqual(mix({...taxi,talk:false,wakeAngle:.4}),mix({...taxi,talk:false}));
let surf = seaplane.wave;
for (let i=1;i<=100;i++) {
  const airborne = i/100;
  const t = mix({...taxi,airborne}).targets;
  assert.ok(t.wave < surf && t.wave > 0);
  assert.equal(t.island,seaplane.island);
  assert.equal(mix({...taxi,airborne,hidden:true}).targets.wave,0);
  assert.equal(mix({...taxi,airborne:0,talk:false}).targets.wave,mix({...taxi,airborne,talk:false}).targets.wave);
  surf=t.wave;
}

import { stitchCue } from "./audio-mix.mjs";
for(const motif of ["RRB","BRBRR","RBBRRBR"]){
  let lastPan=-1;
  for(let i=0;i<motif.length;i++){
    const [name,pan,volume,end]=stitchCue(motif,i,motif[i]);
    assert.equal(name,motif[i]==="R"?"loop":"petal");
    assert.ok(pan>lastPan && pan===end && volume<=.4);
    assert.equal(pan,-stitchCue(motif,motif.length-1-i,"R")[1]||0);
    const wrong=stitchCue(motif,i,motif[i]==="R"?"B":"R");
    assert.equal(wrong[0],"unravel");
    assert.equal(wrong[3],0);
    lastPan=pan;
  }
}

import { pairCue } from "./audio-mix.mjs";
const deck = [0, 1, 2, 2, 1, 0];
for (const a of deck.keys()) {
  const single = pairCue(deck, [a]);
  assert.equal(single[0], ["petal", "wings", "beacon"][deck[a]]);
  assert.equal(single[1], single[3]);
  assert.ok(Math.abs(single[1]) < .75);
  for (const b of deck.keys()) {
    if (a === b) continue;
    const pair = pairCue(deck, [a,b]);
    const other = pairCue(deck, [b]);
    if (deck[a] !== deck[b]) assert.deepEqual(pair, other);
    else assert.deepEqual(pair, ["ring", single[1], .55, other[1]]);
  }
}

for (const shellPan of [-.34,0,.33]) {
  const scene = {step:12,talk:true,reunion:"shell",shellPan};
  const shot = mix(scene);
  assert.equal(shot.wavePan,shellPan);
  assert.ok(shot.targets.wave>0 && shot.targets.wash===0);
  assert.equal(mix({...scene,hidden:true}).targets.wave,0);
  assert.ok(mix({...scene,speaking:true}).targets.wave < shot.targets.wave);
}

for(const drumPan of [-.54,0,.54]) {
  const scene = {step:3,position:{x:-18,z:1},talk:true,closeUp:true,drumPan};
  const shot=mix(scene);
  assert.equal(shot.washPan,drumPan);
  assert.equal(shot.washTreble,-14);
  assert.ok(shot.targets.wash>0);
  assert.ok(mix({...scene,speaking:true}).targets.wash < shot.targets.wash);
  assert.equal(mix({...scene,hidden:true}).targets.wash,0);
}

// Le câlin atténue la piste en cours sans réintroduire la machine ni le ressac.
for (const step of [3, 11, 12]) {
  const room = { step, talk: true, studio: true };
  const bedtime = { ...room, bedtime: true };
  const track = step === 11 ? "island" : "theme";
  const quiet = mix(bedtime).targets;
  assert.equal(quiet[track], mix(room).targets[track] * .68);
  assert.equal(quiet.wash + quiet.wave + quiet.battle, 0);
  assert.ok(mix({...bedtime, speaking:true}).targets[track] < quiet[track]);
  assert.equal(mix({...bedtime, hidden:true}).targets[track], 0);
}

const sunset = {step:12,studio:true,talk:true,sunsetPhoto:true};
const coast = mix(sunset);
const shellView = {step:12,studio:true,talk:true};
for (const yaw of [-Math.PI, -Math.PI/2, 0, Math.PI/2, Math.PI, 4*Math.PI]) {
  const scene = {...shellView,shellYaw:yaw};
  const turned = mix(scene);
  assert.equal(turned.targets.island,coast.targets.island);
  assert.equal(turned.targets.wash,0);
  assert.equal(turned.waveTreble,4*(Math.cos(yaw)-1));
  assert.ok(Math.abs(turned.wavePan + mix({...scene,shellYaw:-yaw}).wavePan)<1e-10);
  assert.ok(Math.abs(turned.wavePan)<=.32);
  assert.ok(turned.targets.wave>=.60*coast.targets.wave && turned.targets.wave<=coast.targets.wave);
  assert.ok(mix({...scene,speaking:true}).targets.wave<turned.targets.wave);
  assert.equal(mix({...scene,hidden:true}).targets.wave,0);
}
assert.ok(mix({...shellView,shellYaw:Math.PI}).targets.wave<coast.targets.wave);
assert.deepEqual(mix({...shellView,shellYaw:NaN}),mix(shellView));
assert.ok(coast.targets.wave > 0 && coast.targets.island > 0);
assert.equal(coast.targets.wash,0);
assert.equal(coast.targets.theme,0);
assert.equal(coast.wavePan,0);
assert.ok(mix({...sunset,speaking:true}).targets.wave < coast.targets.wave);
assert.equal(mix({...sunset,settings:{ambient:0,theme:60,fx:80}}).targets.wave,0);
assert.equal(mix({...sunset,hidden:true}).targets.island,0);
assert.equal(mix({...sunset,hidden:true}).targets.wave,0);
assert.equal(mix({...sunset,studio:false}).targets.island,0);

// Un choc frontal ne favorise aucune oreille. Un effleurement garde le
// même côté et réduit seulement le gain.
for (const yaw of [0, Math.PI / 2, Math.PI, -Math.PI / 3]) {
  const dx = Math.cos(yaw), dz = -Math.sin(yaw);
  const [, side, stop] = arenaImpact(dx, dz, yaw, 0);
  const [, same, brush] = arenaImpact(dx, dz, yaw, 0.8);
  assert.ok(side > 0.6 && same === side && stop > brush && brush > 0);
  assert.ok(Math.abs(arenaImpact(-dz, dx, yaw, 0)[1]) < 1e-8);
}

// Le même souvenir conserve son décor sonore depuis chaque chapitre.
const proof = { talk: true, proofZoom: 0 };
const wideProof = mix(proof);
assert.ok(wideProof.targets.wash > 0);
for (const step of [5, 6, 9, 10, 11, 12]) {
  const replay = { ...proof, step, position: { x: 27, z: -19 }, yaw: 1.6, combat: true };
  assert.deepEqual(mix(replay), wideProof);
  let last = wideProof;
  for (const proofZoom of [0.25, 0.5, 0.75, 1]) {
    const shot = mix({ ...replay, proofZoom });
    assert.ok(shot.targets.wash > 0 && shot.targets.wash < last.targets.wash);
    assert.ok(shot.washTreble < last.washTreble);
    assert.equal(shot.targets.theme, last.targets.theme);
    assert.equal(shot.targets.wave + shot.targets.battle + shot.targets.island, 0);
    last = shot;
  }
  assert.ok(mix({ ...replay, speaking: true }).targets.wash < wideProof.targets.wash);
  assert.equal(mix({ ...replay, hidden: true }).targets.wash, 0);
}

import { shellCue } from "./audio-mix.mjs";
for (const done of [false,true]) {
  for (const yaw of [0,Math.PI/2,Math.PI,-Math.PI/2]) {
    const from={x:2,z:4};
    for (const sign of [-1,1]) {
      const to={x:2+sign*Math.cos(yaw),z:4-sign*Math.sin(yaw)};
      const [name,start,level,end]=shellCue(from,to,yaw,done);
      assert.equal(name,done?"treasure":"ring");
      assert.ok(Math.abs(start-sign*.5)<1e-9 && end===0 && level>0);
    }
    assert.ok(Math.abs(shellCue(from,from,yaw,done)[1])<1e-9);
  }
}
assert.ok(cues.treasure[2]>cues.ring[2]);

import { cartCue } from "./audio-mix.mjs";
for(const hz of [20,30,60,90,120]){
  const played=[];
  for(let i=0;i<2*hz;i++){
    const cue=cartCue(i/hz,(i+1)/hz);
    if(cue)played.push(cue[0]);
  }
  assert.deepEqual(played,["swish","bump"]);
}
assert.equal(cartCue(1.5,1.55),null);

// Le même plateau de Timi est accessible en pause, après une défaite
// et avant de restaurer le gardien. Les trois entrées doivent sonner pareil.
const tutorial = mix({menu:true,lesson:true});
assert.ok(tutorial.targets.battle > 0 && tutorial.targets.battle < mix({menu:true,combat:true}).targets.battle);
for (const combat of [false,true]) {
  const options = {menu:true,lesson:true,combat,incoming:true,position:{x:-18,z:-3}};
  assert.deepEqual(mix(options),tutorial);
  assert.equal(tutorial.targets.theme + tutorial.targets.island + tutorial.targets.wash + tutorial.targets.wave,0);
  assert.equal(tutorial.alert,false);
  assert.equal(mix({...options,hidden:true}).targets.battle,0);
  assert.equal(mix({...options,settings:{theme:0,ambient:100,fx:100}}).targets.battle,0);
  assert.ok(mix({...options,speaking:true}).targets.battle < tutorial.targets.battle);
}

// Le flash reste dans la buanderie, indépendamment de l’angle du joueur.
const report = {step:3,talk:true,studio:true,laundryReport:"signoff"};
const answer = {...report,laundryReport:"retort"};
const introWash=mix(report), replyWash=mix(answer);
assert.ok(introWash.targets.wash > replyWash.targets.wash && replyWash.targets.wash > 0);
assert.equal(introWash.targets.theme,replyWash.targets.theme);
assert.ok(replyWash.washPan < introWash.washPan && introWash.washPan < 0);
assert.ok(replyWash.washTreble < introWash.washTreble);
assert.equal(replyWash.wet,.095);
for (const scene of [report,answer]) {
  assert.equal(mix({...scene, yaw:2,position:null}).washPan,mix(scene).washPan);
  assert.ok(mix({...scene,speaking:true}).targets.wash < mix(scene).targets.wash);
  for (const override of [{hidden:true},{settings:{ambient:0,theme:90,fx:80}},
       {menu:true},{talk:false},{step:0},{combat:true},{spin:true},{laundryReport:null}])
    assert.equal(mix({...scene,...override}).targets.wash,0);
}

// La carte ne colore ni la musique ni les scènes suivantes.
for (const speaking of [true, false]) {
  const card = { step: 9, talk: true, position: null, speaking };
  const front = mix(card);
  const back = mix({...card, readingCard: true});
  assert.ok(back.targets.wave > 0 && back.targets.wave < front.targets.wave);
  assert.equal(back.waveTreble, -6);
  assert.equal(back.targets.island, front.targets.island);
  assert.equal(back.wavePan, 0);
  assert.equal(mix({...card, readingCard: true, hidden: true}).targets.wave, 0);
}
assert.deepEqual(mix({readingCard: true, talk: true}), mix({talk: true}));
assert.deepEqual(mix({readingCard: true, step: 9}), mix({step: 9}));

// Même mise en scène en campagne, en relecture et pendant une pause.
for (const step of [8,9,10,12]) {
  const call = {step,talk:true,combat:step===12};
  const scene = phoneScene => mix({...call,phoneScene});
  const receiver=scene("receiver"), lagoon=scene("lagoon");
  const reply=scene("reply"), closet=scene("closet");
  assert.ok(receiver.targets.wave>0 && receiver.targets.wave<reply.targets.wave);
  assert.ok(reply.targets.wave<lagoon.targets.wave);
  assert.equal(closet.targets.wave,0);
  assert.equal(lagoon.waveTreble,0);
  assert.equal(lagoon.wavePan,0);
  assert.ok(lagoon.targets.island>0);
  for (const shot of [receiver,reply]) {
    assert.ok(shot.wavePan<0 && shot.waveTreble<0 && shot.targets.theme>0);
    assert.equal(shot.targets.island,0);
  }
  for (const shot of [receiver,lagoon,reply,closet])
    assert.equal(shot.targets.wash+shot.targets.battle,0);
  assert.equal(mix({...call,phoneScene:"reply",hidden:true}).targets.wave,0);
  assert.equal(mix({...call,phoneScene:"receiver",settings:{theme:60,ambient:0,fx:65}}).targets.wave,0);
}
