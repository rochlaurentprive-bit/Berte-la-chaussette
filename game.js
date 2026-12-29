import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import {
  mergeGeometries,
  mergeVertices,
} from "three/examples/jsm/utils/BufferGeometryUtils.js";
const $ = (s) => document.getElementById(s),
  pi = Math.PI,
  tau = pi * 2,
  V = T.Vector3,
  clamp = T.MathUtils.clamp;
let scene,
  cam,
  r,
  hero,
  P,
  world,
  ocean,
  sky,
  sun,
  halo,
  shadow,
  twinShadow,
  thread,
  marker,
  companion,
  shield,
  loop,
  particles,
  angle = 0,
  pitch = 0.38,
  time = 0,
  vy = 0,
  jumps = 0,
  climbCuePlayed = false,
  jumpBuffer = 0,
  health = 5,
  inv = 0,
  attack = 0,
  spell = 0,
  dash = 0,
  dashStopped = false,
  focus = null,
  region = "",
  pad = null,
  touch = navigator.maxTouchPoints > 0,
  mode = "home",
  lastPad = false;
let props = [],
  floor = [],
  actors = [],
  foes = [],
  stars = [],
  shots = [],
  spark = [],
  sparkleMesh,
  items = [],
  bubbles,
  stageBoss = null;
import {
  readOptions,
  loadGame,
  storeGame,
  eraseGame,
  storeOptions,
  defaults,
  assignable,
} from "./storage.mjs";
let storage;
function connectStorage() {
  if (storage !== undefined) return;
  try {
    storage = window.localStorage;
  } catch {}
}
connectStorage();
let loadReport = {};
let s = loadGame(storage, loadReport),
  cfg = readOptions(storage);
function applyTouchLayout() {
  document.documentElement.classList.toggle("stickRight", cfg.stickRight);
}
applyTouchLayout();
let saveStatus = { progress: true, settings: true };
let pendingCheckpoint = null;
const pendingSettings = new Set();
// Un refus d’écriture peut intervenir en pleine marche, sans panneau ouvert.
// Signaler le risque sur Pause sans empiéter sur le trajet ou les commandes.
function refreshSaveBadge() {
  const button = $("pause");
  const issue = saveStatus.conflict ? "Partie modifiée ailleurs"
    : !saveStatus.progress ? "Progression non enregistrée"
    : loadReport.pendingBackup ? "Copie de secours en attente"
    : !saveStatus.settings ? "Réglages non enregistrés" : "";
  const kind = issue ? (saveStatus.progress ? "partial" : "risk") : "";
  if ((button.dataset.save || "") === kind && (button.title || "") === issue) return;
  if (issue) {
    button.dataset.save = kind;
    button.title = issue;
  } else {
    delete button.dataset.save;
    button.removeAttribute("title");
  }
  button.setAttribute("aria-label", issue ? "Pause · " + issue : "Pause");
  $("saveNotice").textContent = issue;
}
function persistSettings(field) {
  if (field) pendingSettings.add(field);
  connectStorage();
  saveStatus.settings = storeOptions(storage, cfg, pendingSettings);
  if (saveStatus.settings) pendingSettings.clear();
  refreshSaveBadge();
}
function save() {
  if (
    s.detour &&
    (s.detour.step !== s.step ||
      s.ride ||
      s.fight ||
      s.spin ||
      (shortcut && shortcut.target !== objective()))
  ) {
    delete s.detour;
    shortcut = null;
  }
  // Les réglages sont écrits dès leur modification. Seul un échec demande
  // un nouvel essai, sinon une pause écraserait les réglages d’une autre fenêtre.
  writeCheckpoint(s);
}
function writeCheckpoint(state) {
  connectStorage();
  const settings = saveStatus.settings;
  saveStatus = storeGame(storage, state, undefined, loadReport);
  // Conserver uniquement l’état demandé. Une animation, un défi ou la lecture
  // du carnet peuvent déjà avoir modifié la scène au moment de la veille.
  pendingCheckpoint = null;
  if (!saveStatus.conflict && (!saveStatus.progress || loadReport.pendingBackup)) {
    try {
      pendingCheckpoint = { report: loadReport, state: JSON.parse(JSON.stringify(state)) };
    } catch {
      // Un état non sérialisable reste signalé comme non enregistré.
    }
  }
  if (!settings) persistSettings();
  else refreshSaveBadge();
}
function retryPendingSave() {
  // Les défis temporaires ne remplacent jamais le point de départ.
  // En cas de fermeture, celui-ci peut encore attendre une écriture.
  if (mode === "play" && !duel && !drum?.race) return;
  // La croix ne doit pas écrire à chaque déplacement. À la suspension,
  // conserver la carte visée sans retourner de carte ni ajouter de coup.
  if (!saveStatus.conflict && alarmChanged()) {
    storeAlarm();
  } else if (!saveStatus.conflict && pairRound && s.pairs && pairRound.column !== s.pairs.column) {
    s.pairs.column = pairRound.column;
    writeCheckpoint(s);
  } else if (!saveStatus.conflict && pendingCheckpoint?.report === loadReport) {
    writeCheckpoint(pendingCheckpoint.state);
  } else if (!saveStatus.settings) {
    persistSettings();
  } else return;
  if (mode === "play") return;
  if (mode === "menu" && $("panel").querySelector("[data-home-save]"))
    return homeSavePanel();
  voiceNotice?.();
  pairRound?.status();
  stitchStatus?.();
  const notice = $("panel").querySelector("[data-pending-progress]");
  if (notice && (focus?.lines || s.visit || watchingFlight || s.tag || s.enquiry)) dialogueSpace = 0;
  if (notice && joseSpeaking) joseScene.width = 0;
  if (notice && cartPart) cartScene.width = 0;
  if (notice && onAir) studio.width = 0;
  if (notice && interviewing) (portraitPart ? portraitStudio : morning).width = 0;
  if (notice && inspectingShell) shellGallery.width = 0;
  if (notice && saveStatus.progress) {
    notice.remove();
    if (photoSession) photoSet.width = 0;
    if (viewingCard) postcardSet.width = 0;
    if (insideWasher) portholeScene.width = 0;
    if (washPanel) washScene.width = 0;
    if (reunionPart) reunionScene.width = 0;
    if (teddyPart) teddyStudio.width = 0;
    if (witnessPart) witnessScene.width = 0;
  } else if (notice && saveStatus.conflict) {
    notice.textContent = "Partie modifiée ailleurs.";
  }
  // Rafraîchir le bilan sans rejouer la scène ni déplacer la sélection.
  const warning = $("panel").querySelector("[data-save-warning]");
  if (!warning) return;
  const message = saveWarning();
  if (advising) adviceRoom.width = 0;
  if (message) warning.outerHTML = message;
  else warning.remove();
  if (!message || saveStatus.conflict) {
    const retry = $("panel").querySelector("[data-save-retry]");
    if (retry === document.activeElement) $("panel").querySelector("button:not([data-save-retry])")?.focus();
    retry?.remove();
  }
}
// Enregistrer la position avec la récompense, même si un dialogue suit aussitôt.
function rememberPosition() {
  const location = s.beachTrip ?? s;
  location.pos = P.toArray();
  if (
    !duel &&
    stageBoss &&
    health > 0 &&
    stageBoss.hp > 0 &&
    dist(stageBoss.x, stageBoss.z) <= encounterRange
  ) {
    s.fight = { id: stageBoss.id, hp: stageBoss.hp, hearts: health };
    if (s.step === 12 && buddy.visible) s.fight.flank = twinSide(buddy.position);
    // Les tirs en vol disparaissent à la reprise. Le deuxième renvoi a
    // déjà assuré les dégâts, même si les peluches sont encore en chemin.
    if (stageBoss.id === 4 && doubleReturnInFlight())
      s.fight.hp = afterDoubleReturn(stageBoss.hp);
    if (spell > 0) Object.assign(s.fight, { spell, recharge });
    if (inv > 0) s.fight.inv = inv;
    if (attack > 0) s.fight.attack = attack;
    if (dash > 0) s.fight.dash = dash;
    if (foamStrike) s.fight.foam = true;
    if (stageBoss.id === 1 && stageBoss.timer > guardians[1].period)
      s.fight.jammed = stageBoss.timer;
    else if (stageBoss.timer > reactionTime)
      s.fight.cooldown = stageBoss.timer;
    if (stageBoss.id >= 2 && stageBoss.turn % 2) s.fight.phase = 1;
  } else delete s.fight;
  location.view = { yaw: angle % tau, pitch };
  if (P.y > ground(P.x, P.z) || vy > 0) location.flight = { vy, jumps };
  else delete location.flight;
}
function saveCheckpoint() {
  if (duel || drum?.race) return;
  if (drum && s.spin) {
    const { t, x, y, target } = drum;
    s.spin.motion = { t, x, y, vy, jumps, target };
  } else if (riding && riding.id != null) {
    s.ride = { id: riding.id, t: riding.t };
    if (riding.t === 0) s.ride.attached = true;
    delete s.flight;
    if (riding.manual) s.ride.manual = true;
    if (buddy.visible && riding.t < boardingEnd)
      s.ride.twin = riding.twin.toArray();
    s.view = { yaw: angle % tau, pitch };
  } else if (P && !riding && !drum) {
    delete s.ride;
    rememberPosition();
  }
  save();
}
function saveConflict(proceed = play) {
  panel(
    "Partie modifiée",
    "<p>Une autre fenêtre a modifié ou effacé la partie. Tes progrès dans cette fenêtre ne seront pas enregistrés. Recharger abandonne ces progrès.</p>",
    [
      ["Continuer sans enregistrer", proceed],
      ["Recharger la partie", () => location.reload()],
    ],
    proceed,
  );
}
function returnHome() {
  save();
  if (!saveWarning()) return location.reload();
  homeSavePanel();
}
// Une réparation automatique pendant la veille ne doit pas fermer la partie.
// Garder la décision de quitter au joueur et préciser ce qui manque encore.
function homeSavePanel() {
  if (saveStatus.conflict) return saveConflict();
  const backup = !!loadReport.pendingBackup;
  const complete = saveStatus.progress && saveStatus.settings && !backup;
  const title = !saveStatus.progress ? "Sauvegarde impossible"
    : backup ? "Copie de secours en attente"
    : !saveStatus.settings ? "Réglages non enregistrés" : "Partie enregistrée";
  const detail = !saveStatus.progress
    ? "Revenir à l’accueil fera perdre les progrès non enregistrés. Libère de l’espace puis réessaie."
    : complete ? "La partie et les réglages sont enregistrés."
    : (backup ? "La partie principale est enregistrée." : "La partie est enregistrée.") +
      (backup ? " La copie de secours n’a pas pu être actualisée." : "") +
      (saveStatus.settings ? "" : " Les derniers réglages seront perdus en quittant.");
  panel(
    title,
    '<p data-home-save role="status">' + detail + "</p>",
    [
      ["Reprendre", play],
      ...(complete ? [["Accueil", returnHome]] : [
        ["Réessayer", returnHome],
        [!saveStatus.progress ? "Quitter sans sauvegarder" : "Quitter quand même", () => location.reload()],
      ]),
    ],
    play,
  );
}
import { levels, blendSeam, playCue, stereoPan, stitchCue, pairCue, shellCue, cartCue, hopCue, arenaImpact } from "./audio-mix.mjs";
import { narration } from "./narration.mjs";
const narrator = narration(window, mix);
let ac,
  wet,
  washerPan,
  washerFilter,
  shorePan,
  shoreFilter,
  buf = {},
  tracks = {},
  master,
  space;
let sleeping = false;
let audioUnavailable = false;
function audioStart() {
  if (audioUnavailable || sleeping || document.hidden) return;
  try {
    openAudio();
  } catch {
    audioUnavailable = true;
    ac?.close?.()?.catch?.(() => {});
    ac = null;
  }
}
function openAudio() {
  if (!ac) {
    ac = new AudioContext();
    master = ac.createDynamicsCompressor();
    master.threshold.value = -12;
    master.ratio.value = 5;
    master.connect(ac.destination);
    space = ac.createConvolver();
    let ir = ac.createBuffer(2, ac.sampleRate * 1.1, ac.sampleRate);
    for (let channel = 0; channel < 2; channel++) {
      let samples = ir.getChannelData(channel);
      for (let i = 0; i < samples.length; i++)
        samples[i] = (Math.random() * 2 - 1) * (1 - i / samples.length) ** 3;
    }
    space.buffer = ir;
    wet = ac.createGain();
    wet.gain.value = 0.18;
    space.connect(wet).connect(master);
    for (let [k, u] of Object.entries(sounds))
      fetch(u)
        .then((v) => v.arrayBuffer())
        .then((a) => ac.decodeAudioData(a))
        .then((b) => {
          buf[k] = b;
          if (["theme", "battle", "island", "wash", "wave"].includes(k)) {
            const g = ac.createGain();
            g.gain.value = 0;
            if (k === "wash" || k === "wave") g.startAt = blendSeam(b);
            if (k === "wash") {
              washerPan = ac.createStereoPanner();
              washerFilter = ac.createBiquadFilter();
              washerFilter.type = "highshelf";
              washerFilter.frequency.value = 1500;
              g.connect(washerFilter).connect(washerPan).connect(master);
            } else if (k === "wave") {
              shorePan = ac.createStereoPanner();
              shoreFilter = ac.createBiquadFilter();
              shoreFilter.type = "highshelf";
              shoreFilter.frequency.value = 2200;
              g.connect(shoreFilter).connect(shorePan).connect(master);
            } else g.connect(master);
            tracks[k] = g;
          }
        })
        .catch(() => {
          /* Une piste absente ne bloque pas les autres. */
        });
  }
  ac.resume().catch(() => {});
}
function sound(k, pan = 0, volume = 1, endPan = pan) {
  if (!ac || document.hidden) return;
  playCue(
    ac,
    buf,
    master,
    space,
    k,
    pan,
    (volume * cfg.fx) / 65,
    0.96 + Math.random() * 0.08,
    endPan,
  );
}
function mix() {
  if (!ac) return;
  const {
    targets,
    washPan,
    washTreble,
    waveTreble,
    wavePan,
    wet: room,
    alert: incomingCue,
  } = levels({
    // La relecture doit retrouver le même décor sonore depuis tout le placard.
    reunion: reunionPart,
    readingCard: viewingCard && !!postcardSet?.sheet?.visible,
    proofZoom: watchingProof ? proofFocus(proofScene) : null,
    sunsetPhoto: photoSession?.index === 3,
    shellYaw: inspectingShell ? shellGallery.yaw : null,
    shellPan: reunionPart === "shell" ? reunionScene.inHand.position.x * .52 : null,
    step: watchingFlight || s.beachTrip ? 10 : viewingCard ? 9 : s.step,
    position: watchingFlight ? boardingSound : viewingCard ? null : P,
    yaw: railYaw(),
    combat: !!stageBoss,
    lesson: !!lesson,
    incoming: !!pendingVolley || waveCueActive || parryCueActive || healCueActive,
    spin: !!drum,
    roll: drum?.roller?.rotation.z ?? 0,
    flight: riding ? railBlend() : 0,
    wakeAngle: watchingFlight ? flightBearing() : null,
    airborne: watchingFlight ? climbRatio(time - departureTime) : 0,
    cue: drum && drum.quietFor > 0,
    studio: joseSpeaking || !!cartPart || inspectingShell || advising || !!photoSession || !!alarmRound || (onAir && !voicemail) || interviewing || !!witnessPart || sewing || showingBow || fitting || !!pairRound || !!teddyPart,
    laundryReport: interviewing ? s.enquiry : null,
    bedtime: teddyPart === "thanks",
    speaking: narrator.speaking,
    closeUp: comparingThread || insideWasher || washPanel,
    drumPan: insideWasher ? Math.sin(s.pocket*tau/3 - portholeScene.wheel.rotation.z)*.54 : null,
    voicemail,
    phoneScene,
    talk: mode === "talk",
    menu: mode === "menu",
    hidden: document.hidden,
    settings: cfg,
  });
  const now = ac.currentTime;
  if (washerFilter && washerFilter.last !== washTreble) {
    washerFilter.gain.setTargetAtTime(washTreble, now, 0.105);
    washerFilter.last = washTreble;
  }
  if (shoreFilter && (Math.abs((shoreFilter.last ?? 0) - waveTreble) > .05 ||
      (waveTreble === 0 && shoreFilter.last))) {
    shoreFilter.gain.setTargetAtTime(waveTreble, now, .115);
    shoreFilter.last = waveTreble;
  }
  if (Math.abs((wet.last ?? 2) - room) > 0.001) {
    wet.gain.setTargetAtTime(room, now, 0.16);
    wet.last = room;
  }
  if (
    washerPan &&
    targets.wash &&
    Math.abs((washerPan.last ?? 2) - washPan) > 0.01
  ) {
    washerPan.pan.setTargetAtTime(washPan, now, 0.075);
    washerPan.last = washPan;
  }
  if (
    shorePan &&
    targets.wave &&
    Math.abs((shorePan.last ?? 2) - wavePan) > 0.005
  ) {
    shorePan.pan.setTargetAtTime(wavePan, now, 0.22);
    shorePan.last = wavePan;
  }
  for (const [key, g] of Object.entries(tracks)) {
    const level = targets[key];
    if (level > 0 && !g.source) {
      const n = ac.createBufferSource();
      n.buffer = buf[key];
      n.loop = true;
      n.loopStart = g.startAt || 0;
      n.connect(g);
      n.start(0, g.offset || 0);
      g.source = n;
      g.started = now;
    }
    if (level !== g.last) {
      g.gain.setTargetAtTime(
        level,
        now,
        document.hidden
          ? 0.04
          : narrator.speaking && level < g.last
            ? 0.035
            : incomingCue && level < g.last
              ? 0.045
              : mode === "talk"
                ? 0.12
                : 0.28,
      );
      g.last = level;
    }
    // Garder la position musicale durant les brèves interruptions.
    if (!level && g.source && g.gain.value < 0.001) {
      const elapsed = (g.offset || 0) + now - g.started;
      const start = g.startAt || 0;
      g.offset =
        elapsed < buf[key].duration
          ? elapsed
          : start + ((elapsed - start) % (buf[key].duration - start));
      g.source.stop();
      g.source.disconnect();
      g.source = null;
    }
  }
}
let drillTap = null;
function invalidateStillScenes() {
  drillTap = null;
  if(photoSession)photoSet.width=0;
  if (alarmRound) alarmRound.dirty = true;
  if (advising) adviceRoom.width = 0;
  if (fitting) fittingRoom.width = 0;
  if (inspectingShell) shellGallery.width = 0;
  if (onAir) studio.width = 0;
  if (interviewing && !portraitPart) morning.width = 0;
  if (reviewingTag) tagStudio.width = 0;
  if (cartPart) cartScene.width = 0;
  if (joseSpeaking) joseScene.width = 0;
  if (reunionPart) reunionScene.width = 0;
  if (viewingCard) postcardSet.width = 0;
  if (watchingProof) proofScene.width = 0;
  if (lesson) lesson.dirty = true;
  noteGesture = null;
  if (insideWasher) portholeScene.width = 0;
  if (washPanel) washScene.width = 0;
  if (teddyPart) teddyStudio.width = 0;
  if (witnessPart) witnessScene.width = 0;
  if (sewing) sewingRoom.still = false;
  if (portraitPart) portraitStudio.width = 0;
  if (pairRound) pairRound.still = false;
  if (studioPress?.turn) cancelDisplayTurn(studioPress.turn);
  studioPress = null;
}
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    invalidateStillScenes();
    retryPendingSave();
    narrator.sleep();
  }
  else if (!sleeping) {
    retryPendingSave();
    narrator.wake();
  }
  if (document.hidden && mode === "play") pause();
  mix();
});
const ink = 0x291832,
  cream = 0xffecc4,
  pink = 0xf84a87,
  gold = 0xffb232,
  wood = 0xb56643,
  teal = 0x3caca8;
let mats = {},
  geo = {},
  fabric;
function mat(c) {
  if (c.isMaterial) return c;
  return (mats[c] ??= new T.MeshStandardMaterial({
    color: c,
    roughness: 0.8,
    map: typeof c === "string" && c.startsWith("#") ? fabric : null,
  }));
}
function group(p, x = 0, y = 0, z = 0) {
  let a = new T.Group();
  p.add(a);
  a.position.set(x, y, z);
  return a;
}
function mesh(p, g, c, x, y, z) {
  let a = new T.Mesh(g, mat(c));
  p.add(a);
  a.position.set(x, y, z);
  a.castShadow = true;
  a.receiveShadow = true;
  return a;
}
function box(p, c, x, y, z, w, h, d, b = 0.08) {
  let key = [w, h, d, b];
  return mesh(
    p,
    (geo[key] ??= mergeVertices(new RoundedBoxGeometry(w, h, d, 1, b), 1e-6)),
    c,
    x,
    y,
    z,
  );
}
function ball(p, c, x, y, z, w, h = w, d = w) {
  // Conserver la silhouette des personnages, alléger les coutures et grains de sable.
  const radius = Math.max(w, h, d);
  const sphere =
    radius <= 0.08
      ? (geo.bead ??= new T.SphereGeometry(1, 8, 6))
      : radius <= 0.16
        ? (geo.button ??= new T.SphereGeometry(1, 10, 8))
        : (geo.ball ??= new T.SphereGeometry(1, 14, 10));
  let a = mesh(p, sphere, c, x, y, z);
  a.scale.set(w, h, d);
  return a;
}
function ring(p, c, x, y, z, r, b) {
  const key = "ring:" + r + ":" + b;
  const shape = (geo[key] ??= new T.TorusGeometry(
    r,
    b,
    b < 0.055 ? 6 : 9,
    r <= 0.35 ? 24 : r <= 0.8 ? 32 : 40,
  ));
  return mesh(p, shape, c, x, y, z);
}
function cord(p, c, points, width) {
  return mesh(
    p,
    new T.TubeGeometry(
      new T.CatmullRomCurve3(points.map((q) => new V(...q))),
      width < 0.04 ? 12 : 22,
      width,
      width < 0.04 ? 5 : 7,
    ),
    c,
    0,
    0,
    0,
  );
}
function face(p, y, z, f, eyes = p) {
  for (let i of [-1, 1]) {
    let x = i * 0.193 * f;
    ball(eyes, 0xfffcf6, x, y, z, 0.152 * f, 0.19 * f, 0.107 * f);
    ball(eyes, ink, x, y, z + 0.08 * f, 0.106 * f, 0.143 * f, 0.068 * f);
    ball(
      eyes,
      0xffffff,
      x - 0.031 * f,
      y + 0.057 * f,
      z + 0.144 * f,
      0.033 * f,
    );
    ball(
      p,
      0xff8598,
      x * 1.52,
      y - 0.16 * f,
      z - 0.025 * f,
      0.078 * f,
      0.04 * f,
      0.031 * f,
    );
    ball(
      p,
      ink,
      x,
      y + 0.237 * f,
      z - 0.01 * f,
      0.11 * f,
      0.026 * f,
      0.034 * f,
    ).rotation.z = i * 0.22;
  }
  cord(
    p,
    ink,
    [
      [-0.093 * f, y - 0.162 * f, z + 0.06 * f],
      [0, y - 0.21 * f, z + 0.08 * f],
      [0.093 * f, y - 0.162 * f, z + 0.06 * f],
    ],
    0.019 * f,
  );
}
function flower(p, x, y, z, f) {
  for (let i = 0; i < 6; i++)
    ball(
      p,
      cream,
      x + Math.cos((i * pi) / 3) * f,
      y + Math.sin((i * pi) / 3) * f,
      z,
      0.61 * f,
      0.61 * f,
      0.4 * f,
    );
  ball(p, gold, x, y, z + 0.04, f * 0.7);
}
function embroiderKitten(a) {
  ball(a, cream, 0, 0.33, 0.914, 0.19, 0.149, 0.046);
  for (let k of [-1, 1]) {
    mesh(a, new T.ConeGeometry(0.077, 0.134, 4), cream, k * 0.118, 0.46, 0.91);
    ball(a, ink, k * 0.074, 0.348, 0.96, 0.019);
  }
  ball(a, pink, 0, 0.302, 0.96, 0.023);
  for (const side of [-1, 1]) {
    const inner = mesh(
      a,
      new T.ConeGeometry(0.035, 0.08, 4),
      0xf78e98,
      side * 0.12,
      0.455,
      0.962,
    );
    inner.scale.z = 0.3;
    for (const k of [-1, 1])
      cord(
        a,
        0x714459,
        [
          [side * 0.112, 0.303 + k * 0.011, 0.958],
          [side * 0.149, 0.306 + k * 0.018, 0.953],
          [side * 0.215, 0.303 + k * 0.031, 0.924],
        ],
        0.004,
      );
    cord(
      a,
      0x633752,
      [
        [0, 0.284, 0.966],
        [side * 0.023, 0.263, 0.963],
        [side * 0.049, 0.276, 0.961],
      ],
      0.0045,
    );
    ball(a, cream, side * 0.074 - 0.005, 0.355, 0.978, 0.0045);
  }
}
function embroiderFly(a) {
  for (const k of [-1, 1]) {
    ball(a, ink, k * 0.114, 0.35, 0.917, 0.135, 0.071, 0.028).rotation.z =
      k * 0.64;
    ball(a, 0xc4f4ff, k * 0.114, 0.35, 0.937, 0.117, 0.053, 0.025).rotation.z =
      k * 0.64;
    ball(a, cream, k * 0.134, 0.369, 0.958, 0.046, 0.021, 0.012).rotation.z =
      k * 0.64;
  }
  ball(a, ink, 0, 0.302, 0.952, 0.081, 0.135, 0.037);
  ball(a, 0x57446e, 0, 0.292, 0.979, 0.053, 0.076, 0.014);
  ball(a, ink, 0, 0.424, 0.95, 0.099, 0.078, 0.036);
  for (const k of [-1, 1]) {
    ball(a, 0xe5556a, k * 0.049, 0.434, 0.978, 0.042, 0.047, 0.02);
    ball(a, cream, k * 0.049 - 0.01, 0.448, 0.996, 0.011);
  }
}
function sock(p, color = "#ff5287", animated = false, motif = "chaton", magnifier = true) {
  let a = group(p);
  ball(a, color, 0, 0.33, 0.23, 0.439, 0.33, 0.72);
  box(a, color, 0, 0.92, 0, 0.82, 1.58, 0.78, 0.34);
  box(a, color, 0, 1.66, 0, 0.97, 0.45, 0.95, 0.18);
  for (let i = 0; i < 26; i++)
    ball(
      a,
      color,
      Math.cos((i * tau) / 26) * 0.46,
      1.66,
      Math.sin((i * tau) / 26) * 0.46,
      0.052,
      0.21,
      0.052,
    );
  if (color === "#313268") {
    // Petites étoiles brodées sur le revers, visibles aussi de dos.
    for (let i = 0; i < 10; i++) {
      const patch = group(a);
      patch.rotation.y = (i * tau) / 10;
      for (let k = 0; k < 3; k++)
        box(
          patch,
          gold,
          0,
          1.66,
          0.518,
          0.044,
          0.225,
          0.018,
          0.008,
        ).rotation.z = (k * pi) / 3;
    }
    for (const k of [-1, 1])
      box(a, gold, k * 0.405, 0.885, 0, 0.025, 0.075, 0.53, 0.01);
  }
  const eyes = animated ? group(a) : a;
  face(a, 1.14, 0.36, 1, eyes);
  const arms = [];
  flower(a, 0.32, 1.64, 0.45, 0.109);
  flower(a, -0.21, 0.57, 0.6, 0.075);
  for (let i of [-1, 1]) {
    const arm = animated ? group(a) : a;
    arms.push(arm);
    ball(arm, color, i * 0.5, 0.76, 0, 0.12, 0.32, 0.12).rotation.z = i * 0.46;
    ball(arm, cream, i * 0.626, 0.505, 0.01, 0.115);
    flower(a, -0.19 * i, 1.27, -0.404, 0.06);
  }
  cord(
    a,
    0x79391d,
    [
      [-0.35, 1.39, -0.28],
      [0, 1, -0.421],
      [0.414, 0.58, -0.26],
    ],
    0.054,
  );
  box(a, 0x914322, 0.26, 0.56, -0.39, 0.54, 0.42, 0.24, 0.085);
  box(a, 0xca6533, 0.26, 0.64, -0.51, 0.56, 0.24, 0.1);
  ball(a, gold, 0.26, 0.55, -0.58, 0.055);
  flower(a, -0.24, 0.71, -0.396, 0.069);
  if (motif === "chaton") embroiderKitten(a);
  else embroiderFly(a);
  if (motif === "chaton")
    for (let i = 0; i < 5; i++)
      flower(
        a,
        Math.sin(i * 1.25) * 0.458,
        1.66,
        Math.cos(i * 1.25) * 0.46,
        0.062,
      );
  if(magnifier){
    ring(arms[0], gold, -0.64, 0.87, 0.13, 0.177, 0.034);
    box(arms[0], wood, -0.64, 0.59, 0.13, 0.062, 0.27, 0.065);
  }
  if (animated) {
    // Les pivots sont placés au centre des yeux et aux épaules.
    const joints = [eyes, ...arms];
    for (const joint of joints) a.remove(joint);
    batch(a);
    joints.forEach((joint, i) => {
      joint.position.set(
        i === 0 ? 0 : i === 1 ? -0.38 : 0.38,
        i === 0 ? 1.14 : 1.03,
        0,
      );
      for (const piece of joint.children) piece.position.sub(joint.position);
      a.add(batch(joint));
    });
    a.userData = { eyes, arms };
  }
  return a;
}
function texture() {
  let a = document.createElement("canvas");
  a.width = a.height = 512;
  let c = a.getContext("2d");
  c.fillStyle = "#ccc";
  c.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 512; i += 16)
    for (let j = -16; j <= 512; j += 16)
      for (let q of [-1, 1]) {
        c.beginPath();
        c.moveTo(i + 8, j + 12);
        c.lineTo(i + 8 + q * 5, j);
        c.lineCap = "round";
        for (let [w, v] of [
          [6, "#aaa"],
          [5, "#eee"],
          [2, "white"],
        ]) {
          c.strokeStyle = v;
          c.lineWidth = w;
          c.stroke();
        }
      }
  fabric = new T.CanvasTexture(a);
  fabric.wrapS = fabric.wrapT = T.RepeatWrapping;
  fabric.anisotropy = 4;
  fabric.colorSpace = T.SRGBColorSpace;
}
// Seules les matières opaques du jeu partagent un matériau par texture.
// Les couleurs restent en espace linéaire, y compris sur les tissus sombres.
const palettes = new Map();
function batch(root, pose = null) {
  root.updateWorldMatrix(true, true);
  const inv = root.matrixWorld.clone().invert(),
    batches = new Map();
  root.traverse((a) => {
    if (!a.isMesh) return;
    const g = a.geometry.clone();
    g.applyMatrix4(new T.Matrix4().multiplyMatrices(inv, a.matrixWorld));
    if (pose) {
      // La seconde pose partage les indices et les couleurs de la première.
      const posed = g.clone();
      const transform = pose.get(a);
      if (transform) posed.applyMatrix4(transform);
      g.morphAttributes.position = [posed.attributes.position];
      g.morphAttributes.normal = [posed.attributes.normal];
    }
    let material = a.material;
    if (
      material.isMeshStandardMaterial &&
      !material.transparent &&
      !material.vertexColors &&
      material.roughness === 0.8
    ) {
      const count = g.attributes.position.count;
      const colors = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) material.color.toArray(colors, i * 3);
      g.setAttribute("color", new T.BufferAttribute(colors, 3));
      if (!palettes.has(material.map)) {
        const common = material.clone();
        common.color.setHex(0xffffff);
        common.vertexColors = true;
        palettes.set(material.map, common);
      }
      material = palettes.get(material.map);
    }
    if (!batches.has(material)) batches.set(material, []);
    batches.get(material).push(g);
  });
  root.clear();
  for (const [material, gs] of batches) {
    // Conserver les sommets partagés des sphères et cylindres.
    if (gs.some((g) => g.index)) {
      for (const g of gs)
        if (!g.index) {
          const index = new Uint32Array(g.attributes.position.count);
          for (let i = 0; i < index.length; i++) index[i] = i;
          g.setIndex(new T.BufferAttribute(index, 1));
        }
    }
    mesh(
      root,
      gs.length === 1 ? gs[0] : mergeGeometries(gs),
      material,
      0,
      0,
      0,
    );
  }
  return root;
}
const colors = [
  "#57c9bf",
  "#eb88a6",
  "#a18acc",
  "#ffc469",
  "#4394b4",
  "#fc937a",
];
let suitcaseStand;
function stack(p, x, z, n = 3) {
  let a = group(p, x, 0, z);
  for (let i = 0; i < n; i++) {
    let c = colors[Math.abs(Math.round(x + z + i)) % 6],
      b = group(a, 0, i * 0.53 + 0.265, 0);
    b.rotation.y = 0.075 * Math.sin(i * 3 + x);
    box(b, c, 0, 0, 0, 3.8, 0.53, 2.7, 0.25);
    box(b, cream, -1.34, 0.001, 0, 0.13, 0.54, 2.71);
    box(b, cream, -1.12, 0.001, 0, 0.05, 0.54, 2.71);
  }
  a.userData.stackHeight = n * 0.53;
  floor.push({ p, x, z, stack: a, h: a.userData.stackHeight, w: 1.9, d: 1.35 });
  props.push(batch(a));
  return a;
}
function tree(p, x, z) {
  let a = group(p, x, 0, z);
  cord(
    a,
    wood,
    [
      [0, 0, 0],
      [0.4, 2, 0],
      [0, 5, 0],
    ],
    0.25,
  );
  for (let i = 0; i < 9; i++) {
    let b = group(a, 0, 5, 0);
    b.rotation.y = i * 2.4;
    ball(
      b,
      i % 2 ? 0x278571 : 0x78b948,
      1.22,
      0,
      0,
      1.94,
      0.17,
      0.56,
    ).rotation.z = i % 2 ? 0.28 : -0.3;
  }
  for (let i = -1; i < 2; i++) ball(a, 0x834326, i * 0.43, 4.7, 0.34, 0.31);
  a.userData.palm = true;
  props.push(batch(a));
}
// Laisser libre le point d’arrivée des anciennes parties en (0, 20).
const beachPalms = Array.from({ length: 18 }, (_, i) => {
  const a = i === 0 ? 0.17 : i * 2.4;
  return [20 * Math.sin(a), 20 * Math.cos(a)];
});
function palmWall(x, z) {
  return {
    left: x - 0.7,
    right: x + 1.03,
    top: z - 0.7,
    bottom: z + 0.7,
  };
}
const beachWalls = beachPalms.map(([x, z]) => palmWall(x, z));
const furniture = [],
  twinWalls = [];
const bodyMargin = 0.4;
function registerFurniture(object) {
  batch(object);
  const box = new T.Box3().setFromObject(object);
  // Deux seuils pour ne pas faire clignoter le meuble à chaque petit mouvement.
  furniture.push({
    object,
    box,
    hide: box.clone().expandByScalar(0.23),
    reveal: box.clone().expandByScalar(0.42),
  });
  twinWalls.push({
    left: box.min.x - bodyMargin,
    right: box.max.x + bodyMargin,
    top: box.min.z - bodyMargin,
    bottom: box.max.z + bodyMargin,
  });
}
function blocked(x, z) {
  return (world.visible ? twinWalls : beachWalls).some(
    (w) => x > w.left && x < w.right && z > w.top && z < w.bottom,
  );
}
// Sur les versions précédentes on pouvait sauvegarder dans une étagère.
function safeSpawn() {
  if (!blocked(P.x, P.z)) return;
  const limit = world.visible ? houseLimit : 23;
  // Les murs incluent déjà la largeur du personnage. La projection la plus
  // proche sur l’espace libre peut être au croisement de deux bords.
  const xs = [P.x], zs = [P.z];
  const margin = 0.025;
  for (const wall of world.visible ? twinWalls : beachWalls) {
    xs.push(wall.left - margin, wall.right + margin);
    zs.push(wall.top - margin, wall.bottom + margin);
  }
  let best = Infinity, targetX = 0, targetZ = 20;
  for (const x of xs) {
    const dx2 = (x - P.x) ** 2;
    if (Math.abs(x) > limit || dx2 >= best) continue;
    for (const z of zs) {
      const d2 = dx2 + (z - P.z) ** 2;
      if (Math.abs(z) > limit || d2 >= best || blocked(x,z)) continue;
      best = d2;
      targetX = x;
      targetZ = z;
    }
  }
  P.set(targetX, ground(targetX,targetZ), targetZ);
}
let washerModel;
function washer() {
  let a = group(world, -18, 0, -3.3);
  box(a, 0x7ad4c4, 0, 4, 0, 7.6, 8, 4, 0.48);
  for (let [c, r, t, z] of [
    [cream, 2.4, 0.33, 2],
    [0x3f536b, 2.14, 0.22, 2.2],
    [0x89b4c6, 1.99, 0.11, 2.4],
  ])
    ring(a, c, 0, 3.17, z, r, t);
  ball(a, 0x3d385f, 0, 3.17, 2, 2.1, 2.1, 0.28);
  for (let i = 0; i < 17; i++)
    ball(
      a,
      i % 2 ? 0xb896ed : 0xf9cef3,
      1.54 * Math.sin(i * 5),
      2.52 + 0.54 * Math.cos(i * 3),
      2.22,
      0.42,
    );
  washerModel = a;
  face(a, 6.83, 2, 3.7);
  box(a, cream, -2.62, 6.84, 2, 1.52, 0.68, 0.39);
  registerFurniture(a);
}
let floatplane, propeller, planeShade, wake, departureTime = 0;
const runDistance = t => t < 3 ? 1.2 * t * t : 7.2 * (t - 1.5);
const climbRatio = t => T.MathUtils.smootherstep(t, 1.5, 8.5);
function buildFloatplane() {
  floatplane = group(ocean, 0, 0, 31);
  const hull = group(floatplane),
    red = 0xdb3f52,
    glass = 0x295270;
  // Le fuselage et les ailes sont fixes. L’hélice tourne autour du moyeu.
  ball(hull, cream, 0, 1.43, 0, 3.22, 0.81, 0.83);
  ball(hull, red, 0.07, 1.22, 0, 3.11, 0.68, 0.85);
  ball(hull, glass, 1.17, 1.96, 0, 1.17, 0.67, 0.72);
  box(hull, cream, 0.6, 2.49, 0, 1.73, 0.22, 9.6, 0.1);
  box(hull, red, -2.77, 2.05, 0, 1.02, 1.99, 0.18, 0.08).rotation.z = 0.35;
  box(hull, cream, -2.95, 2.49, 0, 0.92, 0.2, 0.19, 0.05);
  box(hull, red, -2.57, 1.59, 0, 1.12, 0.14, 3.4, 0.07);
  for (const k of [-1, 1]) {
    // La fleur des jumelles sur les deux flancs de la dérive.
    for (let i=0;i<6;i++) {
      const a=i*pi/3;
      pebble(hull,cream,-2.81+.16*Math.cos(a),2.16+.16*Math.sin(a),k*.098,.098,.098,.03);
    }
    pebble(hull,gold,-2.81,2.16,k*.118,.103,.103,.045);
    box(hull, red, 0.6, 2.49, k * 4.57, 1.745, 0.24, 0.48, 0.095);
    box(hull, cream, 0.6, 2.49, k * 4.02, 1.744, 0.232, 0.12, 0.04);
    ball(hull, k === 1 ? 0x58b676 : 0xff635a, 0.53, 2.49, k * 4.82, 0.105);
    box(hull, red, 0.02, 2.09, k * 0.5, 0.13, 0.78, 0.14, 0.05);
    for (const x of [-1.34, -0.68, -0.02]) {
      const z = k * (0.81 - 0.04 * x * x);
      ball(hull, cream, x, 1.57, z, 0.235, 0.25, 0.068);
      ball(hull, glass, x, 1.57, z + k * 0.036, 0.18, 0.19, 0.06);
    }
    for (const x of [-0.94, 1.47]) {
      box(hull, glass, x, 0.7, k * 0.92, 0.11, 1.51, 0.13, 0.04).rotation.x =
        -k * 0.51;
    }
    box(hull, cream, 0.25, 0, k * 1.21, 4.1, 0.45, 0.57, 0.21);
    box(hull, red, 0.25, 0.02, k * 1.21, 4.12, 0.115, 0.585, 0.055);
    box(hull, glass, 0.48, 1.65, k * 1.8, 0.105, 2.78, 0.11, 0.04).rotation.x =
      k * 0.99;
  }
  ball(hull, red, 2.78, 1.43, 0, 0.65, 0.67, 0.7);
  batch(hull);
  propeller = group(floatplane, 3.49, 1.43, 0);
  for (const k of [-1, 1]) {
    ball(propeller, glass, 0, 0.61 * k, 0, 0.069, 0.69, 0.145);
    ball(propeller, gold, 0, 1.14 * k, 0, 0.073, 0.17, 0.11);
  }
  ball(propeller, gold, 0, 0, 0, 0.24);
  batch(propeller);
  // Une silhouette plane au niveau du lagon, indépendante du roulis.
  const side = [[3.5,0],[3.1,.53],[1.45,.8],[1.36,4.8],[-.2,4.8],[-.29,.78],
    [-2.03,.47],[-2.12,1.7],[-3.11,1.7],[-3.11,.35],[-3.35,0]];
  const outline = new T.Shape();
  outline.moveTo(3.5,0);
  for (const [x,y] of side.slice(1)) outline.lineTo(x,y);
  for (const [x,y] of side.slice(1,-1).reverse()) outline.lineTo(x,-y);
  outline.closePath();
  planeShade = new T.Mesh(new T.ShapeGeometry(outline).rotateX(-pi/2),
    new T.MeshBasicMaterial({color:0x12586a,transparent:true,depthWrite:false}));
  planeShade.visible = false;
  ocean.add(planeShade);
  wake = effectBatch(96, new T.SphereGeometry(1, 7, 4), new T.MeshBasicMaterial({color:0xd3fff5}));
  ocean.add(wake);
  wake.visible = false;
}
let sailboat, foam;
// Une géométrie légère pour les petits détails éloignés du lagon.
function pebble(p, c, x, y, z, w, h, d) {
  const ob = mesh(
    p,
    (geo.pebble ??= new T.SphereGeometry(1, 7, 5)),
    c,
    x,
    y,
    z,
  );
  ob.scale.set(w, h, d);
  return ob;
}
// Sternes de papier. Le corps et les ailes articulées des cinq oiseaux
// partagent le même tampon, sans recréer de géométrie pendant le vol.
let flock;
function buildFlock() {
  const geometry = new T.BufferGeometry();
  const faces = [
    0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 1, 1, 2, 5, 3, 2, 6, 1, 7, 5, 3, 8, 6, 1,
    9, 7, 3, 10, 8, 0, 11, 1, 0, 3, 11, 5, 2, 12, 6, 13, 2,
  ];
  const colors = [];
  const indices = [];
  for (let i = 0; i < 5; i++) {
    for (const index of faces) indices.push(14 * i + index);
    for (let v = 0; v < 14; v++) {
      const color = new T.Color(
        v === 11
          ? 0xff9627
          : v === 9 || v === 10
            ? 0x314474
            : v === 4 || v === 7 || v === 8
              ? 0xa2c5dd
              : 0xfff9ed,
      );
      colors.push(color.r, color.g, color.b);
    }
  }
  geometry.setIndex(indices);
  geometry.setAttribute(
    "position",
    new T.BufferAttribute(new Float32Array(colors.length), 3).setUsage(
      T.DynamicDrawUsage,
    ),
  );
  geometry.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  flock = new T.Mesh(
    geometry,
    new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }),
  );
  flock.frustumCulled = false;
  ocean.add(flock);
}
function flyTerns() {
  const vertices = flock.geometry.attributes.position;
  for (let i = 0; i < 5; i++) {
    const phase = time * 0.21 + i * 0.17;
    const radius = 10 + (i % 3) * 1.65;
    const c = Math.cos(phase),
      s = Math.sin(phase);
    const x = -5 + radius * s,
      z = -29 + radius * c,
      y = 7.5 + i * 0.67 + Math.sin(phase * 3);
    const beat =
      Math.sin(time * 7.2 + i * 1.7) * (0.27 + 0.24 * Math.cos(phase * 4));
    const span = Math.cos(beat),
      lift = Math.sin(beat);
    const put = (k, u, h, v) =>
      vertices.setXYZ(
        i * 14 + k,
        x + u * s + v * c,
        y + h - 0.12 * u,
        z + u * c - v * s,
      );
    put(0, 0, 0.12, 0.5);
    put(1, -0.16, 0, 0.22);
    put(2, 0, 0, -0.46);
    put(3, 0.16, 0, 0.22);
    put(4, 0, -0.17, 0);
    put(11, 0, 0.04, 0.78);
    for (let j = 0; j < 2; j++) {
      const side = 2 * j - 1;
      put(5 + j, side * 0.65 * span, 0.49 * lift, -0.32);
      put(7 + j, side * 0.78 * span, 0.68 * lift + 0.1, 0.21);
      put(9 + j, side * 1.54 * span, 1.45 * lift, -0.52);
      put(12 + j, side * 0.24, 0, -0.92);
    }
  }
  vertices.needsUpdate = true;
}
function lagoon() {
  buildFlock();
  const coast = group(ocean);
  // Les îlots et le voilier restent au-delà de la plage jouable.
  for (let i = 0; i < 7; i++) {
    const azimuth = i * 2.4,
      x = 44 * Math.sin(azimuth),
      z = 44 * Math.cos(azimuth);
    const peak = group(coast, x, -1, z);
    peak.rotation.y = azimuth;
    for (let j = -1; j <= 1; j++) {
      const h = 8 + 5 * Math.sin(i + j * 2) + 4 * (j === 0);
      mesh(
        peak,
        new T.CylinderGeometry(1.15, 6, h, 8),
        j === 0 ? 0x307c72 : 0x489767,
        j * 5,
        h * 0.5,
        0,
      ).rotation.z = j * 0.16;
      pebble(peak, 0x6bb355, j * 5 - j * 0.08 * h, h, 0, 1.6, 0.7, 1.55);
    }
    pebble(peak, 0xffedb2, 0, 1, 0, 11, 0.68, 6);
  }
  for (let i = 0; i < 30; i++) {
    const angle = i * 2.4;
    pebble(
      coast,
      0xfff5da,
      39 * Math.sin(angle),
      9 + 4 * Math.cos(i),
      39 * Math.cos(angle),
      3 + (i % 4),
      1,
      2.5,
    );
  }
  // Trois couleurs de sable et de petites fleurs le long des palmiers.
  for (let i = 0; i < 18; i++) {
    const [x, z] = beachPalms[i];
    pebble(coast, 0xe6b16a, x, 0.018, z, 1.75, 0.045, 1.42);
    for (let j = 0; j < 5; j++) {
      const leaf = group(coast, x, 0.15, z);
      leaf.rotation.y = j * 2.4;
      pebble(
        leaf,
        j % 2 ? 0x479e62 : 0x77b946,
        0.53,
        0.18,
        0,
        0.78,
        0.13,
        0.27,
      ).rotation.z = 0.48;
    }
    for (let k = 0; k < 2; k++) {
      const patch = group(
        coast,
        x + 0.84 * Math.sin(i + k),
        0.47,
        z + 0.84 * Math.cos(i + k),
      );
      patch.rotation.y = i + k;
      patch.rotation.x = -0.9;
      for (let m = 0; m < 5; m++)
        pebble(
          patch,
          k ? 0xff6477 : cream,
          0.19 * Math.cos((m * tau) / 5),
          0.19 * Math.sin((m * tau) / 5),
          0,
          0.155,
          0.155,
          0.09,
        );
      pebble(patch, gold, 0, 0, 0.085, 0.098);
    }
  }
  for (let i = 0; i < 160; i++) {
    const x = 22 * Math.sin(i * 3.7),
      z = 22 * Math.cos(i * 11.9);
    pebble(
      coast,
      i % 3 ? 0xeebf80 : 0xffefba,
      x,
      0.03,
      z,
      0.08 + (i % 4) * 0.045,
      0.017,
      0.066,
    );
  }
  batch(coast);
  foam = group(ocean);
  for (let i = 0; i < 4; i++) {
    const band = group(foam);
    band.rotation.y = (i * pi) / 2;
    for (let j = 0; j < 39; j++) {
      pebble(
        band,
        0xe8ffff,
        -24 + j * 1.27,
        0,
        24.52 + 0.15 * Math.sin(j * 2),
        1.1,
        0.14,
        0.42,
      );
      pebble(
        band,
        0x89eeee,
        -24 + j * 1.27,
        -0.09,
        25.38 + 0.28 * Math.sin(j * 2),
        1.15,
        0.15,
        0.66,
      );
    }
    for (let j = 0; j < 54; j++)
      pebble(
        band,
        0xabffff,
        24 * Math.sin(j * 12.3),
        -0.18,
        26 + 9 * (0.5 + 0.5 * Math.cos(j)),
        0.45 + 0.4 * Math.sin(j),
        0.04,
        0.053,
      );
  }
  batch(foam);
  sailboat = group(ocean, -10, 0, -29);
  pebble(sailboat, 0xb44349, 0, 0.4, 0, 3, 0.69, 1.03);
  pebble(sailboat, cream, 0, 0.83, 0, 2.7, 0.25, 1);
  box(sailboat, wood, 0, 3.65, 0, 0.14, 6.8, 0.14);
  for (let side of [-1, 1]) {
    let sail = new T.Shape();
    sail.moveTo(side * 0.12, 1.42);
    sail.lineTo(side * 2.65, 1.42);
    sail.quadraticCurveTo(
      side * 0.68,
      4.2,
      side * 0.12,
      side === 1 ? 6.72 : 5.62,
    );
    sail.closePath();
    mesh(
      sailboat,
      new T.ExtrudeGeometry(sail, { depth: 0.08, bevelEnabled: false }),
      side === 1 ? cream : 0xff8651,
      0,
      0,
      0,
    );
  }
  box(sailboat, pink, 0.55, 6.85, 0, 1.1, 0.48, 0.1);
  batch(sailboat);
  buildFloatplane();
}
// Chaque flotteur laisse des remous à sa position passée. Les deux lignes
// s’écartent après le passage de l’avion puis s’effacent sur l’eau.
function drawWake(t) {
  let count = 0;
  for (let i = 1; i <= 48 && t < 4.2; i++) {
    const emitted = i * 0.05, age = t - emitted;
    if (age <= 0 || age >= 1.8) continue;
    const heading = (runDistance(emitted) - 1.42) / 31;
    const size = Math.sin(pi * age / 1.8) * Math.sin(pi * emitted / 2.5);
    const fade = Math.min(1, age * 8);
    for (let side = -1; side <= 1; side += 2) {
      const radius = 31 + side * (1.21 + 0.59 * age + 0.09 * Math.sin(i * 12.7));
      transform.position.set(radius * Math.sin(heading), -0.236, radius * Math.cos(heading));
      transform.rotation.set(0, heading + side * 0.23, 0);
      transform.scale.set(0.33 * size + 0.05 * fade * (1-age/1.8), 0.036 * size, 0.18 * size);
      transform.updateMatrix();
      wake.setMatrixAt(count++,transform.matrix);
    }
  }
  wake.count = count;
  wake.visible = count > 0;
  if (count) wake.instanceMatrix.needsUpdate = true;
}
function animateLagoon(boarding = false) {
  flyTerns();
  const swell = Math.sin(time * 1.67);
  foam.position.y = -0.065 + 0.054 * swell;
  foam.scale.setScalar(1 + 0.008 * swell);
  sailboat.position.x = -9 + 6 * Math.sin(time * 0.14);
  // La distance est l’intégrale de la vitesse. Le temps de veille ne
  // compte pas et le rayon de virage maintient le vol au-dessus du lagon.
  const t = boarding ? Math.max(0, time - departureTime) : 0;
  const distance = runDistance(t);
  if (boarding || wake.visible) drawWake(t);
  const heading = distance / 31;
  const climb = climbRatio(t);
  const lift = T.MathUtils.smootherstep(t, 1.5, 3);
  const bank = T.MathUtils.smootherstep(t, 2.5, 5);
  floatplane.position.set(
    31 * Math.sin(heading),
    0.07 * swell * (1 - lift) + 9 * climb,
    31 * Math.cos(heading),
  );
  floatplane.rotation.set(
    0.033 * Math.sin(time * 1.32) - 0.16 * bank,
    heading,
    0.028 * Math.cos(time * 1.67) + 0.28 * lift * (1 - climb),
    "YXZ",
  );
  planeShade.visible = boarding && climb < 1;
  if (planeShade.visible) {
    planeShade.position.set(floatplane.position.x + .42 + climb * 2.4, -.24,
      floatplane.position.z - .21 - climb * 1.2);
    planeShade.rotation.y = heading;
    planeShade.material.opacity = .30 * (1 - climb);
  }
  propeller.rotation.x = time * 9 + distance * 1.9;
  sailboat.position.y = 0.12 * swell;
  sailboat.rotation.z = 0.048 * Math.cos(time * 1.67);
}

// Ranger les serviettes dans le volume du meuble. Le lot entier s’efface
// avec la planche si la caméra passe derrière le placard.
function stockShelf(shelf, x) {
  const cloth = ["#e55466", "#ffb657", "#58bfc7", "#72519c", "#f9d7ad", "#367e9c"];
  const side = -Math.sign(x);
  const stitch = geo.stitch ??= new T.PlaneGeometry(1, 1);
  for (let column = 0; column < 3; column++) {
    const z = 21.15 + column * 2.85;
    for (let row = 0; row < 2; row++) {
      const seed = column + 2 * row + (x > 0 ? 1 : 0);
      const stack = group(shelf, x + side * 0.9, 2.145 + row * 3, z);
      stack.rotation.y = side * pi / 2;
      for (let n = 0; n < 2 + seed % 3; n++) {
        const towel = group(stack, 0.09 * Math.sin(seed + n), 0.21 + n * 0.42, 0);
        towel.rotation.y = 0.038 * Math.sin(n * 3 + seed);
        box(towel, cloth[(seed + n) % cloth.length], 0, 0, 0, 2.25, 0.42, 0.96, 0.16);
        // Les coutures sont plates et partagent les lots du meuble.
        mesh(towel, stitch, cream, 0.73, 0, 0.486).scale.set(0.09, 0.19, 1);
        mesh(towel, stitch, 0x63334d, 0, -0.014, 0.483).scale.set(1.85, 0.023, 1);
      }
    }
    const bin = group(shelf, x + side * 0.89, 0.05, z);
    bin.rotation.y = side * pi / 2;
    box(bin, 0xa34c37, 0, 0.67, 0, 2.56, 1.34, 1, 0.13);
    for (let n = 0; n < 5; n++)
      box(bin, n === 4 ? 0xf5b767 : 0xd38150, 0, 0.17 + n * 0.28, 0, 2.58, 0.21, 1.04);
    box(bin, cream, 0, 0.79, 0.53, 0.91, 0.34, 0.056, 0.028);
    box(bin, ink, 0, 0.79, 0.56, 0.65, 0.145, 0.042, 0.02);
  }
}
const rugColors = [
  "#6282ad", "#ba698d", "#6bac74",
  "#53bcb3", "#ebac57", "#8265ab",
  "#c26d52", "#68b8bb", "#ba93ca",
];
// Même ordre que les zones du plan. Les neuf écussons partagent une texture.
function rugBadges() {
  const atlas = document.createElement("canvas");
  atlas.width = atlas.height = 384;
  const ctx = atlas.getContext("2d");
  const icons = [
    // Lune, fauteuil, pousse
    "M12 -30 A32 32 0 1 0 32 13 Q-13 16 12 -30Z",
    "M-23 4 V-17 Q-23 -28 -12 -28 H12 Q23 -28 23 -17 V4 M-17 6 H17 C17 -12 32 -12 32 1 V20 H-32 V1 C-32 -12 -17 -12 -17 6 M-23 21 V28 M23 21 V28",
    "M0 30 V4 Q-3 -28 31 -27 Q31 4 0 4 M0 16 Q-32 16 -31 -13 Q0 -13 0 16",
    // Hublot, bobine, mite
    "M-25 -31 H25 V31 H-25Z M-25 -15 H25 M-14 -23 H-9 M17 8 A17 17 0 1 1 -17 8 A17 17 0 1 1 17 8",
    "M-28 -26 H28 M-28 26 H28 M-20 -26 V26 M20 -26 V26 M-20 -5 L20 -15 M-20 6 L20 -4 M-20 17 L20 7",
    "M-9 -27 L0 -13 L9 -27 M0 -13 V26 M0 -4 C-41 -48 -43 7 -21 6 C-38 25 -12 38 0 9 C12 38 38 25 21 6 C43 7 41 -48 0 -4Z",
    // Bulles, couronne, valise
    "M7 10 a18 18 0 1 1 -36 0 a18 18 0 1 1 36 0 M30 -16 a12 12 0 1 1 -24 0 a12 12 0 1 1 24 0 M21 17 h2",
    "M-25 15 L-32 -18 L-13 -5 L0 -28 L13 -5 L32 -18 L25 15Z M-23 26 H23",
    "M-32 -16 H32 V24 H-32Z M-11 -16 V-27 H11 V-16 M-19 -16 V24 M19 -16 V24",
  ];
  icons.forEach((d, i) => {
    ctx.save();
    ctx.translate(64 + 128 * (i % 3), 64 + 128 * Math.floor(i / 3));
    ctx.beginPath();
    ctx.arc(0, 0, 49, 0, tau);
    ctx.fillStyle = "#412243";
    ctx.fill();
    ctx.strokeStyle = "#fff1ca";
    ctx.lineWidth = 4;
    ctx.setLineDash([6, 5]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.lineCap = ctx.lineJoin = "round";
    ctx.lineWidth = 6;
    ctx.stroke(new Path2D(d));
    ctx.restore();
  });
  const map = new T.CanvasTexture(atlas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return new T.MeshStandardMaterial({
    map,
    transparent: true,
    opacity: 0.62,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
}
let badges;
function stitchRug(base, x, z) {
  const index = zoneIndex(x, z);
  const patch = new T.PlaneGeometry(2.9, 2.9);
  const uv = patch.attributes.uv;
  for (let k = 0; k < uv.count; k++)
    uv.setXY(
      k,
      (uv.getX(k) + (index % 3)) / 3,
      (uv.getY(k) + 2 - Math.floor(index / 3)) / 3,
    );
  patch.rotateX(-pi / 2);
  for (const side of [-1, 1]) {
    mesh(base, patch, badges, x, 0.045, z + side * 4.96).rotation.y =
      side === 1 ? 0 : pi;
  }
}
// Les serviettes suspendues ne bloquent pas la marche. Un seul modèle sert
// aux deux cordes, en séparant la couleur du tissu de celle des pinces.
const hanging = [], laundryMeshes = [], viewBounds = new T.Box3();
function hangLaundry(parent) {
  const model = new T.Group();
  box(model, "#ffffff", 0, -1.04, 0, 1.54, 2.25, 0.25);
  box(model, cream, 0, -1.83, 0, 1.55, 0.14, 0.27);
  for (const t of [-1, 1])
    box(model, 0xf5b978, t * 0.53, 0, 0.16, 0.17, 0.74, 0.18);
  batch(model);
  const bounds = new T.Box3().setFromObject(model);
  for (const z of [11, -10]) {
    for (let i = -8; i <= 8; i++) {
      const x = i * 3.4;
      const matrix = new T.Matrix4().makeRotationZ(Math.sin(i) * 0.14);
      matrix.setPosition(x, 6.7 + 2.3 * (x / 29) ** 2, z);
      const area = bounds.clone().applyMatrix4(matrix);
      hanging.push({
        matrix,
        color: new T.Color(colors[(i + 8) % 6]),
        hide: area.clone().expandByScalar(0.32),
        reveal: area.expandByScalar(0.55),
        visible: true,
      });
    }
  }
  for (const {geometry, material} of model.children) {
    const row = new T.InstancedMesh(geometry, material, hanging.length);
    row.frustumCulled = false;
    row.receiveShadow = row.castShadow = true;
    parent.add(row);
    laundryMeshes.push(row);
  }
  updateLaundry();
}
// Réécrire les matrices uniquement au passage d’un seuil de visibilité.
function updateLaundry() {
  for (const row of laundryMeshes) {
    let count = 0;
    for (const item of hanging) {
      if (!item.visible) continue;
      row.setMatrixAt(count, item.matrix);
      if (row.material.map) row.setColorAt(count, item.color);
      count++;
    }
    row.count = count;
    row.instanceMatrix.needsUpdate = true;
    if (row.instanceColor) row.instanceColor.needsUpdate = true;
  }
}
function scenery() {
  badges = rugBadges();
  world = group(scene);
  ocean = group(scene);
  let base = group(world);
  for (let i = -15; i <= 15; i++)
    box(
      base,
      [0xd48661, 0xe29a68, 0xeaa676][(i + 15) % 3],
      0,
      -0.17,
      i * 2,
      62,
      0.32,
      1.99,
      0.04,
    );
  for (let i = -1; i <= 1; i++)
    for (let j = -1; j <= 1; j++) {
      let x = i * 18,
        z = j * 18,
        c = rugColors[zoneIndex(x, z)];
      stitchRug(base, x, z);
      box(base, c, x, 0.003, z, 15, 0.07, 14, 0.04);
      for (let k of [-1, 1])
        box(base, cream, x, 0.04, z + k * 6.43, 14.4, 0.02, 0.08);
    }
  const windowLight = new T.MeshBasicMaterial({ color: 0xffe6bc });
  for (let i = 0; i < 4; i++) {
    let b = group(base);
    b.rotation.y = (i * pi) / 2;
    box(b, 0x549297, 0, 7, -31, 63, 15, 0.4);
    box(b, wood, 0, 0.7, -30.7, 62, 1.4, 0.36);
    for (let x = -24; x <= 24; x += 12) {
      box(b, cream, x, 7, -30.55, 7, 9, 0.5);
      box(b, windowLight, x, 7, -30.2, 6.5, 8.5, 0.1);
      box(b, cream, x, 7, -30, 0.25, 9, 0.26);
      box(b, cream, x, 7, -30, 7, 0.25, 0.26);
      box(b, wood, x, 2.4, -30, 7.6, 0.38, 1.5);
    }
  }
  for (let x of [-7, 7]) {
    const shelf = group(world);
    box(shelf, wood, x, 4, 24, 0.7, 8, 9);
    for (let y of [2, 5, 7.8]) box(shelf, wood, x, y, 24, 3, 0.29, 9);
    stockShelf(shelf, x);
    registerFurniture(shelf);
  }
  for (let z of [11, -10]) {
    cord(
      base,
      wood,
      [
        [-29, 9, z],
        [0, 6.7, z],
        [29, 9, z],
      ],
      0.055,
    );
  }
  hangLaundry(world);
  // Les cinq bacs sont jointifs à l’échelle de Micheline.
  twinWalls.push({ left: 11.4, right: 24.6, top: -25.9, bottom: -24.1 });
  for (let i = -2; i <= 2; i++) {
    let x = 18 + i * 2.5;
    box(base, 0x87563f, x, 1.6, -25, 2.4, 3.2, 1);
    tree(world, x, -24);
    twinWalls.push(palmWall(x, -24));
  }
  for (let [x, z] of [
    [-25, 17],
    [-12, 22],
    [6, 14],
    [12, 7],
    [24, 4],
    [-6, -15],
    [-25, -8],
    [11, -19],
    [26, -12],
    threadSpot,
    [26, 24],
    [-13, -18],
  ]) {
    stack(world, x, z, 3);
    stack(world, x - 3, z + 2, 1);
  }
  for (let i = 0; i < 6; i++) {
    let b = group(base, -24 + i * 2, 0, -25);
    box(b, colors[i], 0, 1.15, 0, 2.1, 2.3, 2.2, 0.27);
    ring(b, cream, 0, 1.15, 1.1, 0.58, 0.09);
  }
  const suitcase = group(world),
    sofa = group(world);
  box(suitcase, 0xffb755, 18, 0.75, 22, 10, 1.5, 5, 0.65);
  box(suitcase, 0xa55530, 18, 3.3, 24, 10, 6, 1, 0.65);
  for (let i of [-1, 1])
    box(suitcase, 0xffbc53, 18 + i * 3, 3.3, 23.45, 0.62, 6, 0.22);
  box(sofa, "#ce7495", 0, 1, -23, 10, 2, 5, 0.7);
  box(sofa, "#98456d", 0, 2, -25, 10, 4, 1, 0.45);
  for (let i of [-1, 1])
    box(sofa, "#f78ca0", i * 5, 1.3, -23, 1.45, 2.6, 5, 0.5);
  registerFurniture(suitcase);
  registerFurniture(sofa);
  batch(base);
  washer();
  lagoon();
  box(ocean, 0x31bfd3, 0, -0.47, 0, 170, 0.45, 170);
  box(ocean, 0xffdc98, 0, -0.31, 0, 49, 0.68, 49);
  for (const [x, z] of beachPalms) tree(ocean, x, z);
  for (let i = 0; i < 5; i++) {
    const towels = stack(ocean, -13 + i * 5, -12, (i % 3) + 1);
    if (i === 2) suitcaseStand = towels;
  }
  let soap = new T.MeshStandardMaterial({
    color: 0xa2e9ff,
    transparent: true,
    opacity: 0.32,
    roughness: 0.08,
    depthWrite: false,
  });
  bubbles = effectBatch(42, new T.SphereGeometry(1, 10, 7), soap);
  transform.rotation.set(0, 0, 0);
  for (let i = 0; i < bubbles.count; i++) {
    transform.position.set(Math.sin(i * 123) * 24, 0, Math.cos(i * 3) * 24);
    transform.scale.setScalar(0.09 + (0.31 * (i % 7)) / 7);
    transform.updateMatrix();
    bubbles.setMatrixAt(i, transform.matrix);
  }
}
const transform = new T.Object3D();
function effectBatch(count, geometry, material, parent=scene) {
  const instances = new T.InstancedMesh(geometry, material, count);
  instances.instanceMatrix.setUsage(T.DynamicDrawUsage);
  // Les particules changent de zone à chaque salve.
  instances.frustumCulled = false;
  parent.add(instances);
  return instances;
}
function drawBubbles() {
  // Seule la translation Y (case 13 des matrices Three.js) varie.
  const matrices = bubbles.instanceMatrix.array;
  const rise = time * 0.49;
  for (let i = 0; i < bubbles.count; i++)
    matrices[i * 16 + 13] = (i * 1.6 + rise) % 10;
  bubbles.instanceMatrix.needsUpdate = true;
}
function drawSparks() {
  let count = 0;
  transform.rotation.set(0, 0, 0);
  for (const a of spark) {
    if (!a.visible) continue;
    transform.position.copy(a.position);
    transform.scale.setScalar(0.055 * Math.min(1, a.life * 4));
    transform.updateMatrix();
    sparkleMesh.setMatrixAt(count++, transform.matrix);
  }
  sparkleMesh.visible = count > 0;
  sparkleMesh.count = count;
  if (count) sparkleMesh.instanceMatrix.needsUpdate = true;
}
import { callOrder, guardianSpots, encounterRange, meleeRange, albertSpot, threadSpot, visitLength, albertAtHome, washerSpot, shellSpots, nearShell, ringLanes, ringDistance, threadNames, stitchPatterns, timiSpot, nearTimi, witnessSpot, broadcastSpot, tagSpot, phoneSpot, boardingSpot, reunionSpot } from "./progress.mjs";
const missions = [
  [
    ...albertSpot,
    "Interroge Albert",
    "Albert",
    "Micheline ! Depuis le caddie du magasin, Berte est ma meilleure amie. Jean-Patrique-Michel a vu quelque chose dans la chambre de Timéo.",
  ],
  [
    ...witnessSpot,
    "Retrouve le témoin",
    "Jean-Patrique-Michel",
    "Oui, c’est bien moi, le seul et l’unique ! J’ai vu briller un élastique rose sur la pile de serviettes. Saute deux fois pour grimper.",
  ],
  [
    ...threadSpot,
    "Examine la pince en hauteur",
    "Micheline",
    "Rose bonbon, comme le fil de Berte… Et cette odeur de lavande !",
  ],
  [
    ...washerSpot,
    "Questionne Bernadette",
    "Bernadette",
    "J’ai fait mon travail, moi ! Le linge sale, c’est la mer à boire. Chasse le Kraken de mousse et je te montrerai le dernier lavage.",
  ],
  [
    -18,
    16,
    "Bats le Kraken de mousse",
    "Bernadette",
    "Merci ! Regarde ma mémoire de lavage. Les fleurs sont passées au savon, puis à l’eau claire, puis à l’essorage.",
  ],
  [
    ...washerSpot,
    "Reconstitue le lavage",
    "Bernadette",
    "Sur l’image, Berte sort du tambour avec le linge propre ! Demande au Bac à linge ce qu’il a vu au salon.",
  ],
  [
    ...broadcastSpot,
    "Retrouve Téléplacard",
    "Monsieur le Bac à linge",
    "Flash info ! Une chaussette aurait été emportée par une valise jaune. Notre envoyé spécial a retrouvé une étiquette au jardin.",
  ],
  [
    ...tagSpot,
    "Inspecte l’étiquette",
    "Micheline",
    "PPT… Papeete ? Vite, le téléphone de la chambre ! Il faut appeler Gérard, le papa de Timéo.",
  ],
  [
    ...phoneSpot,
    "Appelle le papa de Timéo",
    "Gérard",
    "La chaussette rose à fleurs et à chatons ? Je l’ai emmenée à Tahiti dans ma valise, sans faire exprès ! Je la ramène en rentrant.",
  ],
  [
    -3,
    -12,
    "Rejoins la valise en hauteur",
    "Berte",
    "Le soleil, les palmiers… et pas une machine en vue ! Mais sans Micheline, même le paradis, c’est un peu dépareillé.",
  ],
  [
    ...boardingSpot,
    "Rejoins le vol de retour",
    "Berte",
    "Vol Papeete – Plouf-les-Bains. Embarquement immédiat dans la poche de Gérard !",
  ],
  [
    ...reunionSpot,
    "Retrouve ta jumelle",
    "Micheline",
    "BERTE ! Plus jamais je ne te perds de vue. Même au programme délicat !",
  ],
  [
    0,
    14,
    "Explore et retrouve les boutons",
    "Téléplacard",
    "Les jumelles sont réunies ! Il reste des boutons dorés à chercher et des gardiens à défier.",
  ],
];
const zones = [
  "Chambre de Timéo",
  "Salon oublié",
  "Jardin géant",
  "Buanderie",
  "Place des bobines",
  "Galerie des mites",
  "Royaume de la mousse",
  "Placard royal",
  "Valise mystérieuse",
];
// Code de Papeete en relief, lisible même sans police disponible.
function luggageCode(parent, x, y, z, scale) {
  const tag = group(parent, x, y, z);
  tag.scale.setScalar(scale);
  for (const u of [-0.28, 0, 0.28]) {
    box(tag, ink, u, 0.135, 0, 0.215, 0.048, 0.026, 0.01);
    box(tag, ink, u === 0.28 ? u : u - 0.086, 0, 0, 0.046, 0.3, 0.027, 0.01);
    if (u !== 0.28) {
      box(tag, ink, u, 0.008, 0, 0.215, 0.046, 0.026, 0.01);
      box(tag, ink, u + 0.084, 0.078, 0, 0.046, 0.14, 0.027, 0.01);
    }
  }
}
// Le tee-shirt rétréci témoigne sans faire avancer l’enquête obligatoire.
const timi = { label: "Timi", at: timiSpot };
function littleShirt() {
  const a = group(world, timi.at[0], 0, timi.at[1]);
  box(a, 0x45b5b6, 0, 0.16, 0, 1.42, 0.32, 1.1, 0.14);
  box(a, cream, 0, 0.168, 0, 1.44, 0.06, 1.115);
  const shirt = group(a, 0, 0.31, 0);
  shirt.scale.setScalar(0.54);
  makeTimi(shirt);
  timi.actor = batch(a);
  timi.badge = timiBadge(a,.54,.31);
}
function timiBadge(parent, size=1, base=0) {
  const badge=group(parent,-.49*size,base+.64*size,.414*size);
  badge.scale.setScalar(size);
  box(badge,cream,0,0,0,.45,.445,.068,.04);
  snowflake(badge,0,0,.045,.66);
  return batch(badge);
}
function makeTimi(shirt, eyes = shirt) {
  box(shirt, "#e45366", 0, 1, 0, 1.56, 2, 0.76, 0.2);
  for (const side of [-1, 1]) {
    box(shirt, "#e45366", side, 1.61, 0, 0.8, 0.83, 0.69).rotation.z =
      -side * 0.54;
    box(shirt, cream, side * 1.27, 1.45, 0, 0.14, 0.84, 0.704).rotation.z =
      -side * 0.54;
  }
  face(shirt, 1.2, 0.38, 1.56, eyes);
  box(shirt, cream, 0, 0.31, 0, 1.57, 0.12, 0.776);
  const collar = ring(shirt, cream, 0, 2, 0, 0.35, 0.09);
  collar.rotation.x = pi / 2;
  collar.scale.y = 0.8;
}
// Nounours reste dans le souvenir de Timi. Son décor n’alourdit pas la maison.
let teddyStudio, teddyPart = null;
function buildTeddy() {
  const {room,eye} = morningRoom();
  const bear = group(room,1.05,.015,0);
  const body = group(bear), head = group(bear,0,1.73,.015);
  const honey="#bc6a38", biscuit="#ffc482", cocoa=0x452238;
  ball(body,honey,0,.74,0,.79,.82,.65);
  ball(body,biscuit,0,.65,.47,.61,.51,.26);
  const arms=[];
  for(const side of [-1,1]){
    const paw=group(body,side*.59,.42,.48);
    paw.rotation.z=-side*.33;
    ball(paw,honey,0,0,0,.4,.47,.41);
    ball(paw,biscuit,0,-.04,.34,.285,.33,.091);
    ball(paw,0xb06140,0,-.095,.408,.15,.14,.04);
    for(let j=-1;j<=1;j++)ball(paw,0xca7955,j*.13,.11-.04*j*j,.425,.055);
    const arm=group(bear,side*.58,1.18,0);
    ball(arm,honey,side*.17,-.28,.11,.275,.55,.31);
    ball(arm,biscuit,side*.22,-.56,.29,.19,.22,.12);
    arms.push(batch(arm));
    ball(head,honey,side*.67,.57,0,.355,.35,.223);
    ball(head,0xe9996d,side*.67,.57,.143,.236,.236,.107);
  }
  ball(head,honey,0,0,0,.93,.82,.72);
  const eyes=group(head,0,.07,.64);
  for(const side of [-1,1]){
    const x=side*.37;
    ball(eyes,cocoa,x,0,0,.119,.143,.078);
    ball(eyes,cream,x-.033,.039,.068,.033);
    ball(head,0xfb8c79,side*.565,-.123,.546,.13,.064,.048);
    cord(head,cocoa,[[side*.31,.308,.633],[side*.39,.33,.595],[side*.45,.313,.56]],.023);
  }
  // Couture centrale et museau brodé.
  for(let i=0;i<5;i++){
    const a=.57+i*.16;
    box(head,0x804323,0,.82*Math.sin(a),.72*Math.cos(a),.028,.074,.03,.012).rotation.x=-a;
  }
  ball(head,biscuit,0,-.233,.626,.42,.305,.17);
  ball(head,cocoa,0,-.142,.792,.151,.092,.064);
  ball(head,0xffd7b6,-.05,-.12,.85,.024);
  cord(head,cocoa,[[0,-.19,.802],[0,-.277,.8],[.014,-.318,.794]],.018);
  cord(head,cocoa,[[-.14,-.297,.78],[0,-.353,.79],[.14,-.297,.78]],.018);
  // Les yeux ont leur propre pivot pour le clignement.
  head.remove(eyes);
  batch(head);batch(eyes);head.add(eyes);
  batch(body);
  const shirt=group(room,-1.18,.015,0);
  const cloth=group(shirt);
  const timiEyes=group(shirt);
  makeTimi(cloth,timiEyes);
  batch(timiEyes);
  batch(cloth);
  const badge=timiBadge(shirt);
  const shades = [shirt,bear].map(model=>{
    const shade=shadow.clone();
    shade.visible=true;
    shade.position.set(model.position.x,.021,.2);
    shade.scale.set(2.12,1,1.48);
    room.add(shade);
    return shade;
  });
  return {room,eye,bear,head,eyes,arms,shirt,timiEyes,badge,shades};
}
function drawTeddy(dt) {
  const shot=teddyStudio;
  // Quand les deux amis dorment, garder la pose jusqu’au prochain réveil.
  if (shot.t>=1.4 && teddyPart==="thanks" && shot.width===innerWidth && shot.height===innerHeight) return;
  frameSet(shot,3.04,5.38,1.32);
  if(teddyPart!=="thanks" || shot.t<1.4) shot.t+=dt;
  const t=shot.t;
  const close=teddyPart==="thanks" ? T.MathUtils.smootherstep(t,0,.8) : 0;
  const shaking=teddyPart==="hot" || teddyPart==="dry";
  const tilt=shaking ? .16*Math.sin(t*17)*Math.max(0,1-t/1.25) : 0;
  shot.head.rotation.set(.025*Math.cos(2*t),-.25+tilt,.065+.19*close);
  const blink=Math.max(0,1-Math.abs((t%3.4)-1.59)/.102);
  shot.eyes.scale.y=1-.94*Math.max(blink,close);
  const sleepy=teddyPart==="thanks" ? T.MathUtils.smootherstep(t,.55,1.2) : 0;
  const squint=Math.max(sleepy,1-Math.abs((t%4.1)-2.75)/.12);
  shot.timiEyes.scale.y=1-.946*squint;
  shot.timiEyes.position.y=1.2*(1-shot.timiEyes.scale.y);
  shot.bear.position.x=1.05-.32*close;
  shot.bear.scale.y=1+.013*Math.sin(t*3.5);
  shot.arms[0].rotation.z=-.23-.98*close;
  shot.arms[0].rotation.x=-.37-.76*close;
  const wave = teddyPart === "little" || teddyPart === "forgive" || shot.hint === 1;
  const greeting = wave ? T.MathUtils.smootherstep(t,0,.46)*(1-T.MathUtils.smootherstep(t,1.55,2.2)) : 0;
  shot.arms[1].rotation.z=.24+.07*Math.cos(t*3)+greeting*(1.8+.28*Math.sin(12*t));
  shot.arms[1].rotation.x=-.6*greeting;
  const accent = shot.hint === 0 ? .27*Math.max(0,1-t/1.2) : 0;
  const bounce=(.095+accent)*Math.abs(Math.sin(7*t))*(1-close);
  shot.shirt.position.set(-1.18+.46*close,.018+bounce,.31*close);
  shot.shirt.rotation.set(0,.18-.14*close,-.04-.14*close+.035*Math.sin(4*t));
  shot.badge.visible=!!s.teddy||teddyPart==="cold"||teddyPart==="thanks";
  shot.badge.scale.setScalar(teddyPart==="cold"?1+.36*Math.exp(-4*t)*Math.sin(15*t):1);
  shot.shades[0].position.x=shot.shirt.position.x;
  shot.shades[1].position.x=shot.bear.position.x;
  r.render(shot.room,shot.eye);
}
function teddyVisit(part="question",reviewDone=null) {
  const lines={
    little:["Timi","Deux tailles d’un coup ! Maintenant, j’habille le nounours de Timéo. Tiens, je te laisse un petit mot pour ton carnet."],
    forgive:["Timi","Trois ans que j’attendais ces mots… Bon, je lui pardonne. Mais si elle veut laver Nounours, je surveille le bouton !"],
    question:["Timi","Quel programme pour le pyjama de Nounours ? Touche-nous pour un indice ou utilise L1 / R1."],
    hot:["Timi","À chaud ? Je vais finir en nœud papillon pour sa souris ! Regarde le flocon."],
    dry:["Nounours","Le sèche-linge ? Je suis déjà assez ébouriffé, merci. Et si on suivait le flocon ?"],
    cold:["Timi","À froid, bien vu ! Avec cette étiquette recousue, même Bernadette ne pourra plus se tromper."],
    thanks:["Nounours","Bonne nuit, Timi. Tu me tiens chaud, même lavé à froid."],
  };
  if(!reviewDone && s.teddyPart!==part){
    s.teddyPart=part;
    saveCheckpoint();
  }
  const leave=()=>{
    if(reviewDone)return reviewDone();
    delete s.teddyPart;
    if (part === "little") s.timi = true;
    if (part === "forgive") {
      s.apology = "delivered";
      if (!s.coldWash || s.teddy) delete s.followTimi;
    }
    if(part==="thanks"){
      s.teddy=true;
      timi.badge.visible=true;
      s.timi=true;
      if(s.apology!=="message")delete s.followTimi;
    }
    saveCheckpoint();
    play();
  };
  const next=p=>()=>{
    if(p==="cold")sound("ring",-.32,.45);
    if(p==="thanks")sound("swish",.35,.23,-.15);
    teddyVisit(p,reviewDone);
  };
  const [who,text]=lines[part];
  const choice=part==="question";
  const actions=choice ? [
    ["À chaud",next("hot")],["À froid",next("cold")],["Sèche-linge",next("dry")],
    ["Plus tard",leave],
  ] : ["little","forgive","thanks"].includes(part) ? [[reviewDone?"Retour":"Ajouter au carnet",leave]]
    : part==="cold" ? [["Bonne nuit",next("thanks"),false]]
    : [["Réessayer",next("question")],["Plus tard",leave]];
  panel(who,"<p>"+text+"</p>"+(reviewDone?"":pendingNotice("Dialogue non enregistré")),
    actions,choice?leave:actions[0][1],"talk");
  $("panel").className=choice?"studio interview fourChoices":"studio interview";
  teddyPart=part;
  const shot=teddyStudio??=buildTeddy();
  shot.width=shot.t=0;
  shot.hint = null;
  if (choice) {
    $("panel").querySelector("p").setAttribute("aria-live","polite");
    flipNote = delta => askLaundryHint(delta < 0 ? 0 : 1);
  }
}

// Une demande d’indice garde le choix actif et le point de reprise.
function askLaundryHint(index) {
  const shot = teddyStudio;
  const who = index ? "Nounours" : "Timi";
  const line = index
    ? "Si on chauffe, mon pyjama va devenir un mouchoir. Et je n’ai même pas le nez qui coule !"
    : "Sur mon étiquette, le flocon de neige doit rester entier. Dans quelle eau ne fondra-t-il pas ?";
  const p = $("panel");
  p.querySelector("h2").textContent = who;
  p.querySelector("p").textContent = line;
  shot.hint = index;
  shot.t = shot.width = 0;
  studioPress = null;
  sound("turnTag",index ? .38 : -.38,.32);
  narrator.read(who,line,cfg.voice);
}

const labelRoute = [...timi.at, "Rapporte l’étiquette à Timi", "Timi"];
const timiRoute = [...timi.at, "Transmets les excuses à Timi", "Timi"];
function timiNote() {
  const pending = s.apology === "message" || (s.coldWash && !s.teddy);
  const buttons = [["Retour au carnet", book]];
  if (s.apology === "delivered")
    buttons.push(["Revoir le pardon", () => teddyVisit("forgive", timiNote)]);
  if(s.teddy) buttons.push(["Bonne nuit, Nounours",()=>teddyVisit("cold",timiNote)]);
  if (pending && world.visible && !stageBoss && !riding)
    buttons.push([
      s.followTimi ? "Reprendre l’enquête" : "Me guider vers Timi",
      () => {
        if (s.followTimi) delete s.followTimi;
        else s.followTimi = true;
        saveCheckpoint();
        play();
        centerCamera();
      },
    ]);
  panel(
    s.timi ? "Le petit mot de Timi" : "L’étiquette de Timi",
    (s.coldWash && !s.teddy ? "<p>Un flocon brodé ! Rapporte l’étiquette à Timi, près de la machine.</p>" : "") +
    (s.timi ? "<p>« Il y a trois ans, j’ai perdu deux tailles en un seul lavage. Depuis, je sers de pyjama au nounours de Timéo. Il ronfle, mais il ne me met jamais au sèche-linge. »</p>" : "<p>Le tee-shirt rouge se tient sur une serviette turquoise.</p>") +
      (s.apology === "message"
        ? world.visible
          ? "<p>Transmets les excuses de Bernadette à Timi, près de la machine.</p>"
          : "<p>De retour à la maison, retrouve Timi près de la machine.</p>"
        : s.apology === "delivered"
          ? "<p>« P.-S. Avec Bernadette, on a fait la paix. Programme délicat, promis ! »</p>"
          : ""),
    buttons,
    book,
  );
}
const timiMicro = {
  mission: "timi", label: "Micro de Timi", at: timiSpot,
  lines: () => [
    [
      "Timi",
      "Ici Téléplacard ! Berte, quand tu as vu le hublot, tu as eu peur de rétrécir comme moi ?",
    ],
    ["Berte", "Terriblement. Puis j’ai vu un nuage passer devant."],
    [
      "Micheline",
      "Un nuage ? Bernadette avait encore mis trop de lessive ?",
    ],
    ["Berte", "C’était le hublot de l’avion !"],
    [
      "Timi",
      "Note pour le prochain reportage… demander de quel hublot on parle.",
    ],
  ],
};
function savedVisitor(mission) {
  return mission === "timi" ? timiMicro : neighbours.find(n => n.mission === mission);
}
function askTimi(showTag=true) {
  const deliver = ["Elle est désolée.", () => teddyVisit("forgive")];
  if (showTag && s.coldWash && !s.teddy) {
    const apology = s.apology === "message";
    return panel(
      "Timi le tee-shirt",
      "<p>Mon étiquette ! Juste à temps pour la lessive de Nounours." +
        (apology ? " Et Bernadette, qu’est-ce qu’elle a dit ?" : "") + "</p>",
      [["Montrer le flocon", () => teddyVisit()],
        apology ? deliver : ["Autre chose…", () => askTimi(false)],
        ["À bientôt", play]],
      play, "talk",
    );
  }
  if (s.apology === "message")
    return panel(
      "Timi le tee-shirt",
      "<p>Alors, elle a dit quoi, la grande essoreuse ?</p>",
      [deliver, ["Plus tard", play]],
      play, "talk",
    );
  if (s.step === 12 && s.timi) {
    const guardian = foes.find((f) => !s.won.includes(f.id));
    const buttons = [
      ["Le micro de Timi", () => interview(timiMicro.lines(), 0, timiMicro)],
    ];
    if (guardian)
      buttons.push([
        "Un conseil ?",
        () =>
          say(
            "Timi",
            "Pour " + guardian.name + " ? " + guardians[guardian.id].tip,
          ),
      ]);
    buttons.push(["À bientôt", play]);
    return panel(
      "Timi le tee-shirt",
      s.apology === "delivered"
        ? "<p>Bernadette m’a prêté son micro. J’ai dû grimper sur le bouchon de lessive !</p>"
        : "<p>Hé, les jumelles ! Une question pour Téléplacard ?</p>",
      buttons,
      play,
      "talk",
    );
  }
  panel(
    "Timi le tee-shirt",
    "<p>Hé ! Plus bas ! Voilà. J’étais à ta hauteur, il y a trois ans…</p>",
    [
      ["Tu as rétréci ?", () => teddyVisit("little", s.timi ? play : null)],
      [
        "Un conseil pour le Kraken ?",
        () =>
          say(
            "Timi",
            "Regarde le cercle de flèches. Quand la vague arrive à tes pieds, saute ! Moi, je passe dessous en rentrant le ventre.",
          ),
      ],
      ["À bientôt", play],
    ],
    play,
    "talk",
  );
}
function npc(i) {
  let [x, z] = missions[i],
    a = group([9, 10].includes(i) ? ocean : world, x, 0, z);
  if (i === 0) {
    for (let k of [-1, 1])
      box(a, "#386eb3", k * 0.38, 0.7, 0, 0.68, 1.4, 0.74, 0.19);
    box(a, "#4279bb", 0, 1.61, 0, 1.54, 1.22, 0.84, 0.18);
    box(a, wood, 0, 2.14, 0, 1.59, 0.23, 0.87);
    box(a, gold, 0, 2.14, 0.45, 0.38, 0.28, 0.1);
    // Revers et surpiqûres d’Albert.
    for (const k of [-1, 1]) {
      box(a, "#6c9dd5", k * 0.38, 0.17, 0, 0.72, 0.26, 0.79, 0.085);
      box(a, 0x326193, k * 0.42, 0.74, 0.366, 0.45, 0.44, 0.072, 0.075);
      for (let j = -1; j <= 1; j++)
        box(
          a,
          cream,
          k * 0.42 + 0.12 * j,
          0.89,
          0.408,
          0.075,
          0.02,
          0.02,
          0.008,
        );
      box(a, 0x315a83, k * 0.54, 2.14, 0.45, 0.12, 0.295, 0.054);
    }
    box(a, wood, 0, 2.14, 0.504, 0.24, 0.14, 0.034);
    box(a, cream, -0.065, 2.14, 0.533, 0.18, 0.035, 0.025);
    face(a, 1.59, 0.43, 1.6);
  }
  if (i === 1) {
    box(a, "#ffa852", 0, 1.2, 0, 1.5, 2, 0.75, 0.22);
    for (let k of [-1, 1])
      box(a, "#ffa852", k, 1.79, 0, 0.8, 0.83, 0.69).rotation.z = k * -0.48;
    for (const k of [-1, 1])
      box(
        a,
        0xffecc4,
        k * 1.28,
        1.645,
        0,
        0.145,
        0.84,
        0.704,
        0.06,
      ).rotation.z = -k * 0.48;
    const collar = ring(a, 0x954b49, 0, 2.17, 0, 0.377, 0.083);
    collar.rotation.x = pi / 2;
    collar.scale.y = 0.74;
    ball(a, ink, 0, 2.187, 0, 0.35, 0.045, 0.25);
    box(a, 0xf07550, 0, 0.54, 0, 1.51, 0.15, 0.765);
    box(a, cream, 0, 0.75, 0, 1.51, 0.088, 0.765);
    flower(a, 0.38, 0.92, 0.42, 0.104);
    face(a, 1.49, 0.38, 1.6);
  }
  if (i === 2) {
    a.position.y = 1.6;
    for (let k of [-1, 1])
      box(a, 0xffbb67, k * 0.14, 0.74, 0, 0.21, 1.48, 0.32).rotation.z =
        k * 0.18;
    ring(a, pink, 0, 0.65, 0.16, 0.29, 0.085);
    // Les trois mailles que Micheline reconnaît en examinant l’élastique.
    for (const [theta, color] of [[2.22, 0xff96ba], [1.76, 0xff96ba], [1.3, 0xfff8eb]]) {
      const stitch = ring(a, color, 0.29 * Math.cos(theta),
        0.65 + 0.29 * Math.sin(theta), 0.16, 0.091, 0.029);
      stitch.rotation.set(-pi / 2, 0, theta, "ZXY");
    }
    // Le fil rose bonbon se déroule jusque sur la serviette.
    cord(
      a,
      0xff2388,
      [
        [0.24, 0.79, 0.16],
        [0.55, 0.95, 0.18],
        [0.82, 0.81, 0.13],
        [0.68, 0.61, 0.21],
        [0.52, 0.77, 0.25],
        [0.74, 0.83, 0.28],
        [0.82, 0.39, 0.33],
        [0.39, 0.09, 0.41],
        [0.68, 0.038, 0.6],
        [1.06, 0.04, 0.37],
        [1.37, 0.04, 0.48],
      ],
      0.042,
    );
  }
  if (i === 6) {
    box(a, 0xc8834a, 0, 1, 0, 2, 2, 1.6, 0.38);
    for (let j = 0; j < 6; j++)
      box(a, 0xefaf66, 0, 0.22 + j * 0.33, 0, 2.08, 0.12, 1.68);
    face(a, 1.17, 0.87, 2);
    box(a, ink, 0, 2, 0, 2.6, 0.23, 1.95);
    box(a, ink, 0, 2.35, 0, 1.8, 0.77, 1.45);
    box(a, 0xb83969, 0, 2.23, 0, 1.835, 0.21, 1.49);
    const ticket = group(a, -0.47, 2.492, 0.753);
    ticket.rotation.z = 0.24;
    box(ticket, cream, 0, 0, 0, 0.54, 0.38, 0.04, 0.02);
    for (let j = 0; j < 3; j++)
      box(
        ticket,
        ink,
        0,
        0.08 - j * 0.08,
        0.024,
        0.37 - 0.05 * j,
        0.034,
        0.01,
        0.005,
      );
    const mic = group(a, 1.12, 1, 0.7);
    mic.rotation.z = -0.34;
    box(mic, ink, 0, 0, 0, 0.16, 0.86, 0.16);
    box(mic, 0xe83975, 0, 0.23, 0, 0.43, 0.29, 0.35);
    ball(mic, 0x3f3653, 0, 0.56, 0, 0.236, 0.29, 0.236);
    ball(mic, cream, 0, 0.23, 0.172, 0.07);
    ball(mic, cream, 0, -0.17, 0, 0.19, 0.2, 0.2);
    for (const k of [-1, 1])
      box(a, wood, k * 0.75, 0.79, 0.815, 0.087, 1.39, 0.09);
  }
  if (i === 7) {
    box(a, cream, 0, 0.8, 0, 1, 1.56, 0.19);
    ring(a, wood, 0, 1.47, 0, 0.23, 0.044);
    // Recto et verso partagent le maillage de l’étiquette.
    const back = group(a, 0, 0.8, -0.1);
    back.rotation.y = pi;
    box(back, pink, 0, 0, 0, 0.9, 1.3, 0.03, 0.012);
    for (const side of [-1, 1]) {
      const cat = group(back, side * 0.165, side * 0.25 - 0.32, -0.875);
      embroiderKitten(cat);
      flower(back, -side * 0.23, side * 0.29, 0.04, 0.092);
    }
    luggageCode(a, 0, 1.034, 0.101, 1);
    for (let j = 0; j < 6; j++)
      box(a, ink, -0.33 + j * 0.13, 0.54, 0.11, 0.063, 0.6, 0.03);
  }
  if (i === 8) {
    box(a, ink, 0, 1, 0, 1.08, 2, 0.28, 0.14);
    box(a, teal, 0, 1.08, 0.15, 0.94, 1.64, 0.04);
    ball(a, cream, 0, 0.13, 0.15, 0.062);
    face(a, 1.1, 0.19, 1.2);
    box(a, ink, 0, 1.825, 0.179, 0.38, 0.047, 0.027);
    for (const k of [-1, 1])
      ball(
        a,
        k === 1 ? 0x1e956b : 0xd1385d,
        k * 0.223,
        0.52,
        0.182,
        0.118,
        0.118,
        0.03,
      );
  }
  if (i === 9 || i === 10) {
    a.position.y = i === 9 ? 1.59 : 0;
    beachWalls.push({
      left: x - 1.3,
      right: x + 1.3,
      top: z - 0.86,
      bottom: z + 0.86,
    });
    box(a, 0xe68c32, 0, 0.68, 0, 2, 1.36, 1, 0.19);
    ring(a, wood, 0, 1.39, 0, 0.3, 0.06);
    const sticker = group(a, 0.03, 0.67, 0.512);
    sticker.rotation.z = -0.185;
    box(sticker, cream, 0, 0, 0, 0.91, 0.49, 0.04, 0.03);
    luggageCode(sticker, 0, 0, 0.024, 0.86);
    flower(a, -0.28, 1.13, 0.51, 0.105);
    for (const k of [-1, 1])
      box(a, gold, k * 0.68, 0.86, 0.524, 0.265, 0.29, 0.09);
    for (let k of [-1, 1]) box(a, wood, k * 0.68, 0.69, 0, 0.18, 1.38, 1.03);
  }
  if (i === 11) sock(a);
  actors[i] = batch(a);
}
// Les détails de costume restent dans le maillage du gardien, sans rendu séparé.
function dressGuardian(a, id, c) {
  const pose = new Map();
  // Articuler ensemble les pièces ajoutées depuis le début du geste.
  function hinge(start, x, y, z, rotation) {
    const transform = new T.Matrix4()
      .makeTranslation(x, y, z)
      .multiply(rotation)
      .multiply(new T.Matrix4().makeTranslation(-x, -y, -z));
    for (const part of a.children.slice(start)) pose.set(part, transform);
  }
  const ice = 0xaff5ff,
    coral = 0xff7158,
    brass = 0xf5b744,
    plum = 0x4d2c66;
  if (id === 0) {
    // Tentacules retroussés et ventouses de savon.
    for (const k of [-1, 1]) {
      const arm = a.children.length;
      cord(
        a,
        c,
        [
          [k * 0.79, 0.45, 0],
          [k * 1.44, 0.5, 0.36],
          [k * 1.96, 0.96, 0.42],
          [k * 1.88, 1.34, 0.32],
        ],
        0.2,
      );
      for (const [x, y] of [
        [1.47, 0.55],
        [1.72, 0.7],
        [1.91, 0.96],
      ])
        ball(a, ice, k * x, y, 0.61, 0.1, 0.105, 0.049);
      ball(a, ice, k * 1.88, 1.38, 0.32, 0.218);
      hinge(arm, k * 0.79, 0.45, 0, new T.Matrix4().makeRotationZ(k * 0.62));
    }
    for (const [x, y, size] of [
      [-0.45, 2.36, 0.32],
      [0.04, 2.51, 0.4],
      [0.45, 2.34, 0.23],
      [0.43, 2.9, 0.12],
    ]) {
      ball(a, ice, x, y, 0, size);
      ball(
        a,
        0xffffff,
        x - size * 0.31,
        y + size * 0.4,
        size * 0.85,
        size * 0.23,
      );
    }
  } else if (id === 1) {
    // Aspirateur traîneau, flexible, brosse et voyant de mise en marche.
    ring(a, 0x9392a4, 0, 0.57, 0, 1.46, 0.17).rotation.x = pi / 2;
    for (const k of [-1, 1]) {
      ball(a, ink, k * 1.13, 0.5, 0, 0.32, 0.58, 0.6);
      ball(a, coral, k * 1.39, 0.5, 0, 0.1, 0.29, 0.32);
    }
    box(a, ink, 0, 2.42, 0, 1.06, 0.32, 0.62, 0.16);
    box(a, coral, 0, 2.62, 0.05, 0.64, 0.15, 0.44);
    const hose = a.children.length;
    cord(
      a,
      ink,
      [
        [-1, 0.89, 0.27],
        [-1.85, 0.84, 0.6],
        [-1.84, 0.54, 1.3],
        [-0.8, 0.4, 1.86],
        [0.2, 0.31, 1.81],
      ],
      0.164,
    );
    box(a, 0x304566, 0.28, 0.23, 1.85, 1.82, 0.36, 0.62, 0.14);
    box(a, ice, 0.28, 0.24, 2.15, 1.44, 0.08, 0.06);
    hinge(hose, -1, 0.89, 0.27, new T.Matrix4().makeRotationX(-0.39));
  } else if (id === 2) {
    // Motifs en yeux de paon et antennes perlées.
    for (const k of [-1, 1]) {
      cord(
        a,
        plum,
        [
          [k * 0.27, 2.2, 0.1],
          [k * 0.48, 2.82, 0.05],
          [k * 0.98, 3.04, 0.1],
        ],
        0.055,
      );
      ball(a, gold, k * 0.98, 3.04, 0.1, 0.135);
      const wing = a.children.length;
      for (const [x, y, w, h, tilt] of [
        [1.62, 1.86, 0.81, 1.42, 0.58],
        [1.52, 0.83, 0.61, 0.94, 1.12],
      ]) {
        ball(a, plum, k * x, y, -0.38, w, h, 0.18).rotation.z = -k * tilt;
        ball(a, 0xffb1cf, k * x, y, -0.28, w * 0.88, h * 0.9, 0.17).rotation.z =
          -k * tilt;
      }
      for (const [r, color, z] of [
        [0.43, brass, -0.11],
        [0.31, plum, -0.055],
        [0.16, ice, 0],
      ])
        ball(a, color, k * 1.99, 2.32, z, r, r, 0.06);
      ball(a, plum, k * 1.9, 0.64, -0.07, 0.19, 0.19, 0.07);
      hinge(wing, k * 0.74, 1.38, -0.38, new T.Matrix4().makeRotationY(k * 0.97));
    }
  } else if (id === 3) {
    // Couronne, manteau doublé et fermoir en bouton.
    ball(a, 0xad204d, 0, 0.99, -0.51, 1.89, 1.07, 0.74);
    for (const k of [-1, 1])
      cord(
        a,
        cream,
        [
          [k * 1.39, 1.11, 0.36],
          [k * 1.1, 0.74, 0.77],
          [k * 0.12, 0.49, 1.05],
        ],
        0.14,
      );
    ball(a, brass, 0, 0.52, 1.11, 0.28, 0.28, 0.08);
    for (const k of [-1, 1]) ball(a, ink, k * 0.094, 0.52, 1.19, 0.047);
    const crown = a.children.length;
    ring(a, gold, 0, 2.36, 0, 0.91, 0.16).rotation.x = pi / 2;
    for (let k = -1; k <= 1; k++) {
      mesh(a, new T.ConeGeometry(0.38, 0.83, 6), gold, k * 0.54, 2.8, 0.42);
      ball(a, k === 0 ? coral : ice, k * 0.54, 3.21, 0.42, 0.13);
    }
    hinge(crown, 0, 2.36, 0, new T.Matrix4().makeRotationY(0.65));
  } else {
    // Cornes enroulées et pattes du mouton de poussière.
    for (const k of [-1, 1]) {
      ball(a, ink, k * 0.61, 0.14, 0.32, 0.34, 0.26, 0.35);
      const ear = a.children.length;
      ball(a, cream, k * 1.21, 1.69, 0.34, 0.41, 0.28, 0.22).rotation.z =
        k * 0.32;
      hinge(ear, k * 0.99, 1.69, 0.34, new T.Matrix4().makeRotationZ(-k * 1.1));
      ring(a, brass, k * 1.16, 2.05, 0.52, 0.37, 0.14);
      ball(a, wood, k * 1.16, 2.05, 0.52, 0.23, 0.23, 0.12);
    }
    for (let k = -1; k <= 1; k++)
      ball(a, cream, k * 0.47, 2.38 - 0.12 * Math.abs(k), 0.51, 0.39);
  }
  return pose;
}
function monster(x, z, name, c, id) {
  let a = group(world, x, 0, z);
  ball(a, c, 0, 1.25, 0, 1.26, 1.18, 1.12);
  if (id !== 1)
    for (let i = 0; i < 10; i++) {
      let q = (i * tau) / 10;
      ball(
        a,
        c,
        1.19 * Math.sin(q),
        id === 0 ? 0.36 : 1.26 + Math.cos(q),
        id === 0 ? 1.19 * Math.cos(q) : 0,
        0.46,
        0.43,
        0.48,
      );
    }
  face(a, 1.45, 1.01, 2.55);
  batch(a, dressGuardian(a, id, c));
  const body = a.children[0];
  body.geometry.computeBoundingBox();
  const { min, max } = body.geometry.boundingBox;
  a.userData.outline = {
    radius: Math.max(-min.x, max.x, -min.z, max.z),
    height: max.y,
  };
  foes.push({ x, z, name, id, a, hp: 5 + id, max: 5 + id, timer: 1 });
}
// Une empreinte douce au sol sans calculer de carte d’ombres sur mobile.
function contactShadows() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext("2d");
  const fade = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  fade.addColorStop(0, "rgba(47,17,54,.41)");
  fade.addColorStop(0.57, "rgba(47,17,54,.25)");
  fade.addColorStop(1, "rgba(47,17,54,0)");
  ctx.fillStyle = fade;
  ctx.fillRect(0, 0, 64, 64);
  const material = new T.MeshBasicMaterial({
    map: new T.CanvasTexture(canvas),
    transparent: true,
    depthWrite: false,
  });
  const plane = new T.PlaneGeometry(1, 1).rotateX(-pi / 2);
  function patch(p, x, z, w, d, y = 0.052) {
    const a = mesh(p, plane, material, x, y, z);
    a.scale.set(w, 1, d);
    a.castShadow = a.receiveShadow = false;
    return a;
  }
  shadow = patch(scene, 0, 0, 1.9, 1.8);
  twinShadow = patch(world, 0, 0, 1.6, 1.5);
  twinShadow.visible = false;
  for (const parent of [ocean, world]) {
    const patches = group(parent);
    for (const f of floor)
      if (f.p === parent) patch(patches, f.x, f.z, 5.6, 4.3);
    if (parent === ocean)
      for (const [x, z] of beachPalms) patch(patches, x, z, 4, 3.1);
    else {
      for (const i of [0, 11]) patch(actors[i], 0, 0, 2.6, 1.8);
      for (const i of [1, 6, 7, 8]) {
        const pos = actors[i].position;
        patch(patches, pos.x, pos.z, 2.6, 1.8);
      }
      patch(patches, 0, 0, 1.4, 1.2);
      patch(patches, ...timi.at, 2, 1.6);
      for (const side of [-1, 1])
        for (let n = 0; n < 3; n++)
          patch(patches, side * 6.11, 21.15 + n * 2.85, 3.2, 4.5);
    }
    batch(patches);
    patches.children.forEach((a) => (a.castShadow = a.receiveShadow = false));
  }
}
function jose(parent = world, animated = false, magnifier = true) {
  const a = sock(parent, "#8ad6a1", animated, "mouche",magnifier);
  const cuff = animated ? group(a) : a;
  // Les mouches sur le revers distinguent José des jumelles.
  for (let i = 0; i < 6; i++) {
    const motif = group(cuff);
    motif.rotation.y = (i * tau) / 6;
    ball(motif, ink, 0, 1.66, 0.514, 0.036, 0.064, 0.025);
    for (const sign of [-1, 1])
      ball(
        motif,
        0xc4f4ff,
        0.05 * sign,
        1.69,
        0.525,
        0.055,
        0.03,
        0.015,
      ).rotation.z = sign * 0.55;
  }
  batch(cuff);
  const glasses = group(a);
  for (const side of [-1, 1]) {
    ball(glasses, 0x182141, 0.193 * side, 1.145, 0.535, 0.186, 0.159, 0.046);
    const rim = ring(glasses, gold, 0.193 * side, 1.145, 0.535, 0.183, 0.018);
    rim.scale.y = 0.87;
    ball(
      glasses,
      0x97d9ec,
      0.193 * side - 0.05,
      1.19,
      0.58,
      0.057,
      0.016,
      0.009,
    ).rotation.z = 0.62;
  }
  box(glasses, gold, 0, 1.15, 0.534, 0.12, 0.029, 0.035);
  const shirt = group(a);
  box(shirt, "#199baf", 0, 0.686, 0, 0.925, 0.548, 0.904, 0.14);
  for (const sign of [-1, 1]) {
    box(
      shirt,
      "#199baf",
      sign * 0.5,
      0.765,
      0,
      0.33,
      0.32,
      0.52,
      0.11,
    ).rotation.z = sign * 0.46;
    box(
      shirt,
      cream,
      sign * 0.135,
      0.891,
      0.461,
      0.302,
      0.103,
      0.034,
    ).rotation.z = sign * 0.51;
    flower(shirt, 0.28 * sign, 0.707, 0.474, 0.061);
  }
  for (const y of [0.72, 0.61]) ball(shirt, gold, 0, y, 0.464, 0.029);
  a.userData.gifts = { lunettes: batch(glasses), chemise: batch(shirt) };
  a.scale.setScalar(0.87);
  return a;
}
function showGift(actor = companion) {
  for (const [name, item] of Object.entries(actor.userData.gifts))
    item.visible = s.step >= 12 && (s.gift || "chemise") === name;
}

// Les quatre trous traversent la pièce. Le revers reste lisible même pendant
// un changement de caméra. Le liseré clair suit le biseau extérieur.
let buttonBatch;
const buttonPose = new T.Object3D(), buttonView = new T.Frustum(),
  buttonProjection = new T.Matrix4(), buttonBounds = new T.Sphere(new V(), .55);
function buildButtons() {
  const disc = new T.Shape();
  disc.absarc(0, 0, .372, 0, tau, false);
  for (const x of [-.104,.104])
    for (const y of [-.104,.104]) {
      const hole = new T.Path();
      hole.absarc(x, y, .063, 0, tau, true);
      disc.holes.push(hole);
    }
  const geometry = new T.ExtrudeGeometry(disc, {
    depth: .085, curveSegments: 10, bevelSegments: 1,
    bevelSize: .018, bevelThickness: .02,
  });
  geometry.center();
  const pos = geometry.attributes.position;
  const tint = new Float32Array(pos.count * 3);
  const edge = new T.Color(0xffeb9d), face = new T.Color(gold),
    core = new T.Color(0x94431d), rim = new T.Color(0xffaf23);
  for (let i = 0; i < pos.count; i++) {
    const radius = Math.hypot(pos.getX(i), pos.getY(i));
    const flat = Math.abs(pos.getZ(i)) > .06;
    const color = radius > .3 ? (flat ? edge : rim) : (flat ? face : core);
    color.toArray(tint, i * 3);
  }
  geometry.setAttribute("color", new T.BufferAttribute(tint, 3));
  const metal = new T.MeshStandardMaterial({
    vertexColors: true, metalness: .19, roughness: .37,
  });
  buttonBatch = new T.InstancedMesh(geometry, metal, 24);
  buttonBatch.instanceMatrix.setUsage(T.DynamicDrawUsage);
  buttonBatch.frustumCulled = false;
  buttonBatch.receiveShadow = true;
  world.add(buttonBatch);
  for (let i = 0; i < 24; i++) {
    const f = floor[i];
    stars.push({position: new V(f.x, f.h + .54, f.z), visible: !s.coins.includes(i)});
  }
}
function drawButtons() {
  cam.updateMatrixWorld();
  buttonView.setFromProjectionMatrix(buttonProjection.multiplyMatrices(
    cam.projectionMatrix, cam.matrixWorldInverse));
  let count = 0;
  for (let i = 0; i < stars.length; i++) {
    const star = stars[i];
    // La caméra masque la pile et son bouton ensemble. Sur la carte,
    // le bouton reste disponible tant que Micheline ne l’a pas ramassé.
    if (!star.visible || !floor[i].stack.visible) continue;
    buttonBounds.center.copy(star.position);
    if (!buttonView.intersectsSphere(buttonBounds)) continue;
    const t = 2.2 * time + i * 1.8;
    buttonPose.position.copy(star.position);
    buttonPose.rotation.set(-.28, angle + .55 * Math.sin(t), .12 * Math.cos(t), "YXZ");
    buttonPose.scale.setScalar(i === s.pin ? 1.16 + .08 * Math.sin(2*t) : 1);
    buttonPose.updateMatrix();
    buttonBatch.setMatrixAt(count++, buttonPose.matrix);
  }
  buttonBatch.count = count;
  if (count) buttonBatch.instanceMatrix.needsUpdate = true;
}
function init() {
  scene = new T.Scene();
  cam = new T.PerspectiveCamera(54, 1, 0.08, 130);
  r = new T.WebGLRenderer({
    canvas: $("view"),
    antialias: true,
    powerPreference: "high-performance",
  });
  $("view").addEventListener("webglcontextrestored", resize);
  r.shadowMap.enabled = !touch;
  r.shadowMap.type = T.PCFSoftShadowMap;
  resize();
  texture();
  scene.fog = new T.FogExp2(0xffe4cf, 0.022);
  scene.background = scene.fog.color;
  sky = new T.HemisphereLight(0xfff0db, 0xd4b2ef, 1.85);
  scene.add(sky);
  sun = new T.DirectionalLight(0xffdfac, 2.05);
  scene.add(sun, sun.target);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, {
    left: -14,
    right: 14,
    top: 14,
    bottom: -14,
    near: 0.1,
    far: 65,
  });
  sun.shadow.normalBias = 0.035;
  sun.shadow.bias = -0.00045;
  scenery();
  // Les serviettes de Tahiti sont déjà construites. Leur hauteur ne doit
  // pas déplacer les mâts et câbles de la maison avant le premier place().
  ocean.visible = false;
  extras();
  [0, 1, 2, 6, 7, 8, 9, 10, 11].forEach(npc);
  monster(...guardianSpots[0], "Kraken de mousse", 0x9075df, 0);
  monster(...guardianSpots[1], "Aspirator 3000", 0x53769d, 1);
  monster(...guardianSpots[2], "Reine des mites", 0xc269aa, 2);
  monster(...guardianSpots[3], "Seigneur des orphelines", 0x673771, 3);
  monster(...guardianSpots[4], "Mouton de poussière", 0x997d89, 4);
  buildButtons();
  P = new V();
  hero = group(scene);
  companion = jose();
  littleShirt();
  contactShadows();
  shield = ball(
    scene,
    new T.MeshBasicMaterial({
      color: 0x80eaff,
      transparent: true,
      opacity: 0.28,
    }),
    0,
    0,
    0,
    1.38,
  );
  shield.castShadow = false;
  halo = ring(
    scene,
    new T.MeshBasicMaterial({ color: 0xffdd85 }),
    0,
    0,
    0,
    1,
    0.052,
  );
  halo.rotation.x = pi / 2;
  marker = group(scene);
  mesh(
    marker,
    new T.OctahedronGeometry(0.34),
    new T.MeshBasicMaterial({ color: 0xffba24 }),
    0,
    0,
    0,
  );
  ring(marker, cream, 0, 0, 0, 0.48, 0.039);
  thread = effectBatch(
    55,
    new T.SphereGeometry(1, 7, 5),
    new T.MeshBasicMaterial({ color: 0xff337d }),
  );
  sparkleMesh = effectBatch(
    60,
    new T.OctahedronGeometry(1),
    new T.MeshBasicMaterial(),
  );
  for (let i = 0; i < 60; i++) {
    sparkleMesh.setColorAt(i, new T.Color(i % 2 ? 0xffdc64 : 0xff72cf));
    spark.push({ position: new V(), v: new V(), visible: false });
  }
  place();
}
let stride = 0,
  gait = 0,
  landing = 0;
const outfitColors = ["#ff5287", "#48bcbc", "#af76e9", "#ffad35", "#313268"];
const outfitNames = ["Rose", "Turquoise", "Lavande", "Abricot", "Nuit étoilée"];
function costume() {
  const color = s.beachTrip || [9, 10].includes(s.step)
    ? "#ff88bb"
    : outfitColors[s.costume];
  if (hero.userData.color === color) {
    dressSatchel(hero.children[0]);
    return;
  }
  // Seules les géométries fusionnées de ce costume lui appartiennent.
  hero.traverse((part) => {
    if (part.isMesh) part.geometry.dispose();
  });
  hero.clear();
  dressSatchel(sock(hero, color, true));
  hero.userData.color = color;
}
// Le nœud du dernier modèle reprend les boucles et la fleur de l’atelier.
// Chaque costume possède sa géométrie, libérée avec lui au changement de tenue.
const bowTones = [
  [0xc52b63, 0xff91bc, pink],
  [0x006c83, 0x97ffec, 0x19c6be],
  [0x622195, 0xefd6ff, 0xaa69ef],
  [0xbe5409, 0xfff493, 0xffb627],
];
function dressSatchel(body) {
  const enabled = s.stitches === 3;
  let bow = body.userData.bow;
  if (enabled && !bow) {
    bow = group(body, 0.26, 0.59, -0.61);
    bow.rotation.y = pi;
    for (const side of [-1, 1]) {
      const loop = group(bow, side * 0.132, 0.046, 0);
      loop.rotation.z = side * 0.36;
      ring(loop, 0xc52b63, 0, 0, 0, 0.088, 0.034).scale.x = 1.43;
      ring(loop, 0xff91bc, 0, 0, 0.024, 0.088, 0.017).scale.x = 1.43;
      const ribbon = group(bow, side * 0.078, -0.098, 0);
      ribbon.rotation.z = side * 0.46;
      box(ribbon, pink, 0, 0, 0, 0.091, 0.233, 0.03, 0.012);
      box(ribbon, cream, 0, -0.081, 0.018, 0.085, 0.017, 0.008, 0.003);
    }
    flower(bow, 0, 0, 0.048, 0.062);
    body.userData.bow = batch(bow);
  }
  if (!bow) return;
  bow.visible = enabled;
  if (!enabled) return;
  const index = Math.max(0, threadNames.indexOf(s.bowThread));
  const previous = bow.userData.tone || 0;
  if (previous === index) return;
  // Teindre les boucles et les rubans sans recréer le maillage ni toucher à la fleur.
  const attr = bow.children[0].geometry.attributes.color;
  const color = new T.Color();
  const tones = bowTones[index].map(hex => new T.Color(hex));
  for (let i = 0; i < attr.count; i++) {
    const hex = color.fromBufferAttribute(attr, i).getHex();
    const part = bowTones[previous].indexOf(hex);
    if (part >= 0) tones[part].toArray(attr.array, i * 3);
  }
  attr.needsUpdate = true;
  bow.userData.tone = index;
}
// Un seul maillage partagé par les deux représentations de Berte.
let tiareModel;
function dressBerte(body) {
  if (!body) return;
  dressSatchel(body);
  if (s.bestRings !== 12) {
    if (body.userData.tiare) body.userData.tiare.visible = false;
    return;
  }
  if (!tiareModel) {
    const band = new T.Group();
    ring(band, "#26836a", 0, 0, 0, 0.425, 0.049).rotation.x = pi / 2;
    for (let i = 0; i < 8; i++) {
      const sprig = group(band);
      sprig.rotation.y = (tau * i) / 8;
      const bloom = group(sprig, 0, 0.025, 0.432);
      bloom.rotation.x = -0.55;
      const leaf = ball(
        bloom,
        "#50b782",
        0.148,
        0.054,
        -0.024,
        0.064,
        0.138,
        0.032,
      );
      leaf.rotation.z = -0.78;
      for (let k = 0; k < 7; k++) {
        const a = (tau * k) / 7;
        const petal = ball(
          bloom,
          i % 2 ? "#ffb737" : "#fff9da",
          0.089 * Math.cos(a),
          0.089 * Math.sin(a),
          0.025,
          0.08,
          0.042,
          0.023,
        );
        petal.rotation.z = a + 0.28;
      }
      ball(bloom, i % 2 ? "#ab2448" : "#ff992e", 0, 0, 0.048, 0.052);
    }
    tiareModel = batch(band);
    // Le revers côtelé dépasse le rayon de la bande. Les fleurs doivent
    // rester visibles de face comme de dos, même pendant la course.
    tiareModel.position.y = 1.91;
    tiareModel.scale.setScalar(1.16);
    tiareModel.rotation.z = 0.08;
  }
  if (!body.userData.tiare) {
    body.userData.tiare = tiareModel.clone();
    body.add(body.userData.tiare);
  }
  body.userData.tiare.visible = true;
}
function animateTwin(dt) {
  const { eyes, arms } = buddy.userData;
  const blink = (time + 1.65) % 4.15;
  eyes.scale.y = 1 - 0.94 * Math.max(0, 1 - Math.abs(blink - 0.09) / 0.09);
  arms.forEach((arm, i) => {
    const side = i ? 1 : -1;
    arm.rotation.z = T.MathUtils.damp(
      arm.rotation.z,
      side * (riding ? 1.94 : twinVy ? 1.08 : 0.05 * Math.cos(time * 3.3)),
      16,
      dt,
    );
    arm.rotation.x = side * twinGait * 0.68 * Math.sin(twinStride);
  });
  buddy.rotation.z = 0.09 * twinGait * Math.sin(twinStride);
}
function animateHero(dt, talk) {
  const body = hero.children[0],
    { eyes, arms } = body.userData;
  const blink = (time + 0.32) % 3.67;
  eyes.scale.y = 1 - 0.95 * Math.max(0, 1 - Math.abs(blink - 0.09) / 0.09);
  const spread = riding ? 1.94 : jumps ? 1.04 : attack > 0.12 ? 0.98 : 0;
  arms.forEach((arm, index) => {
    const side = index === 0 ? -1 : 1;
    const raise =
      talk && index === 1 ? 1.3 + 0.23 * Math.sin(time * 6) : spread;
    arm.rotation.z = T.MathUtils.damp(
      arm.rotation.z,
      side * (raise + 0.04 * Math.cos(time * 3)),
      16,
      dt,
    );
    arm.rotation.x = side * (talk ? 0 : gait) * 0.68 * Math.sin(stride);
  });
  const stretch =
    clamp(vy * 0.012, -0.09, 0.11) -
    landing * 0.14 +
    0.015 * Math.sin(time * 4);
  hero.scale.set(1 - stretch * 0.42, 1 + stretch, 1 - stretch * 0.42);
  landing = Math.max(0, landing - dt * 5);
}
import { mobileResolution } from "./resolution.mjs";
const quality = mobileResolution();
function resize() {
  if (!r) return;
  quality.reset();
  const ratio = touch
    ? quality.ratio(devicePixelRatio)
    : Math.min(devicePixelRatio, 1.6);
  r.setDrawingBufferSize(innerWidth, innerHeight, ratio);
  if (sewingRoom) sewingRoom.width = 0;
  if (fitting) fittingRoom.width = 0;
  if (inspectingShell) shellGallery.width = 0;
  if (onAir) studio.width = 0;
  if (interviewing && !portraitPart) morning.width = 0;
  if (reviewingTag) tagStudio.width = 0;
  if (cartPart) cartScene.width = 0;
  if (joseSpeaking) joseScene.width = 0;
  if (reunionPart) reunionScene.width = 0;
  if (viewingCard) postcardSet.width = 0;
  if (watchingProof) proofScene.width = 0;
  if (portholeScene) portholeScene.width = 0;
  if (washPanel) washScene.width = 0;
  if (teddyStudio) teddyStudio.width = 0;
  if (witnessScene) witnessScene.width = 0;
  if (advising) adviceRoom.width = 0;
  // Un geste commencé dans l’ancienne orientation ne change pas de page.
  noteGesture = null;
  if (studioPress?.turn) cancelDisplayTurn(studioPress.turn);
  if (insideWasher || washPanel || teddyPart || viewingCard || pairRound || portraitPart) studioPress = null;
  if (pairStudio) pairStudio.width = 0;
  if (portraitStudio) portraitStudio.width = 0;
  if(photoSession)photoSet.width=0;
  if(alarmRound){studioPress=null;alarmRound.width=0;}
  if (lesson) {
    studioPress = null;
    lesson.w = 0;
    drawLesson(0);
  }
  dialogueSpace = 0;
  cam.aspect = innerWidth / innerHeight;
  if (drum) cam.zoom = drumZoom();
  cam.updateProjectionMatrix();
}
window.onresize = resize;
function place() {
  climbCuePlayed = false;
  for (const [i, a] of stars.entries()) a.visible = !s.coins.includes(i);
  optionalTarget = null;
  shortcut = null;
  combatView = 0;
  combatOffset.set(0, 0, 0);
  riding = null;
  trolley.visible = twinTrolley.visible = false;
  twinPath = null;
  guidance = null;
  const location = s.beachTrip ?? s;
  const island = !!s.beachTrip || [9, 10].includes(s.step);
  world.visible = !island;
  ocean.visible = island;
  placeAlbert();
  showPeg(actors[6],!!s.peg);
  timi.badge.visible=!!s.teddy;
  showSignature(actors[1], s.signature);
  showGift();
  actors[11].visible = s.step === 11;
  buddy.visible = s.step >= 12 && !island;
  refreshShells();
  dressBerte(buddy);

  gait = landing = stride = 0;
  P.set(...(location.pos || [0, 0.05, 20]));
  const relocated = blocked(P.x, P.z);
  safeSpawn();
  const surface = ground(P.x, P.z);
  P.y = Math.max(surface, P.y);
  const flight =
    !relocated && (P.y > surface || location.flight?.vy > 0) ? location.flight : null;

  hero.position.copy(P);
  shadow.position.set(P.x, ground(P.x, P.z) + 0.019, P.z);
  angle = location.view?.yaw ?? 0;
  pitch = location.view?.pitch ?? 0.38;
  if (buddy.visible) positionTwin();
  vy = flight?.vy ?? 0;
  jumps = flight?.jumps ?? 0;
  if (!s.beachTrip && s.detour) {
    const { id, x, z, step } = s.detour;
    const target = objective();
    if (
      !relocated &&
      world.visible &&
      step === s.step &&
      target?.[0] === x &&
      target?.[1] === z &&
      rails[id]
    )
      shortcut = railGuide(rails[id], target);
    else delete s.detour;
  }
  health = 5;
  costume();
  stageBoss = null;
  clearAttacks();
  foes.forEach((f) => {
    f.a.visible = !s.won.includes(f.id) && (f.id !== 0 || s.step === 4);
    f.hp = f.max;
  });
}
function ground(x, z) {
  let y = 0.05;
  for (let f of floor)
    if (f.p.visible && Math.abs(f.x - x) < f.w && Math.abs(f.z - z) < f.d)
      y = Math.max(y, f.h);
  return y;
}
function dist(x, z) {
  return Math.hypot(P.x - x, P.z - z);
}
function burst(pos) {
  for (let a of spark) {
    a.visible = true;
    a.position.copy(pos);
    a.v.set(Math.random() * 8 - 4, Math.random() * 7, Math.random() * 8 - 4);
    a.life = 0.55 + Math.random() * 0.55;
  }
}
let keys = {},
  held = {},
  axis = [0, 0],
  nativePad = null, // Renseigné par le pont Android.
  spareButtons = [],
  old = [],
  menuBack,
  remap = null;
let phoneScene = null,
  voicemail = false,
  comparingThread = false,
  tagBack = false,
  tagTurn = 0,
  watchingProof = false,
  watchingFlight = false,
  reviewingTag = false,
  witnessPart = null,
  showingBow = false,
  sewing = false,
  stitchStatus = null,
  stitchButtons = null,
  dialogueSpace = 0;
let cycleRoom = null,
  cyclePin = null,
  flipNote = null,
  noteGesture = null;
let voiceSample, voiceNotice;
// La liste des voix arrive parfois après l’ouverture des réglages Android.
window.speechSynthesis?.addEventListener?.("voiceschanged", () =>
  voiceNotice?.(),
);
function resumeInfo() {
  if (loadReport.source === "unreadable") return "Lecture impossible";
  if (loadReport.source === "backup") return "Copie de secours";
  if (s.visit) {
    if (s.visit.draft) return "Écusson du témoin";
    if (s.visit.timeo) return "Timéo · " + (s.visit.line + 1) + "/" + timeoMessage.length;
    const visitor = savedVisitor(s.visit.mission);
    if (visitor) return visitor.label + " · " + (s.visit.line + 1) + "/" + visitLength(s.visit.mission, s.bestRings);
  }
  if (s.boarding) return "Vol de retour";
  if (s.reunion) return "Retrouvailles";
  if (s.shellLine != null) return "Écouter la mer · " + (s.shellLine + 1) + "/4";
  if (s.teddyPart === "little") return "Le petit mot de Timi";
  if (s.teddyPart === "forgive") return "Les excuses de Bernadette";
  if (s.teddyPart) return "Le pyjama de Nounours";
  if (s.pocket != null) return "Le hublot · " + (s.pocket+1) + "/3";
  if (s.enquiry) return s.step === 0 ? "Chez Albert" : s.step === 2 ? "Le fil rose" : "Chez Bernadette";
  if (s.witness) return "Le témoin";
  if (s.broadcast) {
    const cue = { question:"Preuve", lavender:"Réessayer", kitten:"Chaton", suitcase:"Valise" };
    return "Téléplacard · " + cue[s.broadcast];
  }
  if (s.tag) return s.tag === "drawing" ? "Dessin de Timéo" : "Étiquette PPT";
  if (s.call) return "Appel à Gérard · " + (callOrder.indexOf(s.call)+1) + "/" + callOrder.length;
  if (s.intro) return "Flash info · 6 h 30";
  if (s.washMode==="start" || (s.program && s.washMode!=="away"))
    return "Lavage · " + (s.program||0) + "/3";
  if (s.spin) return "Essorage · " + s.spin.passed + "/12";
  if (s.victory != null) return "Victoire · " + (s.victory===0 ? "Kraken" : "Gardien");
  if (s.fight) return "Combat · " + s.fight.hearts + " ♥";
  if (s.ride) return "Sur le fil";
  if (s.stitchDraft) return "Atelier · Maille " + (s.stitchDraft.length + 1) +
    "/" + stitchPatterns[s.stitches || 0].length;
  if (s.joseLine!=null) return s.joseLine>=5 ? "Les mouches de José" : "José · "+(s.joseLine+1)+"/5";
  if (s.pairs) return "Les paires de José · " + s.pairs.found.length / 2 + "/3";
  if (s.beachTrip?.found != null) return "Tahiti · " + shellSpots[s.beachTrip.found][2];
  if (s.beachTrip) return "Tahiti · Coquillages " + (s.shells?.length || 0) + "/3";
  if (s.pausedSpin) return "Maison · Essorage "+s.pausedSpin.passed+"/12";
  if (s.step === 12) return "Boutons · " + s.coins.length + "/24";
  if (s.step === 9 && s.pendingGift)
    return s.pendingGift === "lunettes" ? "José · Lunettes" : "José · Chemise";
  if (s.step === 9 || s.step === 10) return "Tahiti · " + (s.step + 1) + "/12";
  if (s.step || s.pos) return "Enquête · " + (s.step + 1) + "/12";
  return "";
}
function ui() {
  drillTap = null;
  advising = false;
  alarmRound=null;
  photoSession=null;
  if (lesson) {
    delete $("overlay").dataset.cue;
    for (const key of ["--demo-time","--demo-key","--board-x","--board-h"]) $("overlay").style.removeProperty(key);
    lesson = null;
    r.render(scene,cam);
  }
  jumpBuffer = 0;
  clearTimeout(voiceSample);
  voiceNotice = null;
  cycleRoom = null;
  cyclePin = null;
  flipNote = null;
  noteGesture = null;
  heldMenu = null;
  dialogueSpace = 0;
  voicemail = false;
  phoneScene = null;
  comparingThread = false;
  insideWasher = false;
  washPanel = false;
  teddyPart = null;
  tagBack = false;
  watchingProof = false;
  watchingFlight = false;
  reviewingTag = false;
  cartPart = null;
  joseSpeaking=false;
  witnessPart = null;
  pairRound = null;
  studioPress = null;
  showingBow = false;
  fitting = false;
  inspectingShell = false;
  sewing = false;
  stitchStatus = null;
  stitchButtons = null;
  interviewing = false;
  portraitPart = null;
  viewingCard = false;
  onAir = false;
  reunionPart = null;
  if (mode !== "play" && menuDirection !== null) old[menuDirection] = true;
  cameraTurn = null;
  $("overlay").hidden = ["play", "home"].includes(mode);
  $("hud").hidden = mode !== "play";
  $("mobile").hidden = mode !== "play" || !touch || lastPad;
  $("overlay").className = mode === "talk" ? "talk" : "";
  $("home").hidden = !!r;
  if (!r && mode === "home") {
    const info = resumeInfo();
    const check = ["backup", "unreadable"].includes(loadReport.source);
    $("start").textContent = "▶　" + (check ? "Vérifier" : info ? "Continuer" : "Jouer");
    $("start").classList.toggle("resume", !!info);
    if (info) {
      const subtitle = document.createElement("small");
      subtitle.textContent = info;
      $("start").append(subtitle);
    }
  }
  keys = {};
  held = {};
  drag = null;
  resetStick();
  narrator.clear();
}
function panel(title, body, buttons, back, type = "menu", speaker = title) {
  mode = type;
  ui();
  menuBack = back;
  let p = $("panel");
  p.className =
    type === "talk" && focus === "jose" && s.step === 12 && s.side
      ? "visit"
      : "";
  if (type === "talk" && focus === "main" && [2, 7].includes(s.step)) {
    p.className = "clue";
    comparingThread = s.step === 2 && buttons.length === 1;
  }
  p.innerHTML = "<h2>" + title + "</h2>" + body;
  if (p.querySelector(".sprintText")) p.classList.add("sprintCard");
  if (p.querySelector(".ringPreview")) p.classList.add("spinPause");
  if (p.querySelector(".ringPreview[role=img]")) p.classList.add("drill");
  for (let [label, cb, clickSound = true] of buttons) {
    let b = document.createElement("button");
    b.innerText = label;
    if (label === "Réessayer la sauvegarde") b.dataset.saveRetry = "";
    b.onclick = () => {
      audioStart();
      if (clickSound) sound("pop");
      cb();
    };
    p.append(b);
  }
  p.scrollTop = 0;
  if (p.querySelector("[data-resume-lane]")) bindPausedLanes(p);
  if (lastPad) p.querySelector("input,button:not([data-resume-lane])")?.focus();
  if (type === "talk" && !document.hidden)
    narrator.read(speaker, p.querySelector("p")?.textContent, cfg.voice);
}
function say(title, line, cb = play, txt = "Suite  ›") {
  panel(title, "<p>" + line + "</p>", [[txt, cb]], cb, "talk");
}
function play() {
  mode = "play";
  ui();
  document.activeElement?.blur();
}
function start() {
  audioStart();
  if (["backup", "unreadable"].includes(loadReport.source)) {
    const recovered = loadReport.source === "backup";
    return panel(
      recovered ? "Copie de secours retrouvée" : "Sauvegarde inaccessible",
      recovered
        ? "<p>La partie principale est indisponible. La copie de secours contient " +
            s.coins.length +
            " boutons et " +
            s.won.length +
            " victoires.</p>"
        : "<p>Impossible de lire la partie. Réessaie avant de commencer. Une nouvelle partie peut remplacer les données illisibles.</p>",
      [
        ["Réessayer", () => location.reload()],
        [
          recovered ? "Reprendre la copie" : "Commencer quand même",
          () => {
            // Entre l’alerte et la confirmation, la partie principale peut
            // redevenir lisible ou une autre fenêtre peut remplacer la copie.
            const retry = {};
            if (storage === undefined) {
              connectStorage();
              if (storage && saveStatus.settings) {
                cfg = readOptions(storage);
                applyTouchLayout();
              }
            }
            const restored = loadGame(storage, retry);
            if (recovered && retry.source === "unreadable") {
              return panel(
                "Copie inaccessible",
                "<p>Impossible de vérifier la copie. Recharge le jeu avant de reprendre.</p>",
                [["Recharger", () => location.reload()]],
                back,
              );
            }
            if (retry.source === "primary" || retry.source === "backup") {
              const sameCopy = recovered && retry.source === "backup" &&
                retry.backup === loadReport.backup;
              s = restored;
              loadReport = retry;
              if (!sameCopy) return start();
              // Une reprise dans un dialogue peut rester longtemps sans image
              // de jeu. Réparer dès la confirmation, avec le contrôle de conflit.
              save();
            } else if (recovered && retry.source === "empty") {
              return panel(
                "Copie effacée",
                "<p>La partie a été effacée depuis cette alerte. Recharge le jeu pour actualiser l’accueil.</p>",
                [["Recharger", () => location.reload()]],
                back,
              );
            }
            loadReport.source = "accepted";
            start();
          },
        ],
      ],
      back,
    );
  }
  if (!r)
    try {
      init();
    } catch (e) {
      console.error(e);
      return panel(
        "Affichage 3D indisponible",
        "<p>Active WebGL 2 et l’accélération graphique dans ton navigateur.</p>",
        [["Réessayer", () => location.reload()]],
      );
    }
  if (s.ride) {
    const { id, t, manual, twin } = s.ride;
    const rail = rails[id];
    delete s.ride;
    if (world.visible && rail && dist(rail.x, rail.z) < 1.9) {
      boardRail(rail, t);
      riding.manual = manual === true;
      if (twin && !blocked(twin[0], twin[2])) riding.twin.fromArray(twin);
      travel(0);
      play();
      hud();
      return;
    }
  }
  if (s.victory != null) return victoryLine(foes[s.victory]);
  if (s.fight) {
    const f = foes[s.fight.id];
    if (f.a.visible && world.visible && dist(f.x, f.z) <= encounterRange)
      return resumeEncounter(f);
    delete s.fight;
  }
  if(s.teddyPart) {
    if (world.visible && nearTimi(P.x, P.y, P.z)) {
      focus=timi;
      return teddyVisit(s.teddyPart);
    }
    delete s.teddyPart;
  }
  if (s.pocket != null) {
    focus = "main";
    return inspectPorthole(s.pocket,false,!!s.examinedPocket);
  }
  if (s.enquiry) {
    const [x,z] = missions[s.step];
    if (world.visible && dist(x,z)<2.55 && Math.abs(P.y-ground(x,z))<1.15) {
      focus = "main";
      return enquiry(s.enquiry,true);
    }
    delete s.enquiry;
  }
  if (s.step === 5 && s.spin) return resumeSpin();
  if (s.step === 5 && s.washMode!=="away" && (s.program || s.washMode==="start")) return puzzle();
  if (s.step === 1 && s.witness) {
    if (dist(...witnessSpot) < 2.55 && Math.abs(P.y - ground(...witnessSpot)) < 1.15) {
      focus = "main";
      return witness(s.witness);
    }
    delete s.witness;
  }
  if (s.step === 6 && s.broadcast) {
    if (dist(...broadcastSpot) < 2.55 && Math.abs(P.y - ground(...broadcastSpot)) < 1.15) {
      focus = "main";
      return broadcast(s.broadcast);
    }
    delete s.broadcast;
  }
  if (s.step === 7 && s.tag) {
    if (dist(...tagSpot) < 2.55 && Math.abs(P.y - ground(...tagSpot)) < 1.15) {
      focus = "main";
      return inspectTag(s.tag);
    }
    delete s.tag;
  }
  if (s.step === 8 && s.call) {
    if (
      dist(...missions[8]) < 2.55 &&
      Math.abs(P.y - ground(...missions[8])) < 1.15
    )
      return callGerard(s.call);
    delete s.call;
  }
  if (s.step === 9 && s.pendingGift) return previewGift();
  if (s.boarding) {
    if (dist(...boardingSpot) < 2.55 && Math.abs(P.y - ground(...boardingSpot)) < 1.15) {
      focus = "main";
      return returnFlight();
    }
    delete s.boarding;
  }
  if (s.reunion) {
    const [x, z] = missions[11];
    if (dist(x, z) < 2.55 && Math.abs(P.y - ground(x, z)) < 1.15) {
      focus = "main";
      return reunite(s.reunion);
    }
    delete s.reunion;
  }
  if (s.pairs) {
    focus = "jose";
    return playPairs();
  }
  if(s.joseLine!=null){
    focus="jose";
    return joseTalk(s.joseLine,true);
  }
  if (s.stitchDraft) return openWorkshop(() => readNotes(2));
  if (s.visit) {
    const visitor = savedVisitor(s.visit.mission);
    if (visitor && world.visible && nearbyVisitor(visitor)) {
      focus = visitor === timiMicro ? timi : visitor;
      if (s.visit.draft) return signShirt(s.visit.draft === "choice" ? undefined : s.visit.draft, true);
      return interview(s.visit.timeo ? timeoMessage : visitor.lines(), s.visit.line, visitor, true);
    }
    delete s.visit;
  }
  if (s.beachTrip?.found != null) return showFoundShell(s.beachTrip.found);
  if (s.shellLine != null) return listenToShell(s.shellLine);
  if (s.step || s.pos) return play();
  opening();
}
function resumeEncounter(f, fromLesson = false) {
  const {
    hearts,
    hp,
    phase = 0,
    spell: savedSpell,
    recharge: savedRecharge,
  } = s.fight;
  const shieldInfo = !savedSpell
    ? "Bouclier prêt"
    : savedSpell > savedRecharge
      ? "Bouclier actif · " + Math.ceil(savedSpell - savedRecharge) + " s"
      : "Bouclier prêt dans " + Math.ceil(savedSpell) + " s";
  function resume() {
    // Une nouvelle annonce laisse le temps de se repérer, sans tir en vol.
    health = hearts;
    spell = s.fight.spell ?? 0;
    recharge = s.fight.recharge ?? 3;
    inv = s.fight.inv ?? 0;
    attack = s.fight.attack ?? 0;
    dash = s.fight.dash ?? 0;
    // Le stick a été relâché pendant la fermeture. Garder le délai sans
    // projeter la joueuse dans une nouvelle direction à la reprise.
    dashStopped = dash > 0.69;
    f.hp = hp;
    combat(0);
    // Le placement d’exploration dépend de la caméra sauvegardée. Au réveil,
    // dégager la ligne de tir avant même que le premier pas soit simulé.
    if (buddy.visible && stageBoss === f) {
      const p = buddy.position;
      const side = combatFlank(P, s.fight.flank ?? twinSide(p));
      if (side !== P) {
        p.set(side.x, ground(side.x, side.z), side.z);
        buddy.rotation.y = Math.atan2(f.x - p.x, f.z - p.z);
      }
    }
    f.turn = phase;
    // Garder la fenêtre de riposte déjà gagnée après une salve.
    f.timer = s.fight.jammed ?? s.fight.cooldown ?? reactionTime;
    foamStrike = s.fight.foam === true;
    play();
    hud();
  }
  panel(
    f.name,
    "<p>Tes cœurs · " +
      hearts +
      " / 5　 Gardien · " +
      hp +
      " / " +
      f.max +
      "<br>" +
      shieldInfo +
      (s.fight.foam ? " · Frappe +1" : "") +
      "</p><p>" +
      (s.fight.jammed ? "Tuyau bouché !" : warningFor(f.id, phase)) +
      " En cas de repli, le gardien et toi récupérez tous vos cœurs.</p>",
    [
      ["Reprendre le combat", resume],
      ["Conseil de Timi", () => showLesson(f, null, resume)],
      ["Se replier au placard", retreatToCloset],
    ],
    resume,
  );
  $("panel").className = "resumeFight";
  if (fromLesson && lastPad) $("panel").querySelectorAll("button")[1].focus();
}
let morning = null,
  interviewing = false;
function opening(reviewDone = null) {
  // Le carnet peut rejouer le reportage sans modifier la partie.
  function mark(part) {
    if (reviewDone || s.intro === part) return;
    s.intro = part;
    save();
  }
  function showAnswer() {
    frameInterview(true);
    if (!reviewDone) dialogueNotice(true);
  }
  function done() {
    if (reviewDone) return reviewDone();
    delete s.intro;
    saveCheckpoint();
    play();
  }
  function question() {
    panel(
      "Téléplacard • 06 h 30",
      "<p>En direct de Plouf-les-Bains ! Berte a disparu après un attentat à la lessive senteur lavande. Micheline, que craignez-vous ?</p>",
      [
        ["Écouter Micheline", reply],
        ["Et hier soir ?", evening],
      ],
      reply,
      "talk",
    );
    frameInterview(false);
  }
  function evening() {
    mark("evening");
    panel(
      "Micheline",
      "<p>Hier soir, la maman de Timéo nous a mises dans la machine. Depuis que Timi le tee-shirt a rétréci, on se méfie du programme coton !</p>",
      [["Suite  ›", reply], ["Et Timi ?", timiStory]],
      reply,
      "talk",
    );
    showAnswer();
  }
  function timiStory() {
    mark("timi");
    function compare() {
      const shot = morning.measure;
      shot.from = shot.size;
      shot.to = shot.to === 1 ? .54 : 1;
      shot.elapsed = 0;
      morning.width = 0;
      $("panel").querySelectorAll("button")[1].textContent =
        shot.to === 1 ? "Après le lavage" : "Avant le lavage";
      sound(shot.to === 1 ? "petal" : "pop", -.38, .32);
    }
    panel(
      "Micheline",
      "<p>Il y a trois ans, Monsieur le Bac à linge ! On a retrouvé Timi dans la manche du pyjama de Timéo.</p>",
      [["Suite  ›", reply], ["Avant le lavage", compare, false]],
      reply, "talk",
    );
    showAnswer();
    morning.measure ??= buildMeasure(morning.room);
    const shot = morning.measure;
    shot.root.visible = true;
    morning.reporter.visible = false;
    shot.from = shot.size = 1;
    shot.to = .54;
    shot.elapsed = -.4;
    flipNote = compare;
  }
  function reply() {
    mark("reply");
    panel(
      "Micheline",
      "<p>Si je ne retrouve pas ma jumelle, je vais devoir faire la paire avec José, la chaussette à imprimé mouche ! Ou finir à la poubelle…</p>",
      [[finishLabel(), done], ["Décrire Berte", () => portrait("portrait")]],
      done,
      "talk",
    );
    showAnswer();
  }
  function finishLabel() {
    return reviewDone ? "Retour aux indices" : "Mener l’enquête";
  }
  function portrait(part) {
    mark(part);
    const identify = () => portrait("portrait");
    if (part === "fly") {
      say("Micheline", "La mouche ? C’est José ! Si vous diffusez ça, il va débarquer avec toute sa famille.", identify, "Rectifier le portrait");
    } else if (part === "kitten") {
      say("Micheline", "Oui ! Rose bonbon, des fleurs et un chaton sur le bout du pied. Quand on se touche les orteils, nos chatons se font un bisou.", done, finishLabel());
    } else {
      panel(
        "Monsieur le Bac à linge",
        "<p>Vite, avant le flash de Téléplacard ! Quel motif faut-il mettre sur l’avis de recherche ?</p>",
        [["Une mouche", () => portrait("fly")], ["Fleurs et chaton", () => portrait("kitten")]],
        reply,
        "talk",
      );
    }
    frameMotifs(part);
    if (!reviewDone) dialogueNotice(true);
    if (part !== "portrait") sound(part === "fly" ? "wings" : "petal", part === "fly" ? -.46 : .46, .36);
  }
  if (!reviewDone) {
    if (s.intro === "evening") return evening();
    if (s.intro === "timi") return timiStory();
    if (s.intro === "reply") return reply();
    if (["portrait", "fly", "kitten"].includes(s.intro)) return portrait(s.intro);
  }
  question();
}
function callGerard(resume, reviewDone = null) {
  function mark(part) {
    if (reviewDone || s.call === part) return;
    if (part) s.call = part;
    else delete s.call;
    saveCheckpoint();
  }
  // Le défilement ne valide jamais le départ, même à la dernière réplique.
  const lines = {question, describe, reveal, reaction, albert};
  const sequence = callOrder.map(part => lines[part]);
  function navigate(current) {
    phoneScene = current === reveal ? "lagoon" : current === albert ? "closet" :
      current === reaction ? "reply" : "receiver";
    $("panel").classList.add("interview","phoneCall");
    if (!reviewDone) dialogueNotice(true);
    flipNote = delta => {
      const nextLine = sequence[sequence.indexOf(current) + Math.sign(delta)];
      if (nextLine) nextLine();
    };
  }
  function reveal() {
    mark("reveal");
    say("Gérard", missions[8][4], reaction, "Retour au placard");
    showCard("appel");
    navigate(reveal);
  }
  const finish = reviewDone || next;
  const finishLabel = reviewDone ? "Retour aux indices" : "Jouer avec Berte";
  function albert() {
    mark("albert");
    say(
      "Albert",
      "Tu vois, Micheline, elle est en sécurité avec Gérard. Heureusement que Marie-Jeanne-Marguerite l’a appelé !",
      finish,
      finishLabel,
    );
    frameInterview(false, false, true);
    navigate(albert);
  }
  function reaction() {
    mark("reaction");
    panel(
      "Micheline",
      "<p>QUOI ?! BERTE EST À TAHITI ?!</p>",
      [[finishLabel, finish], ["Écouter Albert", albert]],
      finish,
      "talk",
    );
    frameInterview(true, true);
    navigate(reaction);
  }
  function describe() {
    mark("describe");
    panel(
      "Marie-Jeanne-Marguerite",
      "<p>La rose, avec des fleurs et des chatons. Timéo a retourné tous les tiroirs !</p>",
      [
        ["Écouter Gérard", reveal],
        ["Répéter la question", question],
      ],
      question,
      "talk",
    );
    frameInterview(false, true);
    navigate(describe);
  }
  function question() {
    mark("question");
    panel(
      "Marie-Jeanne-Marguerite",
      "<p>Chéri, tu n’aurais pas vu la deuxième chaussette rose de Timéo ?</p>",
      [
        ["Écouter Gérard", reveal],
        ["Préciser le motif", describe],
      ],
      reviewDone ||
        (() => {
          mark(null);
          play();
        }),
      "talk",
    );
    frameInterview(false, true);
    navigate(question);
  }
  if (callOrder.includes(resume)) return lines[resume]();
  if (!resume) sound("ring", -0.28, 0.42);
  question();
}
function phoneWaves(phone) {
  const waves = [];
  for (const side of [-1, 1])
    for (let i = 0; i < 2; i++) {
      const wave = mesh(
        phone,
        new T.TorusGeometry(0.42 + i * 0.18, 0.037, 6, 18, 1.45),
        i ? cream : gold,
        side * 0.42,
        1.35,
        0,
      );
      wave.rotation.z = (side < 0 ? pi : 0) - 0.725;
      waves.push(wave);
    }
  return waves;
}
function frameInterview(answer, call = false, withAlbert = false) {
  morning ??= buildMorning();
  showPeg(morning.reporter,false);
  if (morning.measure) morning.measure.root.visible = false;
  morning.reporter.visible = !call && !withAlbert;
  morning.albert.visible = withAlbert;
  morning.phone.visible = call;
  morning.width = 0;
  morning.answer = answer;
  morning.t = 0;
  interviewing = true;
  $("panel").className = withAlbert
    ? "studio interview reassurance"
    : "studio interview";
}
function morningRoom() {
  const room = new T.Scene(),
    eye = new T.PerspectiveCamera(38, 1, 0.05, 80);
  room.background = new T.Color(0xffc38b);
  room.add(new T.HemisphereLight(0xffecd1, 0xa679a5, 1.64));
  for (const [x, y, z, color, intensity] of [
    [-3, 4, 4, 0xffe0bc, 1.82],
    [4, 2, -3, 0xffa45d, 3.1],
  ]) {
    const light = new T.DirectionalLight(color, intensity);
    light.position.set(x, y, z);
    room.add(light);
  }
  const set = group(room);
  box(set, "#4d9b9c", 0, -0.14, 0, 18, 0.28, 9);
  // Le cadre vertical dévoile le meuble sous le tapis et le haut des rideaux.
  box(set, 0x305365, 0, -4.25, 0, 17.9, 8, 8.34);
  box(set, 0xe9ae73, 0, -0.34, 4.19, 17.96, 0.12, 0.18, 0.04);
  for (let i = -2; i <= 2; i++) {
    const x = i * 3.56;
    box(set, 0x457f88, x, -1.21, 4.18, 3.45, 1.48, 0.11, 0.05);
    box(set, 0x376675, x, -1.21, 4.24, 3.16, 1.2, 0.06, 0.03);
    ball(set, 0xffbf6e, x, -1.12, 4.32, 0.18, 0.18, 0.13);
  }
  box(set, 0xffe6bc, 0, 5.42, -3.38, 18, 0.24, 0.34);
  box(set, 0x96605b, 0, 4.94, -2.84, 18, 0.12, 0.16, 0.05);
  for (let i = -10; i <= 10; i++)
    box(
      set,
      i % 2 ? 0xfbc680 : 0xfdd194,
      i * 0.8,
      0.01,
      1.07,
      0.75,
      0.024,
      0.068,
      0.01,
    );
  // Le village se découpe dans la fenêtre derrière les deux témoins.
  ball(set, 0xffefac, -0.2, 2.14, -6, 0.86, 0.86, 0.15);
  for (let i = -7; i <= 7; i++) {
    const x = i * 1.24,
      h = 0.77 + 0.35 * Math.cos(i * 2.4);
    box(set, i % 2 ? 0xb97d8e : 0x9988a8, x, h / 2, -5, 1.19, h, 0.6);
    box(set, 0x715481, x, h, -5, 1.29, 0.14, 0.73);
    box(set, 0x715481, x + 0.31, h + 0.18, -5, 0.14, 0.41, 0.3);
    for (const k of [-1, 1])
      box(
        set,
        0xffcf88,
        x + k * 0.29,
        h - 0.29,
        -4.68,
        0.19,
        0.23,
        0.045,
        0.01,
      );
  }
  for (const x of [-5, -2.85, 2.85, 5])
    box(set, 0xffe6bc, x, 2, -3.38, 0.17, 7, 0.26);
  box(set, 0xf3b179, 0, 0.16, -3.26, 18, 0.32, 0.72);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 12; i++)
      box(
        set,
        i % 2 ? "#3f7e91" : "#488e9f",
        side * (3.46 + i * 0.48),
        2.3,
        -2.86,
        0.74,
        5.2,
        0.66,
        0.33,
      );
    const pot = group(set, side * 3.12, 0.32, -2.88);
    box(pot, 0xb8554b, 0, 0.28, 0, 0.8, 0.65, 0.74, 0.16);
    box(pot, 0xed9565, 0, 0.59, 0, 0.9, 0.17, 0.82);
    for (let i = -3; i <= 3; i++) {
      const sprig = group(pot, i * 0.055, 0.56, 0);
      sprig.rotation.z = i * 0.204;
      const h = 1.12 + 0.12 * Math.cos(i * 3);
      box(sprig, 0x427958, 0, h / 2, 0, 0.035, h, 0.03, 0.01);
      for (let k = 0; k < 5; k++)
        ball(
          sprig,
          k % 2 ? 0x9860ae : 0xc17fce,
          0.042 * (k % 2),
          h + k * 0.105,
          0,
          0.088,
          0.123,
          0.087,
        );
    }
  }
  batch(set);
  return {room, eye};
}
// La toise reste fixe pour que le changement de taille soit lisible.
function buildMeasure(room) {
  const root = group(room, -1.07, .025, 0);
  const shirt = group(root);
  const eyes = group(shirt);
  const cloth = group(shirt);
  makeTimi(cloth,eyes);
  batch(cloth);
  batch(eyes);
  const ruler = group(root,-1.84,0,-.27);
  box(ruler,0x72384a,0,1.21,0,.43,2.42,.15,.06);
  box(ruler,0xffcb60,0,1.21,.08,.36,2.34,.025);
  for (let i=1;i<=23;i++) {
    const major = i%5===0;
    box(ruler,0x613742,major?0:.073,i*.1,.1,major ? .32 : .155,major ? .043 : .024,.03);
  }
  batch(ruler);
  const marker = group(root,-1.84,0,.53);
  box(marker,cream,0,0,0,.55,.13,.11,.045);
  ball(marker,0xd92755,.24,0,.02,.103);
  batch(marker);
  return {root,shirt,eyes,marker};
}
function drawMeasure(shot,dt,still) {
  shot.elapsed = still ? .72 : Math.min(.72,shot.elapsed + dt);
  const t = T.MathUtils.smootherstep(shot.elapsed,0,.72);
  const bend = Math.sin(pi*t);
  shot.size = T.MathUtils.lerp(shot.from,shot.to,t);
  shot.shirt.scale.set(shot.size*(1+.12*bend),shot.size,shot.size);
  shot.shirt.rotation.y = .23 + .42*bend;
  shot.marker.position.y = shot.size*2.09;
  shot.eyes.scale.y = 1-.9*bend**8;
}
function buildMorning() {
  const {room, eye} = morningRoom();
  const reporter = actors[6].clone();
  reporter.visible = true;
  reporter.scale.setScalar(0.83);
  reporter.position.set(-1.27, 0.02, 0);
  room.add(reporter);
  const guest = sock(room, "#ff5287", true);
  guest.position.set(1.1, 0.025, 0.04);
  for (const actor of [reporter, guest]) {
    const shade = shadow.clone();
    shade.visible = true;
    shade.position.set(actor.position.x, 0.018, 0.23);
    shade.scale.set(actor === reporter ? 2.48 : 1.76, 1, 1.52);
    room.add(shade);
  }
  const phone = actors[8].clone();
  phone.visible = false;
  phone.position.copy(reporter.position);
  room.add(phone);
  const waves = phoneWaves(phone);
  const albert = actors[0].clone();
  albert.visible = false;
  albert.position.copy(reporter.position);
  room.add(albert);
  return { room, eye, reporter, guest, phone, waves, albert };
}
// Deux tambours à broder sur le plateau du flash de 6 h 30.
let portraitStudio, portraitPart;
// Même tambour que l’avis de recherche, avec une branche de lavande
// pour la seconde émission. Seul le motif de gauche change.
function lavenderSprig(hoop) {
  for (const side of [-1,0,1]) {
    const stem = group(hoop,0,-.64,.12);
    stem.rotation.z = side*.43;
    const h = side ? 1.24 : 1.42;
    box(stem,0x356751,0,h/2,0,.037,h,.04,.015);
    for (let i=0;i<6;i++) {
      const sign = i%2 ? 1 : -1;
      const bud = ball(stem,i<3 ? 0x663296 : 0x9960dc,sign*.052,h-.42+i*.084,.05,.073,.108,.058);
      bud.rotation.z = -sign*.49;
    }
    for (const sign of [-1,1]) {
      const leaf = ball(stem,0x368668,.09*sign,.47,.01,.065,.23,.045);
      leaf.rotation.z = -.56*sign;
    }
  }
  cord(hoop,pink,[[-.17,-.44,.25],[0,-.48,.28],[.17,-.44,.25]],.036);
  ball(hoop,0xe52c65,0,-.46,.3,.07);
}
function makeHoop(room, design) {
  const kitten = design === "kitten";
  const hoop = group(room, kitten ? 1.38 : -1.38, 1.21, 0);
  const cloth = kitten ? "#ef5588" : design === "lavender" ? "#fff0cc" : "#509b98";
  ball(hoop, cloth, 0, 0, 0, 1.01, 1.01, .09);
  ring(hoop, wood, 0, 0, 0, 1.04, .085);
  ring(hoop, gold, 0, 0, .055, 1.015, .038);
  for (const k of [-1,1])
    box(hoop, gold, k*.12, 1.09, 0, .1, .22, .18, .023);
  box(hoop, cream, 0, 1.16, 0, .54, .065, .09);
  if (design === "lavender") lavenderSprig(hoop);
  else {
    const motif = group(hoop);
    const scale = kitten ? 2.86 : 3.15;
    motif.position.set(0, -.34 * scale, .12 - .9 * scale);
    motif.scale.setScalar(scale);
    if (kitten) {
      embroiderKitten(motif);
      for (const k of [-1,1]) flower(hoop, k*.54, k*.54, .11, .114);
    } else embroiderFly(motif);
  }
  return batch(hoop);
}
function buildPortrait() {
  const shot = morningRoom();
  shot.highlight = ring(shot.room,0xffed80,0,1.21,0,1.166,.048);
  shot.hoops = [null,makeHoop(shot.room,"kitten")];
  for (const x of [-1.38,1.38]) {
    const shade = shadow.clone();
    shade.visible = true;
    shade.position.set(x, .018, 0);
    shade.scale.set(1.95,1,1.1);
    shot.room.add(shade);
  }
  return shot;
}
function frameMotifs(part, report = false) {
  const shot = portraitStudio ??= buildPortrait();
  const design = report ? "lavender" : "fly";
  if (shot.hoops[0]) shot.hoops[0].visible = false;
  shot.hoops[0] = shot[design] ??= makeHoop(shot.room,design);
  shot.hoops[0].visible = true;
  shot.width = 0;
  shot.t = reducedMotion.matches ? .48 : 0;
  portraitPart = part;
  shot.highlight.visible = false;
  if (choosingMotif()) {
    const select = i => {
      const hoop = shot.hoops[i];
      shot.highlight.visible = !!hoop;
      if (hoop) shot.highlight.position.x = hoop.position.x;
      shot.width = 0;
    };
    $("panel").querySelectorAll("button").forEach((button,i) => {
      button.onfocus = () => select(i);
      button.onblur = () => select(-1);
      if (button === document.activeElement) select(i);
    });
  }
  interviewing = true;
  $("panel").className = "studio interview";
}
function choosingMotif() {
  return portraitPart === "portrait" || portraitPart === "question";
}
function drawPortrait(dt) {
  const shot = portraitStudio;
  if (shot.width === innerWidth && shot.height === innerHeight &&
      (choosingMotif() || shot.t >= .48)) return;
  frameSet(shot, 3.14, 5.83, 1.36);
  const t = shot.t += dt;
  const focus = portraitPart === "kitten" ? 1 : choosingMotif() ? -1 : 0;
  const ease = T.MathUtils.smootherstep(t,0,.48);
  shot.hoops.forEach((hoop, index) => {
    const side = index ? 1 : -1;
    const emphasis = focus < 0 ? 0 : ease * (index === focus ? 1 : -1);
    hoop.position.z = .48 * emphasis;
    hoop.position.y = 1.21 + Math.max(0, emphasis) * .1;
    hoop.rotation.y = -side * (.14 - emphasis * .1);
    hoop.rotation.z = index === focus
      ? (index ? .12 : .24) * Math.sin(t * 16) * (1 - ease) : 0;
  });
  if (shot.highlight.visible)
    shot.highlight.rotation.y = shot.highlight.position.x < 0 ? .14 : -.14;
  r.render(shot.room, shot.eye);
}
function drawInterview(dt) {
  if (portraitPart) return drawPortrait(dt);
  const { eye, room, reporter, guest, answer, phone, waves, albert } = morning;
  if (holdStudioPose(morning)) return;
  const t = morning.still ? 2.5 : (morning.t += dt);
  frameSet(morning, 2.82, morning.measure?.root.visible ? 7.25 : 5.9, 1.16);
  const ease = T.MathUtils.smootherstep(t, 0, 2.5);
  eye.position.x = (answer ? 0.32 : -0.34) * ease;
  eye.lookAt(answer ? 0.23 * ease : -0.16 * ease, 1.16, 0);
  reporter.rotation.set(
    0,
    0.32 + 0.075 * Math.sin(t * 2),
    answer ? -0.036 : 0.04 * Math.sin(t * 5),
  );
  guest.rotation.set(0, -0.46 + 0.14 * ease, 0.04 * Math.sin(t * 4));
  guest.userData.eyes.scale.y =
    1 - 0.95 * Math.max(0, 1 - Math.abs((t % 3.5) - 0.8) / 0.1);
  guest.userData.arms[1].rotation.z = answer
    ? 1.24 + 0.28 * Math.sin(6 * t)
    : 0.13;
  guest.userData.arms[0].rotation.z = -0.16;
  guest.position.y = 0.025;
  if (s.enquiry === "retort") {
    // Micheline se retourne vers le journaliste qui vient de rendre l’antenne.
    const turn = T.MathUtils.smootherstep(t, .08, .48);
    guest.rotation.y -= .48 * turn;
    guest.userData.arms[0].rotation.z -= .94 * turn;
    reporter.rotation.z += .14 * turn;
  }
  if (morning.measure?.root.visible) {
    drawMeasure(morning.measure,dt,morning.still);
    guest.userData.arms[0].rotation.z = -1.3 * morning.measure.size;
    guest.userData.arms[1].rotation.z = .12;
  }
  if (albert.visible) {
    // Albert se penche vers Micheline, qui baisse doucement les bras.
    const calm = T.MathUtils.smootherstep(t, 0, 1.35);
    albert.rotation.set(0.07 * Math.sin(t * 5), 0.49, -0.085 * calm);
    guest.userData.arms[1].rotation.z = 1.24 - 1.11 * calm;
    guest.userData.arms[0].rotation.z = -1.24 + 1.08 * calm;
    guest.rotation.y -= 0.27 * calm;
  }
  if (phone.visible) {
    phone.rotation.set(0, 0.28, answer ? 0 : 0.042 * Math.sin(20 * t));
    waves.forEach((wave, i) => {
      wave.visible = !answer && (i % 2 === 0 || Math.sin(10 * t) > 0);
    });
    if (answer) {
      guest.position.y += 0.32 * Math.sin(pi * Math.min(1, t / 0.53));
      guest.userData.arms[0].rotation.z = -1.24;
    }
  }
  r.render(room, eye);
}
function next() {
  sound("magic");
  burst(P);
  delete s.spin;
  delete s.program;
  delete s.enquiry;
  delete s.witness;
  delete s.broadcast;
  delete s.call;
  delete s.tag;
  delete s.boarding;
  s.step++;
  rememberPosition();
  if (s.step === 12) {
    showGift();
    positionTwin();
    actors[11].visible = false;
    placeAlbert();
    buddy.visible = true;
  }
  if (s.step === 4) foes[0].a.visible = true;
  if (s.step === 9 || s.step === 11) {
    delete s.followTimi;
    delete s.flight;
    delete s.view;
    s.pos = [0, 0.05, 20];
    place();
    burst(P);
  }
  save();
  play();
}
import { availableNotes } from "./casebook.mjs";
let proofScene = null;
// Accessoires fixes regroupés avec les serviettes au chargement du souvenir.
function laundryEvidence(linens) {
  const jug = group(linens, 1.96, 0.625, -0.46);
  jug.rotation.y = -0.18;
  const lilac = 0xa581e9;
  box(jug, lilac, 0, 0.49, 0, 0.86, 0.98, 0.61, 0.22);
  ball(jug, lilac, -0.13, 0.88, 0, 0.305, 0.32, 0.29);
  ring(jug, lilac, 0.29, 0.97, 0, 0.244, 0.069);
  box(jug, 0x603a95, -0.15, 1.15, 0, 0.42, 0.12, 0.43, 0.05);
  box(jug, cream, -0.15, 1.28, 0, 0.385, 0.18, 0.385, 0.05);
  ball(jug, cream, 0, 0.5, 0.306, 0.339, 0.38, 0.03);
  for (const i of [-1, 0, 1]) {
    const stalk = group(jug, 0, 0.23, 0.335);
    stalk.rotation.z = 0.36 * i;
    box(stalk, 0x257a60, 0, 0.21, 0, 0.018, 0.42, 0.012, 0.004);
    for (let n = 0; n < 5; n++)
      ball(
        stalk,
        n % 2 ? 0x8243bb : 0x542693,
        n === 4 ? 0 : n % 2 ? -0.025 : 0.025,
        0.32 + n * 0.046 - Math.abs(i) * 0.058,
        0.01,
        0.039,
        0.052,
        0.019,
      );
  }
  // Le fil rose se prend dans la pince et retombe sur le pli de la serviette.
  const clip = group(linens, -1.77, 0.95, 0.16);
  clip.rotation.y = 0.42;
  for (const sign of [-1, 1])
    box(
      clip,
      0xf3bb67,
      0,
      0.08 + sign * 0.067,
      0,
      1.05,
      0.11,
      0.2,
      0.028,
    ).rotation.z = -sign * 0.065;
  ring(clip, 0x725475, 0, 0.08, 0.11, 0.08, 0.022);
  const pink = 0xff4095;
  cord(
    linens,
    pink,
    [
      [-1.32, 1.05, -0.03],
      [-1.17, 0.944, 0.18],
      [-1.31, 0.94, 0.48],
      [-1.57, 0.93, 0.78],
      [-1.56, 0.78, 0.82],
      [-1.38, 0.61, 0.85],
      [-1.42, 0.39, 0.84],
    ],
    0.029,
  );
  for (const d of [-1, 1])
    cord(
      linens,
      pink,
      [
        [-1.42, 0.39, 0.84],
        [-1.42 + d * 0.04, 0.34, 0.85],
        [-1.42 + d * 0.08, 0.32, 0.84],
      ],
      0.012,
    );
}
function buildProof() {
  const room = new T.Scene(),
    camera = new T.PerspectiveCamera(45, cam.aspect, 0.03, 30);
  room.background = new T.Color(0x645480);
  const key = new T.DirectionalLight(0xffe4b6, 2.25);
  key.position.set(-2, 4, 3);
  const rim = new T.DirectionalLight(0x72eaff, 2);
  rim.position.set(2, 3, -3);
  room.add(key, rim, new T.HemisphereLight(0xffebe3, 0x9b7dbb, 1.4));
  const linens = group(room);
  box(linens, 0x5bb3b8, 0, 2, -2.2, 22, 8, 0.46, 0.18);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      box(linens, 0x397788, side * 4.32, 1.32 + i * 0.21, -1.96, 1.44, 0.089, 0.08, 0.038);
      box(linens, 0x81d2d0, side * 4.32, 1.37 + i * 0.21, -1.93, 1.42, 0.03, 0.06, 0.014);
    }
  }
  ball(linens, 0x37234f, 0, 1.18, -1.9, 2.08, 2.08, 0.2);
  ring(linens, cream, 0, 1.18, -1.75, 2.2, 0.21);
  ring(linens, 0x83ccde, 0, 1.18, -1.61, 1.91, 0.12);
  for (let i = 0; i < 14; i++)
    ball(
      linens,
      i % 2 ? 0xab9bd5 : 0xefbee5,
      1.48 * Math.cos(i * 3.8),
      0.1 + 0.44 * Math.sin(i * 2),
      -1.38,
      0.37,
    );
  for (const k of [-1, 1]) {
    for (let j = 0; j < (k === 1 ? 2 : 3); j++) {
      const fold = group(linens, k * 2.04, 0.16 + j * 0.3, -0.22);
      fold.rotation.y = k * (0.18 + 0.07 * j);
      box(
        fold,
        ["#ffaa67", "#6cdacb", "#e8a3d5"][j],
        0,
        0,
        0,
        2,
        0.32,
        1.58,
        0.14,
      );
      box(fold, cream, -0.59 * k, 0, 0, 0.09, 0.33, 1.59, 0.04);
    }
  }
  box(linens, "#74c7cf", 0, -0.2, 0, 20, 0.4, 4, 0.12);
  laundryEvidence(linens);
  batch(linens);
  const berte = sock(room, "#ff88bb", true);

  const shade = shadow.clone();
  shade.position.set(0, 0.01, 0.44);
  shade.scale.set(1.54, 1, 1.35);
  room.add(shade);
  return { room, camera, berte, t: 0 };
}
function showProof(done, review = false) {
  const p = (proofScene ??= buildProof());
  p.t = 0;
  p.manual = reducedMotion.matches;
  p.index = p.manual ? 1 : 0;
  p.width = 0;
  const lines = [
    "Berte est sortie avec le linge propre. Le Bac a vu la suite.",
    "Voilà le chaton de Berte ! Je reconnais ses petites moustaches.",
    "Des fleurs sur l’élastique rose bonbon. Timéo les repère de loin !",
    "Voilà le fil rose que Jean-Patrique-Michel a trouvé !",
    "La lavande ? Albert aussi la porte. Ça fait de lui un suspect ?",
  ];
  function inspect(delta) {
    const current = p.manual ? p.index : Number(p.t >= 1.9);
    p.index = (current + delta + lines.length) % lines.length;
    p.manual = true;
    p.width = 0;
    const line = lines[p.index];
    $("panel").querySelector("p").textContent = line;
    sound("turnTag", delta * 0.3, 0.32);
    narrator.read("Bernadette", line, cfg.voice);
  }
  panel(
    "Bernadette",
    "<p aria-live='polite'>Le chaton de Berte ! Elle est sortie avec le linge propre. Interroge le Bac.</p>",
    [
      [review ? "Retour aux indices" : "Suite  ›", done],
      ["Autre détail", () => inspect(1), false],
    ],
    done,
    "talk",
  );
  $("panel").className = "studio proofCard";
  watchingProof = true;
  flipNote = inspect;
}
function proofFocus(p) {
  return p.manual ? Number(p.index !== 0) : T.MathUtils.smootherstep(p.t, 0.7, 3.1);
}
function drawProof(dt) {
  const p = proofScene;
  const eye = p.camera;
  if (!p.manual && reducedMotion.matches) {
    p.manual = true;
    p.index = 1;
    p.width = 0;
  }
  const resized = p.width !== innerWidth || p.height !== innerHeight;
  if (!resized && (p.manual || p.t >= 3.1)) return;
  if (resized) {
    p.width = innerWidth;
    p.height = innerHeight;
    p.space = Math.max(56, $("panel").getBoundingClientRect().top);
    eye.setViewOffset(
      innerWidth, innerHeight, 0, (innerHeight - p.space) / 2,
      innerWidth, innerHeight,
    );
  }
  if (!p.manual) p.t = Math.min(3.1, p.t + dt);
  // Le travelling et les vues fixes partagent le même cadre au-dessus du texte.
  const zoom = proofFocus(p);
  // Centre, hauteur et largeur du motif à garder dans la zone libre.
  const [x, y, z, height, width, side = 0.16, lift = 0.12] =
    p.manual && p.index === 2 ? [0.32, 1.64, 0.45, 0.57, 0.74] :
    p.manual && p.index === 3 ? [-1.56, 0.79, 0.52, 1.36, 1.8, 0.16, 0.39] :
    p.manual && p.index === 4 ? [1.99, 1.33, -0.38, 1.82, 1.6, -0.18] :
    [0, 1 - 0.66 * zoom, 0.34 + 0.62 * zoom, 2.4 - 1.74 * zoom, 2.2 - 1.34 * zoom];
  const span = Math.max(
    (height * innerHeight) / p.space,
    (width * innerHeight) / innerWidth,
  );
  const distance = span / (2 * Math.tan((eye.fov * pi) / 360));
  eye.position.set(x + side * distance, y + lift * distance, z + distance);
  eye.lookAt(x, y, z);
  const blink = p.manual ? 0 : Math.max(0, 1 - Math.abs(p.t - 0.53) / 0.1);
  p.berte.userData.eyes.scale.y = 1 - 0.94 * blink;
  const swing = p.manual ? 0 : 0.05 * Math.cos(p.t * 3) * (1 - zoom);
  p.berte.userData.arms.forEach(
    (arm, i) => (arm.rotation.z = (i ? 1 : -1) * (0.2 + swing)),
  );
  r.render(p.room, eye);
}
// Le premier motif reprend les trois mailles observées sur la pince.
let sewingRoom;
function buildSewingRoom() {
  const { room, eye } = morningRoom();
  const frame = group(room);
  box(frame, wood, 0, 1.32, -0.26, 8.15, 2.6, 0.38, 0.16);
  box(frame, 0x333057, 0, 1.32, -0.08, 7.91, 2.37, 0.13, 0.06);
  for (const side of [-1, 1]) {
    for (let i = -12; i <= 12; i++)
      box(frame, cream, i * 0.3, 1.32 + side * 0.98, 0.01, 0.16, 0.036, 0.035);
    box(frame, gold, 0, 1.7 * side * 0.3 + 1.32, 0.035, 7.64, 0.065, 0.065);
    for (const end of [-1, 1])
      ball(frame, gold, end * 3.77, 1.7 * side * 0.3 + 1.32, 0.035, 0.112);
  }
  batch(frame);
  const slots = [];
  for (let i = 0; i < 7; i++) {
    const pivot = group(room, 0, 1.32, 0.17);
    const rose = group(pivot);
    // Une boucle et une fleur restent distinctes sans perception des couleurs.
    ring(rose, 0xff4286, 0, 0, 0, 0.32, 0.11).scale.y = 1.43;
    ring(rose, 0xffbaca, 0, 0, 0.1, 0.32, 0.021).scale.y = 1.43;
    const white = group(pivot);
    flower(white, 0, 0, 0, 0.275);
    const blank = ring(pivot, 0x8b81a9, 0, 0, 0, 0.18, 0.04);
    const cursor = box(pivot, gold, 0, -0.74, 0, 0.53, 0.084, 0.074, 0.03);
    slots.push({
      pivot,
      rose: batch(rose),
      white: batch(white),
      blank,
      cursor,
    });
  }
  return { room, eye, slots };
}
function drawStitches(dt) {
  const shot = sewingRoom;
  // Un modèle immobile reste affiché par le compositeur. Continuer à lire
  // les commandes à chaque image, y compris pendant la mémorisation.
  if (shot.still && shot.width === innerWidth && shot.height === innerHeight)
    return;
  frameSet(shot, 2.92, 8.85, 1.32);
  shot.t += dt;
  for (const slot of shot.slots) {
    if (!slot.pivot.visible) continue;
    const bounce = slot === shot.latest ? Math.max(0, 1 - shot.t / 0.32) : 0;
    slot.pivot.scale.setScalar(1 + 0.19 * Math.sin(pi * bounce));
    const pulse = Math.min(1, shot.t / 0.72);
    slot.cursor.position.y = -0.74 + 0.085 * Math.sin(tau * pulse) * (1 - pulse);
  }
  r.render(shot.room, shot.eye);
  // Une fois le repère posé, conserver la dernière image jusqu’au prochain choix.
  const cursor = shot.slots.some(slot => slot.cursor.visible);
  shot.still = shot.t >= (cursor ? 0.72 : shot.latest ? 0.32 : 0);
}
let bowStudio;
function showBow(back) {
  panel("Le nœud des jumelles",
    "<p>Un pour moi, un pour Berte. Comme ça, même de dos, on fait la paire !</p>",
    [["Changer de fil", () => changeThread(1)], ["Retour aux indices", back]], back, "talk");
  $("panel").className = "studio interview sewing";
  showingBow = true;
  if (!bowStudio) {
    bowStudio = morningRoom();
    const shade = shadow.clone();
    shade.visible = true;
    shade.position.set(0, 0.018, 0);
    shade.scale.set(1.76, 1, 1.52);
    bowStudio.room.add(shade);
  }
  const shot = bowStudio;
  shot.t = shot.width = 0;
  if (shot.color !== hero.userData.color) {
    if (shot.model) {
      shot.room.remove(shot.model);
      shot.model.traverse(part => { if (part.isMesh) part.geometry.dispose(); });
    }
    shot.color = hero.userData.color;
    shot.model = sock(shot.room, shot.color, true);
  }
  dressSatchel(shot.model);
  const button = $("panel").querySelector("button");
  button.setAttribute("aria-label", "Changer de fil");
  const title = $("panel").querySelector("h2");
  title.setAttribute("aria-live", "polite");
  function describe() {
    title.textContent = saveStatus.progress ? "Le nœud des jumelles" : "Fil non enregistré";
    button.textContent = "Fil · " + (s.bowThread || threadNames[0]);
    button.setAttribute("aria-description", button.textContent);
  }
  function changeThread(delta) {
    const current = threadNames.indexOf(s.bowThread || threadNames[0]);
    const index = (current + delta + threadNames.length) % threadNames.length;
    if (index) s.bowThread = threadNames[index];
    else delete s.bowThread;
    for (const body of [shot.model, hero.children[0], buddy]) dressSatchel(body);
    save();
    describe();
    sound("ring", 0, .42);
  }
  flipNote = changeThread;
  stitchStatus = describe;
  describe();
}
function drawBow(dt) {
  const shot = bowStudio;
  frameSet(shot, 2.18, 2.48, 1);
  const t = shot.t += dt;
  const body = shot.model;
  body.position.y = 0.025;
  body.rotation.y = pi + 0.42 * Math.sin(1.6 * t);
  body.userData.arms.forEach((arm, i) => {
    arm.rotation.z = (i ? 1 : -1) * (0.48 + 0.12 * Math.cos(3.2 * t));
  });
  r.render(shot.room, shot.eye);
}
function openWorkshop(back) {
  if (s.stitches !== 3) return stitchRound(s.stitches || 0, back);
  const buttons = stitchPatterns.map((pattern, level) => [
    pattern.length + " mailles",
    () => stitchRound(level, back),
  ]);
  buttons.push(["Voir le nœud", () => showBow(back)], ["Retour aux indices", back]);
  panel("Atelier de Berte", "", buttons, back);
  $("panel").className = "sewing archive";
}
function stitchRound(level, returnToNotes) {
  sewingRoom ??= buildSewingRoom();
  const shot = sewingRoom,
    pattern = stitchPatterns[level];
  let count = s.stitchDraft?.length || 0;
  function clearDraft() {
    if (!s.stitchDraft) return;
    delete s.stitchDraft;
    save();
  }
  function back() {
    clearDraft();
    returnToNotes();
  }
  function display(preview) {
    sewing = true;
    shot.still = false;
    shot.t = 0;
    if (preview || !count || count === pattern.length) shot.width = 0;
    shot.latest = preview ? null : shot.slots[count - 1];
    for (let i = 0; i < shot.slots.length; i++) {
      const slot = shot.slots[i];
      slot.pivot.visible = i < pattern.length;
      slot.pivot.position.x = i - (pattern.length - 1) / 2;
      const known = preview || i < count;
      slot.rose.visible = known && pattern[i] === "R";
      slot.white.visible = known && pattern[i] === "B";
      slot.blank.visible = !known;
      slot.cursor.visible = !preview && i === count;
    }
  }
  function screen(text, actions, preview = false) {
    panel(
      "Atelier de Berte · " + (level + 1) + "/3",
      "<p>" + text + "</p>",
      actions,
      back,
      "talk",
    );
    $("panel").className =
      "studio interview sewing" + (actions.length === 3 ? " three" : "");
    display(preview);
  }
  function preview() {
    clearDraft();
    count = 0;
    const words = Array.from(pattern, (c) =>
      c === "R" ? "rose" : "blanc",
    ).join(", ");
    screen(
      "De gauche à droite, retiens " + words + ".",
      [
        ["Cacher le modèle", start],
        ["Retour aux indices", back],
      ],
      true,
    );
  }
  function start() {
    screen("Boucle rose ou fleur blanche ?", [
      ["Rose", () => placeStitch("R"), false],
      ["Blanc", () => placeStitch("B"), false],
      ["Revoir", preview],
    ]);
    stitchButtons = $("panel").querySelectorAll("button");
    const hint = $("panel").querySelector("p");
    hint.setAttribute("role", "status");
    stitchStatus = () => {
      const suffix = saveStatus.progress ? "Boucle ou fleur ?" : "Non enregistré";
      hint.textContent = "Maille " + (count + 1) + " sur " + pattern.length + " · " + suffix;
    };
    if (count) stitchStatus();
    const shapes = [
      '<ellipse cx="12" cy="12" rx="6" ry="9" stroke="#ff8fb1" stroke-width="4" fill="none"/>',
      '<path fill="#fff6de" d="M12 7C6 -2 0 7 7 11C-3 15 6 24 10 17C12 27 22 20 17 14C27 13 22 2 16 8C18 0 7 -1 12 7Z"/><circle cx="12" cy="12" r="3" fill="#ffc14e"/>',
    ];
    for (const [i, shape] of shapes.entries()) {
      stitchButtons[i].insertAdjacentHTML("afterbegin",
        '<svg aria-hidden="true" viewBox="0 0 24 24">' + shape + '</svg>');
      stitchButtons[i].dataset.shoulder = i ? "R1" : "L1";
    }
  }
  function placeStitch(choice) {
    sound(...stitchCue(pattern, count, choice));
    if (choice !== pattern[count]) {
      clearDraft();
      screen(
        "Recommence à gauche. Observe la maille " + (count + 1) + ".",
        [
          ["Réessayer", preview],
          ["Retour aux indices", back],
        ],
        true,
      );
      shot.slots[count].cursor.visible = true;
      shot.latest = shot.slots[count];
      return;
    }
    count++;
    if (count < pattern.length) {
      display(false);
      if ((s.stitches || 0) === level && !s.fight && !s.ride) {
        s.stitchDraft = pattern.slice(0, count);
        save();
      }
      stitchStatus();
      return;
    }
    if ((s.stitches || 0) < level + 1) {
      delete s.stitchDraft;
      s.stitches = level + 1;
      if (s.stitches === 3) {
        dressSatchel(hero.children[0]);
        dressSatchel(buddy);
      }
      save();
    }
    sound("magic");
    result();
  }
  function result() {
    const actions = [["Retour aux indices", back]];
    if (level < 2)
      actions.unshift(["Modèle suivant", () => stitchRound(level + 1, back)]);
    else actions.unshift(["Voir le nœud", () => showBow(back)]);
    const success = level === 2
      ? "Bravo ! Un nœud fleuri pour chaque sacoche !"
      : "Bravo ! Pas une maille de travers.";
    function message() {
      if (saveStatus.conflict) return "Partie modifiée ailleurs. Modèle non enregistré.";
      if (!saveStatus.progress) return "Modèle réussi. Sauvegarde indisponible.";
      if (loadReport.pendingBackup) return "Modèle enregistré. Copie de secours en attente.";
      return success;
    }
    const pending = () => !saveStatus.conflict &&
      (!saveStatus.progress || loadReport.pendingBackup);
    if (pending()) actions.unshift(["Réessayer la sauvegarde", retryPendingSave]);
    screen(message(), actions);
    const panelEl = $("panel");
    const line = panelEl.querySelector("p");
    line.setAttribute("role", "status");
    stitchStatus = () => {
      line.textContent = message();
      const retry = panelEl.querySelector("[data-save-retry]");
      if (!pending() && retry) {
        if (document.activeElement === retry) retry.nextElementSibling?.focus();
        retry.remove();
        panelEl.classList.remove("three");
      }
      shot.width = 0;
    };
  }
  if (count) start();
  else preview();
}
import { airTime, startTime, dialTime, turnDial, dialStep } from "./alarm.mjs";
let alarmScene, alarmRound;
function alarmFace() {
  const face = document.createElement("canvas");
  face.width = face.height = 512;
  const ctx = face.getContext("2d");
  ctx.translate(256, 256);
  ctx.fillStyle = "#fff1cc";
  ctx.fillRect(-256, -256, 512, 512);
  ctx.strokeStyle = "#ac774c";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, 243, 0, tau);
  ctx.stroke();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "bold 54px sans-serif";
  for (let i = 0; i < 60; i++) {
    const a = (tau * i) / 60;
    const big = i % 5 === 0;
    ctx.save();
    ctx.rotate(a);
    ctx.fillStyle = big ? "#b02151" : "#593c49";
    ctx.fillRect(big ? -4 : -2, -232, big ? 8 : 4, big ? 18 : 9);
    ctx.restore();
    if (big) {
      ctx.fillStyle = "#24203e";
      ctx.fillText(
        String(i / 5 || 12),
        174 * Math.sin(a),
        4 - 174 * Math.cos(a),
      );
    }
  }
  ctx.fillStyle = "#954224";
  ctx.font = "bold 18px sans-serif";
  ctx.fillText("TÉLÉPLACARD", 0, -82);
  const map = new T.CanvasTexture(face);
  map.colorSpace = T.SRGBColorSpace;
  return new T.MeshBasicMaterial({ map });
}
function makeAlarmScene() {
  const shot = morningRoom(),
    { room, eye } = shot;
  const clock = group(room, 0, 1.38, 0);
  const body = group(clock);
  const paint = 0xcd335c;
  ball(body, paint, 0, 0, 0, 1.21, 1.21, 0.62);
  ring(body, paint, 0, 0, 0.21, 1.06, 0.16);
  ring(body, 0x683742, 0, 0, 0.36, 1.035, 0.085);
  ring(body, gold, 0, 0, 0.411, 1.055, 0.049);
  // Le cadran est légèrement devant le boîtier bombé.
  mesh(body, new T.CircleGeometry(1.02, 64), alarmFace(), 0, 0, 0.64);
  ring(body, gold, 0, 0, 0.62, 1.04, 0.047);
  for (const side of [-1, 1]) {
    const bell = group(body, side * 0.83, 0.97, 0);
    bell.rotation.z = -side * 0.64;
    box(bell, wood, 0, 0.05, 0, 0.11, 0.44, 0.11);
    ball(bell, paint, 0, 0.24, 0, 0.52, 0.31, 0.39);
    ball(bell, gold, 0, 0.51, 0, 0.09);
    ball(bell, gold, 0, 0.18, 0, 0.55, 0.08, 0.41);
    box(body, wood, side * 0.69, -1.1, 0, 0.19, 0.55, 0.24).rotation.z =
      side * 0.42;
    ball(body, 0x522347, side * 0.79, -1.31, 0, 0.185, 0.068, 0.21);
  }
  ring(body, gold, 0, 1.27, 0, 0.28, 0.045);
  batch(body);
  function hand(length, width, color, z) {
    const arm = group(clock, 0, 0, z);
    box(
      arm,
      color,
      0,
      (length - 0.11) / 2,
      0,
      width,
      length + 0.11,
      0.048,
      0.022,
    );
    ball(arm, color, 0, length, 0, width * 0.54);
    return batch(arm);
  }
  const hour = hand(0.51, 0.102, 0x302552, 0.7);
  const minute = hand(0.855, 0.064, 0xc12152, 0.78);
  ball(clock, gold, 0, 0, 0.83, 0.109, 0.109, 0.055);
  const shade = shadow.clone();
  shade.visible = true;
  shade.position.set(0, 0.015, 0);
  shade.scale.set(2.4, 1, 1.2);
  room.add(shade);
  eye.position.set(0, 1.51, 5.96);
  eye.lookAt(0, 1.51, 0);
  return { ...shot, clock, hour, minute };
}
function drawAlarm(dt) {
  const a = alarmRound,
    { eye, room, clock, hour, minute } = alarmScene;
  if (a.width !== innerWidth || a.height !== innerHeight) {
    a.width = innerWidth;
    a.height = innerHeight;
    const rect = $("panel").getBoundingClientRect();
    const stacked = innerHeight >= innerWidth;
    const w = stacked ? innerWidth : rect.left;
    const h = stacked ? rect.top : innerHeight;
    eye.aspect = innerWidth / innerHeight;
    eye.zoom = Math.min(h / innerHeight, (1.18 * w) / innerHeight);
    eye.setViewOffset(
      innerWidth,
      innerHeight,
      (innerWidth - w) / 2,
      (innerHeight - h) / 2,
      innerWidth,
      innerHeight,
    );
    eye.updateMatrixWorld();
    const point = new V(0, 1.38, 0.78).project(eye);
    a.cx = ((1 + point.x) * innerWidth) / 2;
    a.cy = ((1 - point.y) * innerHeight) / 2;
    a.radius =
      ((new V(1, 1.38, 0.78).project(eye).x - point.x) * innerWidth) / 2;
    a.dirty = true;
  }
  if (!a.dirty && !a.shake) return;
  a.shake = Math.max(0, a.shake - dt);
  clock.rotation.z = (0.075 * Math.sin(a.shake * 48) * a.shake) / 0.34;
  hour.rotation.z = (-a.value * tau) / 144;
  minute.rotation.z = (-a.value * tau) / 12;
  a.dirty = false;
  r.render(room, eye);
}
function alarmChanged() {
  // Un aller-retour à la valeur initiale ne doit pas faire tourner la copie de secours.
  return alarmRound && !s.onTime && (s.alarm ?? startTime) !== alarmRound.value;
}
function storeAlarm() {
  if (!alarmChanged()) return;
  s.alarm = alarmRound.value;
  save();
}
function turnAlarm(delta, fromDial = false) {
  // Une commande explicite reprend la main même si le doigt touche encore le cadran.
  if (!fromDial && studioPress?.dial) studioPress = null;
  const a = alarmRound;
  const value = turnDial(a.value, delta);
  if (value === a.value) return;
  a.value = value;
  a.dirty = true;
  a.shake = 0;
  $("alarmTime").textContent = dialTime(value);
  $("alarmHint").textContent = a.clue;
  // Filtrer les oscillations entre deux crans pendant un geste rapide.
  const now = performance.now();
  if (a.lastTick == null || now - a.lastTick >= 55) {
    sound(
      value % 2 ? "tick" : "tock",
      Math.sin((value * tau) / 12) * 0.35,
      0.32,
    );
    a.lastTick = now;
  }
}
// La pince offerte au Bac reste accrochée à son chapeau dans la maison
// et sur les plateaux, y compris ceux déjà montés avant la promesse.
let pegModel;
function showPeg(reporter, visible) {
  if (!reporter) return;
  let peg = reporter.getObjectByName("pince-des-jumelles");
  if (!peg && visible) {
    if (!pegModel) {
      const model = new T.Group();
      for (const side of [-1, 1]) {
        const half = group(model, side * 0.069, 0, 0);
        half.rotation.z = side * 0.16;
        box(half, 0xf8b354, 0, 0.13, 0, 0.105, 0.36, 0.15, 0.022);
        box(half, 0xc77138, 0, -0.14, 0, 0.106, 0.29, 0.15, 0.022);
      }
      ring(model, ink, 0, 0, 0.08, 0.065, 0.018);
      ball(model, cream, 0, 0, 0.08, 0.048);
      flower(model, 0, -0.19, 0.095, 0.103);
      pegModel = batch(model);
      pegModel.name = "pince-des-jumelles";
    }
    peg = pegModel.clone();
    peg.position.set(0.53, 2.39, 0.81);
    peg.rotation.z = -0.3;
    reporter.add(peg);
  }
  if (peg) peg.visible = visible;
}
let photoSet, photoSession;
const systemMotion = matchMedia("(prefers-reduced-motion: reduce)");
const reducedMotion = {
  get matches() { return cfg.reduceMotion || systemMotion.matches; },
};
const poses = ["Bien sages", "Les ailes du vol retour", "Fou rire", "Crépuscule à Tahiti"];
function twinsPhoto(back, index = s.photo ?? 0, print = false) {
  const count = s.shellHeard ? poses.length : poses.length - 1;
  const label = () => print ? poses[index] : (index + 1) + " / " + count + " · " + poses[index];
  const change = (delta) => {
    index = (index + delta + count) % count;
    photoSession.index = index;
    $("poseName").textContent = label();
    photoSet.t = 0;
    sound("turnTag", delta * 0.33, 0.38);
  };
  const take = () => {
    if (s.photo !== index || !saveStatus.progress) {
      s.photo = index;
      save();
    }
    sound("shutter", 0, 0.68);
    twinsPhoto(back, index, true);
  };
  panel(
    print ? "La photo du Bac" : "Un sourire pour Téléplacard !",
    '<p id="poseName" aria-live="polite">' +
      label() +
      "</p>" +
      (print ? pendingNotice("Photo non enregistrée") : ""),
    print
      ? [
          ["Autre pose", () => twinsPhoto(back, index)],
          ["Retour aux indices", back],
        ]
      : [
          ["Changer de pose", () => change(1), false],
          ["Clic !", take, false],
          ["Retour", back],
        ],
    back,
    "talk",
  );
  $("panel").className = print
    ? "studio interview pegCard"
    : "studio broadcast pegCard";
  photoSet ??= buildStudio();
  showPeg(photoSet.reporter, true);
  dressBerte(photoSet.twins[1]);
  photoSet.t = photoSet.width = 0;
  photoSession = { index, print };
  if (!print) flipNote = change;
  else {
    const frame = document.createElement("div");
    frame.className = "printFrame";
    frame.setAttribute("aria-hidden", "true");
    $("panel").append(frame);
    photoSession.frame = frame;
  }
}
function drawPhoto(dt) {
  const { index, print } = photoSession;
  const { room, eye, twins, reporter } = photoSet;
  const still = print || reducedMotion.matches;
  if (
    still &&
    photoSession.frozen === index &&
    photoSet.width === innerWidth &&
    photoSet.height === innerHeight
  )
    return;
  photoSession.frozen = still ? index : null;
  if (print) {
    const h = $("panel").getBoundingClientRect().top;
    photoSession.frame.style.height = Math.max(0, h - 12) + "px";
    photoSession.frame.style.width =
      Math.min(innerWidth * 0.98, h * 2.28) + "px";
  }
  frameSet(photoSet, print ? 3.78 : 3.12, print ? 8 : 7.4, 1.46);
  const t = (photoSet.t += dt);
  const beat = still ? 1 : Math.sin(t * 5);
  const island = index === 3;
  photoSet.curtains.visible = !island;
  if (island) {
    photoSet.island ??= sunsetStage(room);
    const {boat} = photoSet.island;
    boat.position.x = 5.63 + (still ? 0 : .24 * Math.sin(t * .46));
    boat.rotation.z = still ? .08 : .11 * Math.sin(t * 1.53);
  }
  if (photoSet.island) photoSet.island.root.visible = island;
  reporter.rotation.z = index === 2 ? -0.11 : 0.026 * beat;
  reporter.rotation.y = index === 1 ? 0.2 : -0.08;
  twins.forEach((body, i) => {
    const side = i ? 1 : -1;
    const { eyes, arms } = body.userData;
    if (island) {
      eyes.scale.y = 1;
      body.position.y = .41;
      body.rotation.set(0, -side * .3, side * .17);
      arms[i].rotation.z = side * (1.96 + .32 * beat);
      arms[1-i].rotation.z = -side * .49;
      return;
    }
    eyes.scale.y = index === 2 && i === 1 ? 0.11 : 1;
    body.rotation.z = side * (index === 1 ? -0.19 : index === 2 ? 0.28 : 0.048);
    body.rotation.y = -side * (index === 2 ? 0.46 : 0.19);
    body.position.y =
      0.41 +
      (index === 1 ? 0.34 + 0.12 * beat : index === 2 ? 0.08 * (1 + beat) : 0);
    arms[0].rotation.z = -(index === 1
      ? 1.45
      : index === 2
        ? 1.13 + 0.28 * beat
        : 0.15);
    arms[1].rotation.z =
      index === 1 ? 1.45 : index === 2 ? 0.65 + 0.2 * beat : 0.15;
  });
  r.render(room, eye);
}

function alarmInterview(back, part = "micro") {
  if (part === "promise" && !s.peg) {
    s.peg = true;
    showPeg(actors[6], true);
    save();
  }
  const again = () => alarmInterview(back);
  const reply = (title, line, buttons, answer) => {
    panel(
      title,
      "<p>" + line + "</p>" + pendingNotice("Souvenir non enregistré"),
      buttons,
      back,
      "talk",
    );
    frameInterview(answer);
    showPeg(morning.reporter, part === "promise");
    $("panel").className =
      buttons.length === 3
        ? "studio broadcast pegCard"
        : "studio interview pegCard";
  };
  if (part === "micro")
    return reply(
      "Le Bac à linge · 06 h 30",
      "Trois, deux… Micheline ! C’est un micro. Tu peux lâcher la pince à linge.",
      [
        ["Pourquoi cette pince ?", () => alarmInterview(back, "pin")],
        ["Et José ?", () => alarmInterview(back, "jose")],
        ["Retour aux indices", back],
      ],
      false,
    );
  if (part === "pin")
    return reply(
      "Micheline",
      "Hier, Berte et moi, on tenait à deux sous cette pince. Ce matin, elle tient toute seule. Vous trouvez ça normal, vous ?",
      [
        ["La garder pour Berte", () => alarmInterview(back, "promise")],
        ["Retour au micro", again],
      ],
      true,
    );
  if (part === "promise")
    return reply(
      "Le Bac à linge",
      "Je la garde ici, sur mon chapeau. Dès que vous serez deux, on coupera le micro pour la photo.",
      [
        ...(s.step === 12 ? [["La photo", () => twinsPhoto(back)]] : []),
        ["Retour au micro", again],
        ["Retour aux indices", back],
      ],
      false,
    );
  reply(
    "Micheline",
    "José a proposé qu’on fasse la paire. J’ai dit que je voulais bien en parler en tête à tête. Il est venu avec ses six mouches !",
    [
      ["Retour au micro", again],
      ["Retour aux indices", back],
    ],
    true,
  );
}
function openAlarm(back) {
  const leave = () => {
    storeAlarm();
    back();
  };
  function ringAlarm() {
    const a = alarmRound;
    if (a.value !== airTime) {
      a.shake = reducedMotion.matches ? 0 : 0.34;
      $("alarmHint").textContent =
        a.value < airTime
          ? "Trop tôt ! Avance les aiguilles."
          : "Trop tard ! Recule les aiguilles.";
      sound("bump", 0, 0.34);
      return;
    }
    if (!s.onTime) {
      s.alarm = airTime;
      s.onTime = true;
      save();
    }
    sound("ring", -0.35, 0.58, 0.35);
    alarmInterview(back);
  }
  const value = s.alarm ?? startTime;
  const clue = "Timéo se lève à 7 h. Le flash commence une demi-heure avant.";
  panel(
    "Le réveil du Bac",
    '<output id="alarmTime" aria-live="polite">' +
      dialTime(value) +
      "</output>" +
      '<p id="alarmHint" role="status">' +
      clue +
      "</p>" +
      "<small>Touche un chiffre, tourne l’aiguille ou utilise L1 et R1.</small>",
    [
      ["− 5 min", () => turnAlarm(-1), false],
      ["+ 5 min", () => turnAlarm(1), false],
      ["Sonner", ringAlarm, false],
      ["Retour", leave],
    ],
    leave,
    "talk",
  );
  $("panel").className = "alarmCard";
  $("overlay").className = "alarm";
  alarmScene ??= makeAlarmScene();
  alarmRound = { value, clue, shake: 0 };
  cycleRoom = turnAlarm;
  drawAlarm(0);
}
function dragAlarm(press, e) {
  const a = alarmRound,
    dx = e.clientX - a.cx,
    dy = e.clientY - a.cy;
  if (Math.hypot(e.clientX - press.x, e.clientY - press.y) > 8)
    press.tap = false;
  if (Math.hypot(dx, dy) < a.radius * 0.22) {
    press.tap = false;
    press.angle = null;
    return;
  }
  const angle = Math.atan2(dx, -dy);
  if (press.angle != null) {
    press.mark = turnDial(press.mark, dialStep(press.angle, angle));
    const delta = Math.round(press.mark) - a.value;
    if (delta) press.tap = false;
    turnAlarm(delta, true);
  }
  press.angle = angle;
}
function readNotes(index = s.step - 1, back = book, selected = 0) {
  const pages = availableNotes(s.step);
  if (!pages.length)
    return panel(
      "Mes indices",
      "<p>La première page est encore blanche. Albert t’attend au placard.</p>",
      [["Retour au carnet", book]],
      book,
    );
  const [heading, description] = pages[index];
  const buttons = [["Retour", back]];
  // Rendre le focus au souvenir lancé, y compris si son compteur a changé.
  let replaySlot = 0;
  const resumeNote = () => readNotes(index, back, replaySlot);
  if (index === 0)
    buttons.push([
      "Revoir le flash info",
      () => opening(resumeNote),
    ]);
  if(index===0 && back===book)
    buttons.push(["Le réveil du Bac",()=>openAlarm(resumeNote)]);
  if (index === 0 && back === book)
    buttons.push(["Le caddie",()=>cartMemory("cart",resumeNote)]);
  if (index === 1 && back === book)
    buttons.push([
      "Revoir le témoin",
      () => witness("intro", resumeNote),
    ]);
  if (index === 2 && back === book)
    buttons.push([
      "Atelier · " + (s.stitches || 0) + "/3",
      () => openWorkshop(resumeNote),
    ]);
  if (index === 5)
    buttons.push([
      "Revoir le chaton",
      () => showProof(resumeNote, true),
    ]);
  if (index === 6 && back === book)
    buttons.push([
      "Revoir le direct",
      () => broadcast("question", resumeNote),
    ]);
  if (index === 7)
    buttons.push([
      "Revoir l’étiquette",
      () => inspectTag("code", false, resumeNote),
    ]);
  if (index === 8)
    buttons.push([
      "Revoir l’appel",
      () => callGerard(null, resumeNote),
    ]);
  if (index === 9)
    buttons.push([
      "Relire la carte",
      () => reviewCard(resumeNote),
    ]);
  if (index === 10)
    buttons.push([
      "Revoir le vol",
      () => returnFlight(resumeNote),
    ]);
  if (index === 11)
    buttons.push([
      "Revoir les retrouvailles",
      () => reunite("micheline", resumeNote),
    ]);
  if(index===11 && s.peg && back===book)
    buttons.push(["Photo du Bac",()=>twinsPhoto(resumeNote,s.photo??0,s.photo!=null)]);
  buttons.forEach((entry,slot)=>{
    if(!slot)return;
    const launch=entry[1];
    entry[1]=()=>{replaySlot=slot;launch()};
  });
  if (index > 0)
    buttons.push(["‹ Précédent", () => readNotes(index - 1, back)]);
  if (index + 1 < pages.length)
    buttons.push(["Suivant ›", () => readNotes(index + 1, back)]);
  panel(
    heading,
    "<small>Indice " +
      (index + 1) +
      " / " +
      pages.length +
      "<span>" +
      (pages.length > 1
        ? lastPad
          ? "　·　L1 / R1 pour feuilleter"
          : touch
            ? "　·　Glisse pour feuilleter"
            : ""
        : "") +
      "</span></small><p>" +
      description +
      "</p>",
    buttons,
    back,
  );
  notebookColumn = selected % 2;
  if(lastPad && selected) $("panel").querySelectorAll("button")[selected]?.focus();
  $("panel").className = buttons.length===5 ? "note fiveActions" : "note";
  flipNote = (delta) => {
    const nextPage = index + delta;
    if (nextPage < 0 || nextPage >= pages.length) return;
    sound("swish", delta * 0.35, 0.36);
    readNotes(nextPage, back);
  };
}
// Laisser au navigateur le défilement vertical et les pressions sur les boutons.
$("overlay").addEventListener("pointerdown", (e) => {
  if (!flipNote || e.pointerType !== "touch" || sleeping || document.hidden) return;
  // Dans le studio on peut également balayer les personnages eux-mêmes.
  const panelTouch = $("panel").contains(e.target);
  const visitTouch = watchingFlight || $("panel").classList.contains("tagCard") || witnessPart || $("panel").classList.contains("phoneCall") || (interviewing && !portraitPart && morning?.measure?.root.visible) || (viewingCard && $("panel").classList.contains("postcard")) || s.visit && (s.visit.mission === 8 || $("panel").classList.contains("conversation"));
  if (!panelTouch && !visitTouch && !joseSpeaking && !cartPart && !reunionPart && !advising && !watchingProof && (!photoSession || photoSession.print)) return;
  noteGesture = null;
  if (!e.isPrimary || e.target.closest("button")) return;
  noteGesture = { id: e.pointerId, x: e.clientX, y: e.clientY };
  (panelTouch ? $("panel") : $("overlay")).setPointerCapture(e.pointerId);
});
$("overlay").addEventListener("pointerup", (e) => {
  if (noteGesture?.id !== e.pointerId) return;
  const dx = e.clientX - noteGesture.x,
    dy = e.clientY - noteGesture.y;
  noteGesture = null;
  if (Math.abs(dx) >= 48 && Math.abs(dx) > 1.6 * Math.abs(dy))
    flipNote?.($("panel").matches(".spinPause,.launch") ? Math.sign(dx) : -Math.sign(dx));
});
for (const type of ["pointercancel", "lostpointercapture"])
  $("overlay").addEventListener(type, (e) => {
    if (noteGesture?.id === e.pointerId) noteGesture = null;
  });
function broadcast(part = "question", reviewDone = null) {
  if (!reviewDone && s.broadcast !== part) {
    s.broadcast = part;
    saveCheckpoint();
  }
  const again = () => broadcast("question", reviewDone);
  const leave = reviewDone || (() => {
    delete s.broadcast;
    saveCheckpoint();
    play();
  });
  if (part === "lavender") {
    say("Le Bac à linge",
      "Toutes les chaussettes sentent la lavande en sortant d’ici. Il nous faut une preuve !",
      again, "Réessayer");
  } else if (part === "kitten") {
    say("Micheline",
      "Sur l’image, on voit son chaton brodé sortir du tambour. Berte était dans le linge propre !",
      () => broadcast("suitcase", reviewDone));
  } else if (part === "suitcase") {
    say(missions[6][3], missions[6][4], reviewDone || next,
      reviewDone ? "Retour aux indices" : "Au jardin !");
  } else {
    panel(
      "Téléplacard en direct",
      "<p>Quel détail prouve que Bernadette est innocente ?</p>",
      [
        ["L’odeur de lavande", () => broadcast("lavender", reviewDone)],
        ["Le chaton à la sortie", () => broadcast("kitten", reviewDone)],
        ["Relire mes indices", () => readNotes(5, again)],
      ],
      leave,
      "talk",
    );
  }
  if (part === "suitcase") frameInterview(false);
  else frameMotifs(part,true);
  if (part === "question") $("panel").classList.add("broadcast");
  if (!reviewDone) dialogueNotice(true);
}
let postcardSet = null,
  viewingCard = false;
function travelCase(parent) {
  const trunk = group(parent);
  box(trunk, 0xcf6024, 0, 0.27, 0, 2.32, 0.54, 1.24, 0.12);
  box(trunk, 0xffb840, 0, 0.5, 0, 2.38, 0.13, 1.28, 0.06);
  box(trunk, 0x924132, 0, 0.565, 0, 2.19, 0.03, 1.1, 0.01);
  for (const k of [-1, 1]) {
    box(trunk, wood, k * 0.81, 0.26, 0, 0.17, 0.5, 1.27, 0.02);
    box(trunk, gold, k * 0.81, 0.43, 0.65, 0.22, 0.21, 0.05, 0.021);
  }
  box(trunk, cream, 0, 0.3, 0.646, 0.76, 0.37, 0.024, 0.01);
  luggageCode(trunk, 0, 0.3, 0.67, 0.74);
  return trunk;
}
function souvenirModels(room) {
  const gifts = {};
  for (const [name, model] of Object.entries(companion.userData.gifts)) {
    const pivot = group(room),
      copy = model.clone();
    copy.visible = true;
    copy.position.set(
      0,
      name === "lunettes" ? -1.15 : -0.69,
      name === "lunettes" ? -0.54 : 0,
    );
    pivot.add(copy);
    gifts[name] = pivot;
  }
  return gifts;
}
function makePostcard() {
  const room = new T.Scene(),
    eye = new T.PerspectiveCamera(38, 1, 0.05, 80);
  room.background = new T.Color(0x8bddf2);
  const sun = new T.DirectionalLight(0xffe1a6, 2.4);
  sun.position.set(-4, 6, 4);
  const rim = new T.DirectionalLight(0xffae75, 1.7);
  rim.position.set(2, 3, -4);
  room.add(sun, rim, new T.HemisphereLight(0xfffbef, 0xf4b5a5, 1.26));
  const boat = postcardLandscape(room, false);
  const luggage = batch(travelCase(room));
  luggage.position.set(1.17, .02, 0);
  const guest = sock(room, "#ff88bb", true);
  guest.position.set(-1.37, 0.015, 0.03);
  guest.rotation.y = 0.44;
  const shade = shadow.clone();
  shade.visible = true;
  shade.position.set(-1.37, 0.004, 0.21);
  shade.scale.set(1.8, 1, 1.63);
  room.add(shade);
  const gifts = souvenirModels(room);
  return { room, eye, guest, gifts, models: Object.entries(gifts), boat, shade, luggage, t: 0 };
}
function postcardLandscape(room, sunset) {
  const beach = group(room);
  box(beach, sunset ? 0x287f9a : 0x14aec4, 0, 0.27, -6, 60, 0.25, 9, 0.05);
  box(beach, 0xffdb92, 0, -0.24, 1, 30, 0.46, 6, 0.18);
  // L’horizon et les îlots sont surélevés comme sur un décor de théâtre.
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const high = 1.28 + Math.sin(i * 1.52) * 0.93;
      mesh(
        beach,
        new T.CylinderGeometry(0.26, 1.78, high, 9),
        i === 1 ? 0x327972 : 0x41948b,
        side * (3.36 + i * 1.45),
        0.39 + high / 2,
        -9.4,
      );
    }
    const palm = props.find((p) => p.userData.palm).clone();
    palm.visible = true;
    palm.position.set(side * 3.49, 0, -1.59);
    palm.scale.setScalar(0.55);
    palm.rotation.z = side * 0.16;
    room.add(palm);
    for (let i = 0; i < 3; i++) {
      const bush = group(beach, side * (2.67 + i * 0.32), 0.22, -0.21);
      ball(bush, 0x438853, 0, 0, 0, 0.27, 0.26, 0.31);
      flower(bush, 0, 0.13, 0.28, 0.095);
    }
  }
  for (let i = 0; i < 24; i++) {
    const row = i % 4;
    box(
      beach,
      0x8be9e4,
      Math.sin(7 * i) * 6,
      0.404,
      -2 - row * 1.37,
      0.35 + (i % 3) * 0.24,
      0.022,
      0.062,
      0.009,
    );
  }
  if (sunset) {
    // Une pente douce rejoint le sable au lieu de laisser voir le bord du décor.
    box(beach, 0x54c8c4, 0, .16, -1.26, 30, .045, 1.42, .015).rotation.x = .35;
    for (let i = -14; i <= 14; i++) {
      ball(beach, 0xcaf5dd, i*.48, .033, -.83+.052*Math.sin(i*2),
        .34, .06, .11);
    }
    ball(beach, 0xffeda1, -2.04, 2.9, -10, .91, .91, .2);
    for (let i=0; i<10; i++)
      box(beach, 0xffc57c, -1.69+.13*Math.sin(i*4), .418, -8+i*.58,
        .96-.058*i, .021, .086, .01);
  } else {
    ball(beach, 0xfff1b1, 0.35, 2.76, -10, 0.63, 0.63, 0.2);
  }
  batch(beach);
  const boat = sailboat.clone();
  boat.visible = true;
  boat.position.set(0, 0.41, -6.8);
  boat.scale.setScalar(sunset ? .165 : .22);
  room.add(boat);
  return boat;
}
// Le même paysage que sur la carte de Berte, au soleil couchant.
function sunsetStage(room) {
  const root = group(room, 0, .41, 0);
  const boat = postcardLandscape(root, true);
  sunsetSky(root,9,-12);
  const shells = group(root);
  shellSpots.forEach(([,,,color], i) => {
    const shell = makeShell(color);
    shell.position.set((i-1)*.56, .09, 1.15 + (i%2)*.17);
    shell.rotation.set(-.35, .13*(i-1), .29*(1-i));
    shell.scale.setScalar(.52);
    shells.add(shell);
  });
  return {root, boat};
}
function sunsetSky(root,height,depth) {
  const gradient = document.createElement("canvas");
  gradient.width = 2;
  gradient.height = 128;
  const ctx = gradient.getContext("2d");
  const sky = ctx.createLinearGradient(0, 0, 0, 128);
  sky.addColorStop(0, "#43327e");
  sky.addColorStop(.37, "#b55da0");
  sky.addColorStop(.71, "#ff906f");
  sky.addColorStop(1, "#ffe3a1");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 2, 128);
  const map = new T.CanvasTexture(gradient);
  map.colorSpace = T.SRGBColorSpace;
  const horizon = new T.Mesh(new T.PlaneGeometry(90, height),
    new T.MeshBasicMaterial({ map }));
  horizon.position.set(0, height/2-.5, depth);
  root.add(horizon);
}
// La carte ne se matérialise que lors de la relecture. La garder hors de
// la scène de choix du cadeau, même après plusieurs visites chez José.
function makeCardBack(room) {
  const sheet = group(room, 0, 1.14, .03);
  box(sheet, 0xcf8654, 0, 0, 0, 4.08, 2.08, .065, .03);
  const paper = document.createElement("canvas");
  paper.width = 1024;
  paper.height = 512;
  const c = paper.getContext("2d");
  c.fillStyle = "#fff4d6";
  c.fillRect(0, 0, 1024, 512);
  // Bordure avion et quadrillage du manuscrit.
  c.save();
  c.transform(1, 0, -.55, 1, 0, 0);
  for (let x=0;x<1340;x+=44) {
    c.fillStyle = x%88 ? "#c92f57" : "#227187";
    c.fillRect(x,0,26,512);
  }
  c.restore();
  c.fillStyle = "#fff5db";
  c.fillRect(16,16,992,480);
  c.fillStyle = "#bbd6de";
  for(let x=49;x<490;x+=32)c.fillRect(x,38,1.5,436);
  for(let y=56;y<470;y+=32)c.fillRect(34,y,451,1.5);
  c.fillStyle = "#e79a99";
  c.fillRect(80,38,3,436);
  c.fillStyle = "#b98062";
  c.fillRect(509,38,3,436);
  for(let y=298;y<=458;y+=80)c.fillRect(546,y,420,2);
  c.fillStyle = "#253562";
  c.font = "italic bold 51px serif";
  c.fillText("Pour ma jumelle",90,114,386);
  c.fillText("Micheline",554,285);
  c.font = "bold 40px sans-serif";
  c.fillText("Chez Timéo",554,365);
  c.fillText("Plouf-les-Bains",554,445);
  c.save();
  c.translate(745,129);
  c.rotate(-.18);
  c.strokeStyle = c.fillStyle = "#276778";
  c.lineWidth = 5;
  c.beginPath();
  c.arc(0,0,84,0,tau);
  c.stroke();
  c.font = "bold 33px sans-serif";
  c.textAlign = "center";
  c.fillText("TAHITI",0,10);
  for(const y of [-30,30])c.fillRect(-65,y,130,4);
  c.restore();
  const map = new T.CanvasTexture(paper);
  map.colorSpace = T.SRGBColorSpace;
  mesh(sheet,new T.PlaneGeometry(4,2),new T.MeshBasicMaterial({map}),0,0,.034);
  const relief = group(sheet);
  // Timbre au tiaré et fil de laine rose en forme de cœur.
  box(relief,teal,1.57,.48,.05,.52,.66,.035,.016);
  flower(relief,1.57,.48,.086,.125);
  cord(relief,pink,[
    [-1.81,-.69,.09],[-1.54,-.72,.09],[-.99,-.61,.09],
    [-.49,-.06,.09],[-.56,.24,.09],[-.8,.24,.09],[-.99,.06,.09],
    [-1.2,.24,.09],[-1.43,.24,.09],[-1.54,-.06,.09],
    [-.99,-.61,.13],[-.55,-.71,.09],[-.28,-.57,.09],
  ],.041);
  flower(relief,-.43,-.61,.126,.105);
  batch(relief);
  return sheet;
}
function showCard(gift, reverse = false) {
  postcardSet ??= makePostcard();
  postcardSet.gift = gift;
  if (reverse) postcardSet.sheet ??= makeCardBack(postcardSet.room);
  if (postcardSet.sheet) postcardSet.sheet.visible = reverse;
  postcardSet.luggage.visible = postcardSet.guest.visible = postcardSet.shade.visible = !reverse;
  postcardSet.width = postcardSet.t = 0;
  viewingCard = true;
  $("panel").className = "studio";
}
function drawCard(dt) {
  if (holdStudioPose(postcardSet)) return;
  const { room, eye, guest, models, boat, gift, still } = postcardSet;
  frameSet(postcardSet, 2.64, 6.3, 1.09);
  const t = still ? 0 : (postcardSet.t += dt);
  boat.position.x = -0.48 + 1.1 * Math.sin(0.23 * t);
  boat.rotation.z = 0.086 * Math.sin(t * 1.45);
  const sheet = postcardSet.sheet;
  if (sheet?.visible) {
    sheet.rotation.y = still ? 0 : .055 * Math.sin(t) - 1.4 * (1 - T.MathUtils.smootherstep(t,0,.42));
    sheet.rotation.z = still ? 0 : .023 * Math.sin(t * 1.3);
  }
  guest.userData.eyes.scale.y =
    1 - 0.95 * Math.max(0, 1 - Math.abs((t % 3.7) - 0.7) / 0.09);
  guest.userData.arms[1].rotation.z = 1.12 + 0.2 * Math.sin(4 * t);
  guest.rotation.z = 0.05 * Math.sin(t * 3);
  for (const [name, object] of models) {
    const glasses = name === "lunettes";
    object.visible = !sheet?.visible && (!gift || gift === name);
    if (!object.visible) continue;
    const phase = t * 2 + (glasses ? 0 : pi);
    const size = gift ? (glasses ? 2.3 : 1.41) : glasses ? 1.32 : 0.88;
    object.position.set(
      gift ? 1.17 : glasses ? 1.78 : 0.55,
      1.34 + 0.079 * Math.sin(phase),
      0,
    );
    object.rotation.set(
      0.08,
      0.43 * Math.sin(t * 1.42),
      0.09 * Math.cos(phase),
    );
    object.scale.setScalar(
      size * (0.86 + 0.14 * T.MathUtils.smootherstep(t, 0, 0.36)),
    );
  }
  r.render(room, eye);
}
function reviewCard(done, button = "Retour aux indices", reverse = false) {
  const gift = s.gift || "chemise";
  const turn = () => {
    sound("turnTag", reverse ? -.24 : .24, .42);
    reviewCard(done, button, !reverse);
  };
  const line = reverse
    ? "J’ai toute la valise de Gérard pour moi. Devine quoi ? Je dors quand même sur ma moitié. — Berte"
    : gift === "lunettes"
      ? "Micheline, j’ai rapporté des lunettes à José. Deux verres pour lui, mais combien pour toutes ses mouches ?"
      : "Chère Micheline, j’ai trouvé une chemise à fleurs pour José. Ses mouches vont se croire en vacances !";
  panel(reverse ? "Pour ma jumelle" : "Carte de Berte", "<p>" + line + "</p>",
    [[button,done],[reverse ? "Voir le recto" : "Retourner",turn,false]],done,"talk","Berte");
  showCard(gift,reverse);
  $("panel").classList.add("interview","postcard");
  flipNote = turn;
}
function postcard() {
  panel(
    "Une carte pour Micheline",
    "<p>Au fond de la valise, Berte découvre une carte postale. Quel souvenir rapporter à José ?</p>",
    [
      ["Une chemise à fleurs", () => chooseGift("chemise")],
      ["Des lunettes de soleil", () => chooseGift("lunettes")],
    ],
    play,
    "talk",
  );
  showCard(null);
  $("panel").classList.add("interview");
}
function chooseGift(gift) {
  s.pendingGift = gift;
  saveCheckpoint();
  previewGift();
}
function pendingNotice(label) {
  if (saveStatus.progress) return "";
  return "<small role='alert' data-pending-progress>" +
    (saveStatus.conflict ? "Partie modifiée ailleurs." : label) + "</small>";
}
function previewGift() {
  const confirm = () => {
    s.gift = s.pendingGift;
    delete s.pendingGift;
    next();
  };
  const revise = () => {
    delete s.pendingGift;
    saveCheckpoint();
    postcard();
  };
  panel(
    "Berte · " +
      (s.pendingGift === "lunettes"
        ? "Les lunettes de José"
        : "La chemise de José"),
    '<p class="giftLine">' + missions[9][4] + '</p>' +
      '<span class="giftHint">Balaye ou utilise L1/R1 pour comparer</span>' +
      pendingNotice("Choix non enregistré"),
    [
      ["Glisser la carte dans la valise", confirm],
      ["Changer de cadeau", revise],
    ],
    revise,
    "talk",
  );
  showCard(s.pendingGift);
  $("panel").classList.add("interview", "postcard");
  flipNote = delta => {
    sound("turnTag", delta * .25, .4);
    chooseGift(s.pendingGift === "lunettes" ? "chemise" : "lunettes");
  };
}
let witnessScene;
// Gros plan du motif RRB, repris sur la pince et à l’atelier.
function witnessStitches(room) {
  const card = group(room,0,1.18,.45);
  box(card,0x392355,0,0,0,4.8,1.94,.26,.13);
  box(card,0x563b75,0,0,.11,4.56,1.72,.12,.06);
  for (const side of [-1,1]) {
    for(let i=-7;i<=7;i++)
      box(card,0xd4a1ce,i*.286,side*.72,.18,.15,.033,.03,.012);
    ring(card,0xe8aa55,side*1.95,0,.18,.143,.045);
  }
  for(const [index,stitch] of [...stitchPatterns[0]].entries()){
    const loop = group(card,(index-1)*1.08,0,.28);
    const tint = stitch==="R" ? 0xff4385 : 0xfff8e7;
    cord(loop,tint,[[-.4,-.41,0],[-.12,-.28,0],[.28,.18,.08],[.21,.45,.07],
      [-.17,.44,.05],[-.28,.23,.04],[.1,-.31,.17],[.4,-.41,0]],.102);
    for(const side of [-1,1]) ball(loop,0x2c1748,side*.4,-.41,-.09,.14,.11,.03);
  }
  return batch(card);
}
function witness(part = "intro", reviewDone = null) {
  if (!reviewDone && s.witness !== part) {
    s.witness = part;
    saveCheckpoint();
  }
  const [, , , who, line] = missions[1];
  const turn = name => () => witness(name, reviewDone);
  if (part === "tease")
    say("Micheline", "Prends pas la grosse tête, face de chaussure !", turn("albert"));
  else if (part === "albert")
    say("Albert", "MICHELINE !", turn("reply"));
  else if (part === "reply")
    panel("Micheline", "<p>QUOI, ALBERT ?!</p>", [
      ["Suite  ›", turn("clue")], ["Voir le fil", turn("thread")],
    ], turn("clue"), "talk");
  else if (part === "thread" || part === "again")
    panel("Albert", part === "thread"
      ? "<p>Regarde bien. Combien de mailles roses ?</p>"
      : "<p>La dernière est blanche. Et les autres ?</p>", [
        ["Une", turn("again")], ["Deux", turn("match")],
      ], turn("reply"), "talk");
  else if (part === "match")
    say("Micheline", "Deux roses, une blanche… C’est la couture de maman ! Où as-tu vu ça ?", turn("clue"));
  else if (part === "clue")
    say(who, line, reviewDone || next, reviewDone ? "Retour aux indices" : "Chercher le fil");
  else panel(
    who,
    "<p>Vous avez devant vous le seul, l’unique, l’irremplaçable…</p>",
    [
      ["Tu as vu ma sœur ?", turn("clue")],
      ["Prends pas la grosse tête !", turn("tease")],
    ],
    reviewDone || (() => {
      delete s.witness;
      saveCheckpoint();
      play();
    }),
    "talk",
  );
  $("panel").className = (part === "clue" || part === "match") ? "studio interview witness detail" : "studio interview witness";
  witnessPart = part;
  if (!reviewDone) dialogueNotice(true);
  // Laisser au joueur le choix de regarder le fil ou de poursuivre.
  const exchange = ["intro","tease","albert","reply"];
  const current = exchange.indexOf(part);
  if (current >= 0) flipNote = delta => {
    const target = exchange[current + Math.sign(delta)];
    if (target) witness(target,reviewDone);
  };
  if (!witnessScene) {
    const {room, eye} = morningRoom();
    const trio = [actors[1].clone(), sock(room,"#ff5287",true), actors[0].clone()];
    // Le souvenir précède les retrouvailles et la remise de l’écusson.
    showSignature(trio[0]);
    const shadows = [];
    for (const [i, actor] of trio.entries()) {
      if (!actor.parent) room.add(actor);
      actor.visible = true;
      actor.position.set([-2.12,0.12,2.08][i],0.025,i===1?0.35:0);
      const shade = shadow.clone();
      shade.visible = true;
      shade.position.set(actor.position.x,0.018,actor.position.z+0.21);
      room.add(shade);
      shadows.push(shade);
    }
    witnessScene = {room,eye,trio,shadows};
  }
  const detail = part === "thread" || part === "again";
  if (detail) {
    witnessScene.stitches ??= witnessStitches(witnessScene.room);
    $("panel").querySelector("p").setAttribute("aria-description",
      "De gauche à droite, une boucle rose, une rose et une blanche.");
  }
  if (witnessScene.stitches) witnessScene.stitches.visible = detail;
  for (const node of [...witnessScene.trio,...witnessScene.shadows]) node.visible = !detail;
  witnessScene.width = witnessScene.t = 0;
}
function drawWitness(dt) {
  const shot = witnessScene;
  const still = reducedMotion.matches;
  const detail = shot.stitches?.visible;
  // Laisser le temps de lire sans redessiner un plan immobile.
  if (shot.wasStill === still && (still || (detail && shot.t >= .8)) &&
      shot.width === innerWidth && shot.height === innerHeight) return;
  shot.wasStill = still;
  const t = shot.t += dt;
  if (detail) {
    frameSet(shot,2.42,5.32,1.18);
    shot.stitches.rotation.y = still ? 0 : -.34*(1-T.MathUtils.smootherstep(t,0,.8));
    return r.render(shot.room,shot.eye);
  }
  frameSet(shot,3.08,8.15,1.18);
  const speaking = witnessPart === "albert" ? 2 :
    ["tease","reply","match"].includes(witnessPart) ? 1 : 0;
  const surprise = witnessPart === "albert" || witnessPart === "reply";
  const focus = still ? 0 : T.MathUtils.smootherstep(t,0,1.4);
  shot.eye.position.x = (speaking-1)*.4*focus;
  shot.eye.lookAt((speaking-1)*.23*focus,1.18,0);
  for (const [i, actor] of shot.trio.entries()) {
    const active = i === speaking;
    const arc = Math.min(1,t/.42);
    const lift = !still && active && surprise ? 1.24*arc*(1-arc) : 0;
    actor.position.y = (i===0 ? -.17 : .025)+lift;
    actor.rotation.x = 0;
    actor.rotation.z = active && !still ? .056*Math.sin(7*t) : .018*(1-i);
    actor.rotation.y = i===1 ? (surprise ? .65 : -.65) : (1-i)*.45;
    const size = (i===1 ? 1.55 : 2.1)-lift;
    shot.shadows[i].scale.set(size,1,size*.66);
  }
  const {arms,eyes} = shot.trio[1].userData;
  arms[0].rotation.z = witnessPart === "tease" ? -1.18 : -.18;
  arms[1].rotation.z = witnessPart === "reply" ? 1.29 : .18;
  eyes.scale.y = still ? 1 : 1-.95*Math.max(0,1-Math.abs((t%3.7)-1.1)/.09);
  r.render(shot.room,shot.eye);
}

// Témoins encore présents dans la maison une fois les jumelles réunies.
function placeAlbert() {
  actors[0].visible = s.step !== 11;
  const [x, z] = s.step === 12 ? albertAtHome : missions[0];
  actors[0].position.set(x, 0, z);
}
// Message laissé pendant la disparition, accessible après les retrouvailles.
const timeoMessage = [
  ["Timéo", "Papa ? Regarde dans ta valise. Il me manque la rose avec les fleurs et le chaton."],
  ["Timéo", "Dis-lui que je lui garde le pied droit. En attendant, je vais à cloche-pied."],
  ["Micheline", "Alors, les boum… boum… boum… Ce n’était pas Bernadette qui essorait ?"],
  ["Berte", "Non. C’était Timéo qui me gardait une place."],
];
const neighbours = [
  {
    mission: 0,
    at: albertAtHome,
    label: "Albert",
    lines: () => [
      [
        "Albert",
        "Berte ! Tu te souviens de notre première rencontre dans le caddie ?",
      ],
      [
        "Berte",
        "Timéo nous avait choisis ensemble. Toi, tu avais déjà les deux jambes par-dessus bord !",
      ],
      [
        "Micheline",
        "Et pendant que je cherchais ma sœur, monsieur me disait de ne pas m’en faire…",
      ],
      ["Albert", "Tu m’as répondu « Parle dans la ceinture » !"],
      [
        "Berte",
        s.medals?.length === 5
          ? "Et maintenant, cinq étoiles ! Albert, tu as une poche pour les ranger ?"
          : "Tu sais, Albert, moi aussi j’avais peur. Alors dans la valise, je me suis glissée dans une poche. Ça me rappelait le caddie.",
      ],
      [
        "Albert",
        s.medals?.length === 5
          ? "Deux ! Mais cette fois, on vérifie les poches avant de partir."
          : "La prochaine fois, on met nos trois noms sur l’étiquette.",
      ],
    ],
  },
  {
    mission: 1,
    label: "Le témoin",
    lines: () => [
      [
        "Jean-Patrique-Michel",
        s.signature === "chaton"
          ? "Votre chaton a fait la une de Téléplacard ! On me demande s’il a un nom."
          : s.signature === "fleur"
            ? "Vos fleurs ont fait la une de Téléplacard ! On me prend pour le printemps."
            : "Une seconde, les filles ! Vous pourriez signer mon tee-shirt ? C’est pour la une de Téléplacard.",
      ],
      [
        "Micheline",
        s.signature === "chaton"
          ? "Jean-Patrique-Miaou. Le seul et l’unique !"
          : s.signature === "fleur"
            ? "Et Bernadette te propose un programme arrosage ?"
            : "D’accord, mais pas sur le col. La dernière fois que tu as pris la grosse tête, on a dû l’élargir !",
      ],
    ],
  },
  {
    mission: 3,
    label: "Bernadette",
    lines: () => [
      [
        "Micheline",
        "Pardon, Bernadette. Avec ce parfum de lavande, j’étais sûre que tu avais avalé ma sœur.",
      ],
      [
        "Bernadette",
        s.teddy ? "Excuses acceptées. J’ai bien vu le flocon que tu as recousu sur Timi !"
          : s.coldWash ? "Excuses acceptées. Garde bien l’étiquette que tu as retrouvée dans mon hublot !"
          : "Excuses acceptées. Et pour Timi le tee-shirt, j’ai enfin retrouvé l’étiquette.",
      ],
      ["Berte", "Lavage à froid ?"],
      [
        "Bernadette",
        "Exactement. Quelqu’un a réglé le programme sur « soupe ».",
      ],
    ],
  },
  {
    mission: 8,
    label: "Répondeur",
    lines: () => [
      ["Gérard", "Message de Tahiti pour Timéo. Écoute bien, ta chaussette a quelque chose à te dire."],
      ["Berte", "Chut… Tu entends les vagues ? J’ai laissé ma valise ouverte pour en rapporter une à Micheline."],
      ["Micheline", "C’était donc ça, la flaque au fond de la valise ?"],
      ["Berte", "Non. Ça, c’est le maillot de bain de Gérard."],
    ],
  },
  {
    mission: 6,
    label: "Téléplacard",
    lines: () => [
      [
        "Monsieur le Bac à linge",
        "En direct de Plouf-les-Bains, une question pour Berte. Quel est ton plus beau souvenir de Tahiti ?",
      ],
      [
        "Berte",
        s.gift === "lunettes"
          ? "La tête de José quand je lui ai rapporté les lunettes. Il en voulait aussi pour chacune de ses mouches !"
          : s.gift === "chemise"
            ? "La chemise à fleurs de José. Ses mouches l’ont prise pour un jardin !"
            : "Le vol de retour. Dans la poche de Gérard, j’avais une place côté hublot.",
      ],
      ...(s.bestRings === 12
        ? [
            [
              "Monsieur le Bac à linge",
              "Douze anneaux sur douze ! Berte, un mot pour nos téléspectateurs ?",
            ],
            [
              "Berte",
              "Un jour, tout le placard me cherchait dans cette machine. Aujourd’hui, ils étaient tous au hublot pour m’encourager !",
            ],
            [
              "Micheline",
              "Moi, j’avais préparé la couronne. Et Albert, le chronomètre. Il l’a oublié dans sa poche…",
            ],
            ["Berte", "On l’a retrouvé au rinçage !"],
          ]
        : []),
      [
        "Micheline",
        !objective()
          ? "Et aujourd’hui, vingt-quatre boutons, cinq gardiens et deux chaussettes. Cette fois, le compte est bon !"
          : "Et la prochaine fois que tu pars en vacances, on fait la paire !",
      ],
    ],
  },
];
// Les écussons partagent leur géométrie entre la chambre et le plateau.
const signatureModels = new Map();
function showSignature(shirt, motif) {
  for (const child of shirt.children)
    if (child.name.startsWith("signature:")) child.visible = child.name === "signature:" + motif;
  if (!motif || shirt.getObjectByName("signature:" + motif)) return;
  if (!signatureModels.has(motif)) {
    const badge = new T.Group();
    badge.name = "signature:" + motif;
    ball(badge, 0x713259, 0, 0, 0, .29, .266, .032);
    for (let i = 0; i < 16; i++) {
      const t = i * tau / 16;
      ball(badge, cream, .255 * Math.cos(t), .232 * Math.sin(t), .018, .013);
    }
    if (motif === "chaton") embroiderKitten(group(badge, 0, -.35, -.844));
    else flower(badge, 0, 0, .058, .12);
    signatureModels.set(motif, batch(badge));
  }
  const patch = signatureModels.get(motif).clone();
  patch.position.set(-.31, .978, .396);
  shirt.add(patch);
}
function studioGuest(round, model, scale) {
  studio.guests ??= [];
  if (!studio.guests[round]) {
    const guest = model.clone();
    guest.scale.setScalar(scale);
    guest.position.copy(studio.reporter.position);
    guest.rotation.set(0, 0, 0);
    studio.room.add(guest);
    studio.guests[round] = guest;
  }
  studio.reporter.visible = false;
  studio.guest = studio.guests[round];
  studio.guest.visible = true;
  if (model === actors[1]) showSignature(studio.guest, s.signature);
}
function shirtPanel(speaker, name, line, actions, back) {
  livePanel(speaker, name, line, actions, back);
  $("panel").className = "studio interview";
  studioGuest(2, actors[1], .83);
}
function nearbyVisitor({mission, at}) {
  if (mission === "timi") return nearTimi(P.x, P.y, P.z);
  const [x,z] = at ?? missions[mission];
  return dist(x,z) < 2.55 && Math.abs(P.y - ground(x,z)) < 1.15;
}
function finishVisit() {
  if (s.visit) {
    delete s.visit;
    save();
  }
  play();
}
function visitNotice() {
  if (s.visit) dialogueNotice(s.visit.mission === 8);
}
function dialogueNotice(inHeader) {
  if (saveStatus.progress) return;
  const panel = $("panel");
  panel.insertAdjacentHTML("beforeend",pendingNotice("Dialogue non enregistré"));
  if (inHeader) {
    const header = document.createElement("div");
    header.className = "messageHeader";
    header.append(panel.querySelector("h2"), panel.querySelector("[data-pending-progress]"));
    panel.prepend(header);
  }
}
function signShirt(motif, restoring = false) {
  if (s.visit && !restoring) {
    s.visit.draft = motif ?? "choice";
    save();
  }
  if (!motif) {
    shirtPanel(2, "Berte",
      "Si on lui laissait un petit bout de notre paire ?",
      [["Un chaton", () => signShirt("chaton")], ["Une fleur", () => signShirt("fleur")]], finishVisit);
    return visitNotice();
  }
  const confirm = () => {
    delete s.visit;
    s.signature = motif;
    showSignature(actors[1], motif);
    saveCheckpoint();
    shirtPanel(0, "Jean-Patrique-Michel", motif === "chaton"
      ? "Il ronronne ! Ah non, c’est Bernadette qui essore."
      : "Deux fleurs ! José, dis à tes mouches de ne pas se poser sur moi !",
      [["Retour", play]], play);
    $("panel").querySelector("p").insertAdjacentHTML("beforeend", pendingNotice("Écusson non enregistré"));
  };
  shirtPanel(1, "Micheline", motif === "chaton"
    ? "Le même chaton que sur nos orteils. Ça te va ?"
    : "Une fleur pour chaque sœur. Ça te va ?",
    [["Coudre", confirm], ["Changer", () => signShirt()]], () => signShirt());
  showSignature(studio.guest, motif);
  visitNotice();
}
function interview(lines, index, visitor, restoring = false) {
  const [speaker, line] = lines[index];
  const mission = visitor.mission;
  if (!restoring) {
    const entering = !s.visit;
    s.visit = {mission, line:index};
    if (lines === timeoMessage) s.visit.timeo = true;
    if (entering) saveCheckpoint();
    else save();
  }
  const last = index + 1 === lines.length;
  const show = n => interview(lines, n, visitor);
  const advance = last ? finishVisit : () => show(index + 1);
  const navigate = () => {
    // Un balayage ne doit ni quitter la conversation ni valider un écusson.
    flipNote = delta => {
      const n = index + delta;
      if (n >= 0 && n < lines.length) show(n);
    };
    visitNotice();
  };
  if (mission === 1) {
    shirtPanel(index, speaker, line, index === 0
      ? [["Suite  ›", advance]]
      : [[s.signature ? "Changer l’écusson" : "Signer", () => signShirt()], ["Retour", finishVisit]], advance);
    return navigate();
  }
  if (mission !== 8) {
    const actions = [[last ? "Terminer" : `Suite · ${index+1}/${lines.length} ›`, advance]];
    if (index > 0) actions.push(["Précédent", () => show(index-1), false]);
    panel(speaker, "<p>" + line + "</p>", actions, advance, "talk");
    const controls = document.createElement("div");
    controls.className = "visitControls";
    controls.append(...$("panel").querySelectorAll("button"));
    $("panel").append(controls);
    if (lastPad) controls.firstElementChild.focus();
    $("panel").className="conversation";
    return navigate();
  }
  // Rejouer le message sur le plateau, hors de portée du gardien voisin.
  const buttons = [[last ? "Raccrocher" : `Suite · ${index+1}/${lines.length} ›`, advance]];
  if (index > 0 && !last) buttons.push(["Précédent", () => show(index-1), false]);
  if (index === 0) {
    const fromTim = lines === timeoMessage;
    buttons.push([fromTim ? "Écouter Gérard" : "Écouter Timéo",
      () => interview(fromTim ? visitor.lines() : timeoMessage, 0, visitor), false]);
  }
  if (last) buttons.push(["Réécouter", () => show(0), false]);
  livePanel(index < 2 ? 0 : index - 1, speaker, line, buttons, advance);
  $("panel").className = "studio interview";
  if (!studio.phone) {
    studio.phone = actors[8].clone();
    studio.phone.position.copy(studio.reporter.position);
    studio.waves = phoneWaves(studio.phone);
    studio.room.add(studio.phone);
  }
  studio.reporter.visible = false;
  studio.guest = studio.phone;
  studio.phone.visible = true;
  // Le ressac appartient au message de Tahiti. Timéo appelle de la maison.
  voicemail = index < 2 && lines !== timeoMessage;
  studio.hops = lines === timeoMessage && index === 1 && !restoring
    ? { elapsed: 0, count: 0 } : null;
  if (!restoring && index === 0) sound("beacon", 0, 0.4);
  navigate();
}
// Six écussons de tissu sur le présentoir de José.
let pairStudio, pairRound;
const emblems = ["Fleur", "Mouche", "Étoile"];
function makePairStudio() {
  const shot = morningRoom();
  const rack = group(shot.room);
  box(rack, wood, 0, 1.4, -0.35, 9.6, 2.56, 0.34, 0.15);
  box(rack, 0x382554, 0, 1.4, -0.18, 9.42, 2.35, 0.1);
  batch(rack);
  // Quatre coins en fil doré encadrent la carte que la manette va retourner.
  const cursor = group(shot.room, 0, 1.4, .09);
  for (const x of [-1, 1]) {
    for (const y of [-1, 1]) {
      box(cursor, gold, x*.717, y*.86, 0, .072, .39, .08, .025);
      box(cursor, gold, x*.565, y*1.026, 0, .37, .074, .08, .025);
    }
  }
  shot.cursor = batch(cursor);
  shot.tiles = [];
  for (let i = 0; i < 6; i++) {
    const pivot = group(shot.room, (i - 2.5) * 1.53, 1.4, 0.12);
    const lid = group(pivot);
    box(lid, teal, 0, 0, 0, 1.35, 1.94, 0.24, 0.12);
    ring(lid, cream, 0, 0, 0.14, 0.38, 0.046);
    for (const x of [-1, 1])
      for (const y of [-1, 1])
        ball(lid, ink, x * 0.115, y * 0.115, 0.13, 0.066);
    batch(lid);
    const faces = emblems.map((_, id) => {
      const tile = group(pivot);
      box(
        tile,
        [0xd53b75, 0x97ddbf, 0x353577][id],
        0,
        0,
        0,
        1.35,
        1.94,
        0.24,
        0.12,
      );
      if (!id) flower(tile, 0, 0, 0.23, 0.33);
      if (id === 1) {
        const fly = group(tile, 0, -0.72, -1.71);
        fly.scale.setScalar(2.08);
        embroiderFly(fly);
      }
      if (id === 2)
        for (let j = 0; j < 3; j++)
          box(tile, gold, 0, 0, 0.19, 0.15, 1.13, 0.08).rotation.z =
            (j * pi) / 3;
      return batch(tile);
    });
    const badge = box(pivot, gold, 0, -1.06, 0.12, 0.86, 0.094, 0.08);
    shot.tiles.push({ pivot, lid, faces, badge });
  }
  return shot;
}
function drawPairs(dt) {
  const shot = pairStudio;
  if (
    pairRound.still &&
    shot.width === innerWidth &&
    shot.height === innerHeight
  )
    return;
  pairRound.still = true;
  frameSet(shot, 2.88, 10.25, 1.4);
  shot.cursor.visible = pairRound.highlight;
  shot.cursor.position.x = shot.tiles[pairRound.column].pivot.position.x;
  const { deck, found, open } = pairRound;
  shot.tiles.forEach(({ pivot, lid, faces, badge }, i) => {
    const shown = found.has(i) || open.includes(i);
    const end = shown ? pi : 0;
    pivot.rotation.y = T.MathUtils.damp(pivot.rotation.y, end, 20, dt);
    if (Math.abs(pivot.rotation.y - end) < 0.004) pivot.rotation.y = end;
    else pairRound.still = false;
    lid.visible = pivot.rotation.y < pi / 2;
    faces.forEach((face, id) => {
      face.visible = !lid.visible && deck[i] === id;
      face.rotation.y = pi;
    });
    badge.visible = found.has(i);
  });
  r.render(shot.room, shot.eye);
}
// Projeter le toucher sur le présentoir, indépendamment de la rotation
// de chaque carte et de la résolution choisie pour le rendu mobile.
let studioPress;
function motifAt(e) {
  const choosingGift = viewingCard && !postcardSet?.gift;
  const shot = choosingGift ? postcardSet : washPanel ? washScene : teddyPart === "question" ? teddyStudio : insideWasher ? portholeScene : pairRound ? pairStudio : choosingMotif() ? portraitStudio : null;
  if (!shot || sleeping || document.hidden || e.target !== $("overlay") || !e.isPrimary) return -1;
  if (shot.width !== innerWidth || shot.height !== innerHeight) return -1;
  if (choosingGift) {
    // Inclure le vide entre les verres. En cas de chevauchement sur
    // petit écran, retenir le centre le plus proche du doigt.
    const project = model => {
      const v = model.position.clone().project(shot.eye);
      return { x: (1 + v.x) * innerWidth / 2, y: (1 - v.y) * innerHeight / 2 };
    };
    const shirt = project(shot.gifts.chemise), glasses = project(shot.gifts.lunettes);
    const distance = point => Math.hypot(e.clientX - point.x, e.clientY - point.y);
    const a = distance(shirt), b = distance(glasses);
    const radius = Math.max(24, (glasses.x - shirt.x) * .57);
    if (Math.min(a,b) > radius) return -1;
    return a < b ? 0 : 1;
  }
  const ray = new T.Raycaster();
  ray.setFromCamera({
    x: 2 * e.clientX / innerWidth - 1,
    y: 1 - 2 * e.clientY / innerHeight,
  }, shot.eye);
  if (shot === teddyStudio) {
    // Les silhouettes se touchent. Choisir la surface la plus proche du doigt.
    const hit = ray.intersectObjects([shot.shirt, shot.bear], true)[0];
    if (!hit) return -1;
    for (let node=hit.object; node; node=node.parent) {
      if (node === shot.shirt) return 0;
      if (node === shot.bear) return 1;
    }
    return -1;
  }
  const face = new T.Plane(new V(0, 0, 1), -0.24);
  const hit = ray.ray.intersectPlane(face, new V());
  if (!hit) return -1;
  if (insideWasher || washPanel) {
    for (let i=0; i<3; i++) {
      const angle = i*tau/3 - shot.wheel.rotation.z;
      if (Math.hypot(hit.x-1.08*Math.sin(angle),hit.y-1.08*Math.cos(angle)) <= .9) return i;
    }
    return -1;
  }
  if (shot === portraitStudio)
    return shot.hoops.findIndex(({position}) =>
      Math.hypot(hit.x - position.x, hit.y - position.y) <= 1.11);
  return shot.tiles.findIndex(({pivot}) =>
    Math.abs(hit.x - pivot.position.x) < .755 &&
    Math.abs(hit.y - pivot.position.y) < 1.08);
}
$("overlay").addEventListener("pointerdown", e => {
  if (e.button !== 0 || !e.isPrimary) return;
  if (alarmRound && e.target === $("overlay") && !sleeping && !document.hidden) {
    const {cx,cy,radius,value}=alarmRound;
    const d=Math.hypot(e.clientX-cx,e.clientY-cy);
    if(d<radius*.22||d>radius*1.22)return;
    studioPress = {
      id: e.pointerId, dial: true, angle: null, mark: value,
      x: e.clientX, y: e.clientY, tap: d >= radius * 0.48,
    };
    dragAlarm(studioPress,e);
    if(e.isTrusted)$("overlay").setPointerCapture(e.pointerId);
    return;
  }
  if (lesson && e.target === $("overlay") && !sleeping && !document.hidden) {
    if (e.clientX > lesson.span || e.clientY > lesson.depth) return;
    studioPress = { id:e.pointerId, x:e.clientX, y:e.clientY, start:lesson.t, preview:true };
    if (e.isTrusted) $("overlay").setPointerCapture(e.pointerId);
    return;
  }
  if ((fitting || inspectingShell) && e.target === $("overlay") && !sleeping && !document.hidden) {
    const turn=inspectingShell ? shellGallery : fittingRoom;
    studioPress = { id:e.pointerId, x:e.clientX, yaw:turn.yaw, turn };
    if (e.isTrusted) $("overlay").setPointerCapture(e.pointerId);
    return;
  }
  const index = motifAt(e);
  if (insideWasher && e.target === $("overlay") && !sleeping && !document.hidden &&
      portholeScene.width === innerWidth && portholeScene.height === innerHeight) {
    // Le centre projeté tient compte du cadre au-dessus du dialogue.
    const center = new V(0,0,.24).project(portholeScene.eye);
    const cx = (1+center.x)*innerWidth/2, cy = (1-center.y)*innerHeight/2;
    const radius = Math.abs(new V(2.9,0,.24).project(portholeScene.eye).x-center.x)*innerWidth/2;
    const start = Math.hypot(e.clientX-cx,e.clientY-cy);
    if (start >= radius*.14 && start <= radius*1.06) {
      studioPress = {index, id:e.pointerId, x:e.clientX, y:e.clientY, cx, cy, radius,
        origin:Math.atan2(cy-e.clientY,e.clientX-cx), rotation:portholeScene.wheel.rotation.z, offset:0};
      if (e.isTrusted) $("overlay").setPointerCapture(e.pointerId);
      return;
    }
  }
  studioPress = index < 0 ? null : {
    index, id: e.pointerId, x: e.clientX, y: e.clientY,
  };
});
function dragWasher(press,e) {
  const x=e.clientX-press.cx, y=press.cy-e.clientY;
  if (Math.hypot(x,y)<press.radius*.12) {
    press.cancelled = true;
    return;
  }
  const delta=Math.atan2(y,x)-press.origin;
  const offset=Math.atan2(Math.sin(delta),Math.cos(delta));
  if (!press.moving && Math.hypot(e.clientX-press.x,e.clientY-press.y)<9) return;
  press.moving=true;
  if (Math.abs(offset)>pi*.92) press.cancelled=true;
  if (press.cancelled) return;
  press.offset=clamp(offset,-tau/3,tau/3);
  portholeScene.wheel.rotation.z=press.rotation+press.offset;
  portholeScene.still=false;
}
$("overlay").addEventListener("pointermove", e => {
  const press = studioPress;
  if (press?.id !== e.pointerId) return;
  if (press.dial && alarmRound) return dragAlarm(press,e);
  if (press.preview) {
    if (lesson && Math.abs(e.clientX-press.x)>4) press.scrub = true;
    if (lesson && press.scrub) seekLesson(press.start+(e.clientX-press.x)*lesson.duration/lesson.span);
    return;
  }
  if (press.turn) {
    press.turn.yaw = Math.abs(e.clientX-press.x)>5 ? dragDisplay(press,e) : press.yaw;
    return;
  }
  if (press.radius) return dragWasher(press,e);
  if (Math.hypot(e.clientX - press.x, e.clientY - press.y) > 14) studioPress = null;
});
for (const type of ["pointercancel","lostpointercapture"])
  $("overlay").addEventListener(type, e => {
    if (studioPress?.id === e.pointerId) {
      if (studioPress.turn) studioPress.turn.yaw = studioPress.yaw;
      studioPress = null;
    }
  });
$("overlay").addEventListener("pointerup", e => {
  const press = studioPress;
  if (press?.id !== e.pointerId) return;
  studioPress = null;
  if (press.dial && alarmRound) {
    dragAlarm(press, e);
    // Un appui choisit les minutes dans l’heure courante. Seul un tour
    // continu franchit midi et change l’heure.
    if (press.tap && press.angle != null) {
      const tick = (Math.round(dialStep(0, press.angle)) + 12) % 12;
      turnAlarm(tick - alarmRound.value % 12, true);
    }
    return;
  }
  if (press.preview) {
    if (!lesson) return;
    if (press.scrub || Math.abs(e.clientX-press.x)>4)
      seekLesson(press.start+(e.clientX-press.x)*lesson.duration/lesson.span);
    else if (Math.abs(e.clientY-press.y)<12) seekLesson(lesson.keyTime);
    return;
  }
  if (press.turn) {
    if (Math.abs(e.clientX-press.x)>5) {
      press.turn.target=dragDisplay(press,e)%tau;
      press.turn.yaw=press.turn.target;
    } else press.turn.yaw=press.yaw;
    return;
  }
  if (press.radius) {
    dragWasher(press,e);
    if (press.cancelled) return;
    if (press.moving) {
      if (Math.abs(press.offset) >= pi/5) flipNote(Math.sign(press.offset));
      return;
    }
  }
  if (press.index < 0 || motifAt(e) !== press.index) return;
  if (teddyPart === "question") return askLaundryHint(press.index);
  if(washPanel){
    $("panel").querySelector('[data-wash="'+press.index+'"]')?.click();
    return;
  }
  if (insideWasher && s.examinedPocket && press.index === s.pocket) return;
  if (insideWasher && press.index !== s.pocket)
    return flipNote((press.index-s.pocket+3)%3===1 ? 1 : -1);
  $("panel").querySelectorAll("button")[insideWasher ? 1 : press.index].click();
});
function playPairs() {
  const previous = s.pairs;
  const deck = previous?.deck ?? [0, 0, 1, 1, 2, 2];
  for (let i = previous ? 0 : deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  const found = new Set(previous?.found);
  const open = previous ? [...previous.open] : [];
  let turns = previous?.turns ?? 0;
  function leave() {
    if (s.pairs) {
      delete s.pairs;
      save();
    }
    visitJose();
  }
  panel(
    "Trouve les trois paires",
    "",
    [
      ...deck.map((_, i) => [String(i + 1), () => flip(i), false]),
      ["Retour", leave],
    ],
    leave,
    "talk",
  );
  const panelEl = $("panel");
  panelEl.className = "studio pairs";
  const buttons = panelEl.querySelectorAll("button");
  const title = panelEl.querySelector("h2");
  if (s.bestPairs) title.textContent = "3 paires · Record " + s.bestPairs;
  title.setAttribute("aria-live", "polite");
  const attempts = document.createElement("small");
  attempts.setAttribute("role", "status");
  function status() {
    attempts.textContent = !saveStatus.progress
      ? "Non enregistré"
      : turns + (turns === 1 ? " coup" : " coups");
    attempts.classList.toggle("warning", !saveStatus.progress);
  }
  pairRound = { deck, found, open, column: previous?.column ?? 0, still: false, status,
    highlight: lastPad || !!previous };
  buttons.forEach((button, index) => button.onfocus = () => {
    if (!pairRound) return;
    if (index < 6) pairRound.column = index;
    pairRound.highlight = index < 6;
    pairRound.still = false;
  });
  pairStudio ??= makePairStudio();
  pairStudio.width = 0;
  for (const { pivot } of pairStudio.tiles) pivot.rotation.y = 0;
  if (previous) {
    refresh();
    status();
    buttons[previous.column].focus({preventScroll: true});
  }
  function flip(i) {
    if (found.has(i)) return;
    buttons[i].focus({preventScroll: true});
    if (open.length === 2) open.length = 0;
    if (open.includes(i)) return;
    open.push(i);
    pairRound.column = i;
    pairRound.still = false;
    sound(...pairCue(deck, open));
    const match = open.length === 2 && deck[open[0]] === deck[i];
    if (open.length === 2) turns++;
    if (match) {
      open.forEach((index) => found.add(index));
      open.length = 0;
    }
    refresh();
    if (found.size < 6) {
      s.pairs = { deck, found: [...found], open: [...open], turns, column: i };
      save();
      status();
      return;
    }
    delete s.pairs;
    if (!s.bestPairs || turns < s.bestPairs) s.bestPairs = turns;
    save();
    finish();
  }
  function refresh() {
    deck.forEach((id, n) => {
      const revealed = open.includes(n) || found.has(n);
      buttons[n].dataset.face = found.has(n) ? "found" : revealed ? "open" : "";
      buttons[n].setAttribute(
        "aria-label",
        n +
          1 +
          (revealed ? " · " + emblems[id] : "") +
          (found.has(n) ? " · paire trouvée" : ""),
      );
    });
    title.textContent =
      found.size / 2 +
      "/3 · " +
      (!open.length
        ? "Bravo !"
        : open.length === 2
          ? "Essaie encore"
          : emblems[deck[open[0]]]);
    title.append(attempts);
  }
  function finish() {
    challengeResult(
      "José",
      "<p>Trois paires en " +
        turns +
        " coups ! Record · " +
        s.bestPairs +
        ". Même mes mouches se rangent deux par deux !</p>",
      [
        ["Rejouer", playPairs],
        ["Retour chez José", visitJose],
      ],
      visitJose,
    );
  }
}
// L’essayage est une prévisualisation. Seul « Porter » change la partie.
let fittingRoom, fitting = false;
function makeFittingRoom() {
  const shot = morningRoom();
  const stage = group(shot.room);
  mesh(stage, new T.CylinderGeometry(1.22,1.26,.16,48), 0x733551, 0,.08,0);
  mesh(stage, new T.CylinderGeometry(1.2,1.21,.055,48), "#b74266", 0,.18,0);
  ring(stage,gold,0,.19,0,1.2,.031).rotation.x=pi/2;
  for(let i=0;i<32;i++){
    const a=i*tau/32;
    box(stage,cream,1.085*Math.sin(a),.208,1.085*Math.cos(a),.105,.018,.027,.008).rotation.y=a;
  }
  for (const side of [-1,1]) {
    const stand=group(stage,side*1.64,0,-.32);
    mesh(stand,new T.CylinderGeometry(.26,.32,.09,20),wood,0,.05,0);
    mesh(stand,new T.CylinderGeometry(.045,.045,1.95,12),gold,0,.99,0);
    ball(stand,gold,0,2,0,.1);
    for (let i=0;i<3;i++){
      const bobbin=group(stand,0,.4+.54*i,0);
      const col=outfitColors[side<0?i:4-i];
      mesh(bobbin,new T.CylinderGeometry(.205,.205,.36,24),col,0,0,0);
      for(let j=-3;j<=3;j++)ring(bobbin,col,0,j*.049,0,.194,.025).rotation.x=pi/2;
      for(const d of [-1,1])
        mesh(bobbin,new T.CylinderGeometry(.26,.26,.06,24),cream,0,d*.21,0);
    }
  }
  batch(stage);
  const shade=shadow.clone();
  shade.visible=true;
  shade.scale.set(1.45,1,1.62);
  shade.position.set(0,.217,.11);
  shot.room.add(shade);
  shot.models=[];
  return shot;
}
function tryOutfit() {
  const shot=fittingRoom ??= makeFittingRoom();
  const count=s.medals?.length===5 ? 5 : 4;
  let index=s.costume || 0;
  function describe(){
    const status = saveStatus.conflict ? "Partie modifiée ailleurs" : !saveStatus.progress ? "Non enregistré" :
      index === s.costume ? "Tenue portée" : "Essai";
    $("panel").querySelector("h2").textContent=status+" · "+outfitNames[index];
    shot.width=0;
  }
  function change(delta){
    cancelDisplayTurn(shot);
    if (shot.model) shot.model.visible=false;
    index=(index+count+delta)%count;
    const body=shot.models[index] ??= sock(shot.room,outfitColors[index],true);
    dressSatchel(body);
    body.visible=true;
    shot.model=body;
    shot.t=0;
    if(delta) sound("turnTag",delta*.3,.4);
    describe();
  }
  function wear(){
    s.costume=index;
    costume();
    saveCheckpoint();
    describe();
    if(saveStatus.progress) sound("magic",0,.38);
  }
  panel("Essayage", "", [
    ["Autre tenue",()=>change(1),false],
    ["Tourner",()=>{shot.target+=pi; sound("swish",0,.32);},false],
    ["Porter",wear,false],["Retour",visitJose],
  ],visitJose,"talk");
  $("panel").className="studio interview fourChoices";
  $("panel").querySelector("h2").setAttribute("aria-live","polite");
  shot.yaw=shot.target=0;
  fitting=true;
  flipNote=change;
  stitchStatus=describe;
  change(0);
}
// Une rotation au doigt reste provisoire jusqu’au relâchement.
// Une commande manette peut sélectionner un autre modèle entre-temps.
function cancelDisplayTurn(shot) {
  if (studioPress?.turn !== shot) return;
  shot.yaw = studioPress.yaw;
  studioPress = null;
}
function dragDisplay(press,e) {
  return press.yaw + (e.clientX-press.x)*pi/Math.min(260,innerWidth*.4);
}
function rotateDisplay(shot,dt,still){
  if (!studioPress?.turn) {
    const stick = padAxis(2);
    if (stick) {
      shot.target = shot.yaw = (shot.yaw + stick * dt * 3) % tau;
    } else {
      shot.yaw = still ? shot.target : T.MathUtils.damp(shot.yaw, shot.target, 8, dt);
    }
    if (Math.abs(shot.yaw-shot.target)<.001) shot.yaw=shot.target;
  }
}
function drawFitting(dt){
  const shot=fittingRoom;
  const still = reducedMotion.matches;
  const t = still ? 0 : (shot.t += dt);
  const body=shot.model;
  rotateDisplay(shot,dt,still);
  if (still && shot.still && shot.lastYaw === shot.yaw &&
      shot.width === innerWidth && shot.height === innerHeight) return;
  shot.lastYaw = shot.yaw;
  shot.still = still;
  frameSet(shot,2.56,4.12,1.1);
  body.rotation.y=shot.yaw+.09*Math.sin(2.1*t);
  body.position.y=.22+.14*Math.max(0,1-t/.55)*Math.abs(Math.sin(t*11));
  body.userData.eyes.scale.y=1-.94*Math.max(0,1-Math.abs((t%3.1)-1.85)/.11);
  body.userData.arms.forEach((arm,i)=>{
    arm.rotation.z=(i?1:-1)*(.54+.16*Math.sin(3*t+i));
  });
  r.render(shot.room,shot.eye);
}
const joseLines=[
  ["Micheline","José… Quand Berte a disparu, j’ai dit que je risquais de faire la paire avec toi."],
  ["José","Je sais. J’étais juste derrière la pile de serviettes."],
  ["Micheline","Pardon. J’avais peur de ne plus jamais revoir ma sœur."],
  ["Berte","Et si on sortait tous les trois ?"],
  ["José","D’accord. Mais qui se charge de trouver un troisième pied à Timéo ?"],
  ["Micheline","Et tes six mouches, José ? Elles aussi, elles cherchent leur jumelle ?"],
  ["José","Trois paires ! Et pas une seule à mettre dans la machine de Bernadette."],
];
let joseScene, joseSpeaking=false;
function buildJoseVisit(){
  const shot=morningRoom(), {room}=shot;
  shot.host=jose(room,true,false);
  shot.gifts=shot.host.userData.gifts;
  shot.twins=[null,sock(room,"#ff88bb",true,"chaton",false)];
  shot.shadows=[-1,0,1].map(side=>{
    const shade=shadow.clone();
    shade.visible=true;
    shade.position.set(side*1.76,.021,side?.18:.5);
    room.add(shade);
    return shade;
  });
  // Six mouches comme sur le revers de José, avec deux ailes articulées.
  const model=group(room);
  ball(model,ink,0,0,0,.106,.132,.083);
  for(const side of [-1,1]){
    ball(model,cream,side*.043,.04,.073,.042);
    ball(model,ink,side*.039,.033,.108,.022);
  }
  batch(model);
  for(const side of [-1,1]){
    const wing=group(model,side*.071,.052,0);
    ball(wing,0xb9f4ff,side*.084,.04,0,.123,.066,.028).rotation.z=side*.47;
  }
  // Les pivots restent indépendants. Les corps et les ailes transmettent
  // seulement leurs matrices au GPU, sans dupliquer les appels de rendu.
  room.remove(model);
  shot.flies=Array.from({length:6},(_,i)=>i ? model.clone() : model);
  const parts=new Map();
  for(const fly of shot.flies){
    fly.traverse(part=>{
      if(!part.isMesh)return;
      if(!parts.has(part.geometry))parts.set(part.geometry,[]);
      parts.get(part.geometry).push(part);
    });
  }
  shot.swarms=Array.from(parts,([geo,meshes])=>({
    instances:effectBatch(meshes.length,geo,meshes[0].material,room),meshes
  }));
  return shot;
}
function joseTalk(index=0,restored=false){
  const [name,line]=joseLines[index];
  const previous=joseSpeaking ? joseScene : null;
  if(!restored){
    const first=s.joseLine==null;
    s.joseLine=index;
    if(first)saveCheckpoint();
    else save();
  }
  const finish=()=>{
    delete s.joseLine;
    save();
    play();
  };
  const last=index===4 || index===joseLines.length-1;
  const advance=last ? finish : ()=>joseTalk(index+1);
  const buttons=[[last?"À bientôt":"Suite  ›",advance]];
  if(index===4)buttons.push(["Et tes mouches ?",()=>joseTalk(5)]);
  panel(name,"<p>"+line+"</p>"+pendingNotice("Dialogue non enregistré"),
    buttons,advance,"talk");
  $("panel").className="studio interview cart"+(index===4?"":" witness detail");
  flipNote=dir=>{
    const n=index+dir;
    if(n>=0 && n<joseLines.length)joseTalk(n);
  };
  joseSpeaking=true;
  joseScene??=buildJoseVisit();
  prepareTwins(joseScene);
  joseScene.width=0;
  joseScene.t=restored?1.5:0;
  joseScene.fromClose=previous?.close??0;
  joseScene.fromPairs=previous?.pairs??0;
  joseScene.foley=index===6 && !restored && !reducedMotion.matches;
}
function drawJoseVisit(dt){
  const shot=joseScene;
  if(holdStudioPose(shot))return;
  frameSet(shot,3.35,6.14,1.49);
  const line=s.joseLine, speaker=[0,1,0,2,1,0,1][line];
  const t=shot.t+=dt, still=shot.still;
  const ease=still?1:T.MathUtils.smootherstep(t,0,.86);
  const close=shot.close=T.MathUtils.lerp(shot.fromClose,line>=3?1:0,ease);
  const paired=shot.pairs=T.MathUtils.lerp(shot.fromPairs,line===6?1:0,ease);
  if(shot.foley && t>=.18){
    shot.foley=false;
    if(!still)sound("wings",-.32,.29,.32);
  }
  const welcome=line===4 || line===6 ? T.MathUtils.smootherstep(still?1:t,0,.9) : 0;
  const bounce=still?0:Math.sin(pi*Math.min(1,t/.56));
  // Berte lève la main en proposant de sortir ensemble et la garde levée
  // pendant la lecture. En mouvement réduit, montrer directement la pose.
  const invite=line===3 ? T.MathUtils.smootherstep(still?1:t,0,.35) : 0;
  const cast=[shot.twins[0],shot.host,shot.twins[1]];
  for(const [i,body] of cast.entries()){
    const side=i-1, active=i===speaker;
    const hop=active?bounce*(line===4?.26:.095):0;
    // Les sœurs libèrent la place pour les deux bras de José.
    // Il recule jusqu’au plan des mains, légèrement derrière les épaules.
    const x=side*T.MathUtils.lerp(2.02-.27*close,1.92,paired);
    body.position.set(x,.026+hop,side?0:.32-.52*paired);
    body.rotation.y=-side*(.45-.23*close)+(side?0:(line===3?.29:-.23)*(1-welcome));
    body.rotation.z=(i===0 && line===2 ? .19 : 0)+side*.1*close*(1-paired);
    const {eyes,arms}=body.userData;
    eyes.scale.y=still?1:1-.92*Math.max(0,1-Math.abs((t%3.7)-.9-i*.4)/.088);
    for(const [j,arm] of arms.entries()){
      const sign=j?1:-1;
      const wave=.22+(active ? .52*bounce : 0)+(i===1 ? welcome*.68 : sign===-side ? close*.45 : 0);
      const joined=i===1 ? .93 : sign===-side ? .72 : .28;
      const pose=i===2 && j===1 ? T.MathUtils.lerp(wave,1.27,invite) : wave;
      arm.rotation.z=sign*T.MathUtils.lerp(pose,joined,paired);
    }
    shot.shadows[i].position.set(x,.021,body.position.z+.18);
    shot.shadows[i].scale.set(1.66-hop,1,1.21-hop);
  }
  shot.flies.forEach((fly,i)=>{
    const side=i%2?1:-1, rank=Math.floor(i/2);
    const phase=still?0:t*3.4+i;
    // Les mouches les plus proches du centre restent ensemble au-dessus de José.
    const x=side*(rank===0 ? .25 : rank===1 ? 1.67 : 2.17);
    fly.position.set(T.MathUtils.lerp(side*(.38+rank*.53),x,paired),
      T.MathUtils.lerp(2.6-rank*.13,2.49,paired)+welcome*.13+
      (still?0:.084*Math.sin(phase)+.29*Math.sin(pi*paired)),.08);
    fly.rotation.z=side*.18;
    for(let j=0;j<2;j++)
      fly.children[fly.children.length-2+j].rotation.y=(j?1:-1)*(still?.35:.6+.55*Math.sin(phase*6));
    fly.updateMatrixWorld();
  });
  for(const {instances,meshes} of shot.swarms){
    for(let i=0;i<meshes.length;i++)instances.setMatrixAt(i,meshes[i].matrixWorld);
    instances.instanceMatrix.needsUpdate=true;
  }
  r.render(shot.room,shot.eye);
}
function visitJose() {
  const glasses = s.gift === "lunettes";
  panel(
    "José",
    glasses
      ? "<p>Merci pour les lunettes, Berte ! Mes mouches font la queue pour les essayer.</p>"
      : "<p>Merci pour la chemise, Berte ! Mes mouches ont pris les fleurs pour un jardin.</p>",
    [
      ["Faire la paire ?",()=>joseTalk()],
      ["La carte de Tahiti", () => reviewCard(visitJose, "Retour chez José")],
      ["Les paires", playPairs],
      ["Essayage", tryOutfit],
      ["À bientôt", play],
    ],
    play,
    "talk",
  );
  $("panel").classList.add("five");
}
// Le tambour est construit à la première inspection. Les trois objets
// tournent avec lui et restent lisibles quand ils arrivent en haut.
let portholeScene, insideWasher = false;
function snowflake(parent,x,y,z,scale) {
  const star=group(parent,x,y,z);
  star.scale.setScalar(scale);
  for(let j=0;j<6;j++){
    const arm=group(star);
    arm.rotation.z=j*pi/3;
    box(arm,0x146a9b,0,.125,0,.042,.28,.032);
    for(const d of [-1,1])
      box(arm,0x146a9b,d*.043,.174,0,.035,.12,.03).rotation.z=-d*.84;
  }
}
// Les symboles suivent le tambour mais restent droits, y compris pendant la rotation.
let washScene, washPanel=false;
function washSymbol(room,i) {
  const token=group(room);
  if(i===0) {
    const bar=group(token,0,-.1,0);
    bar.rotation.z=.32;
    box(bar,0xeb5188,0,0,0,1.1,.6,.32,.15);
    box(bar,0xff92b6,0,.055,.08,1.07,.53,.23,.11);
    for(let n=0;n<5;n++){
      const a=tau*n/5;
      ball(bar,cream,.133*Math.sin(a),.05+.133*Math.cos(a),.21,.096,.1,.044);
    }
    ball(bar,gold,0,.05,.23,.079);
    for(const [x,y,r] of [[-.39,.25,.16],[-.14,.41,.11],[.15,.46,.065]]){
      ball(token,0x86ddff,x,y,0,r);
      ball(token,cream,x-r*.28,y+r*.37,r*.85,r*.3);
    }
  } else if(i===1) {
    const profile=[[0,-.56],[.22,-.5],[.37,-.32],[.409,-.1],[.34,.12],[.16,.37],[0,.65]];
    mesh(token,new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),24),0x36bbfa,0,0,0);
    ball(token,cream,-.2,.027,.32,.064,.147,.056).rotation.z=-.34;
    ball(token,0xb7faff,-.224,-.216,.31,.045);
  } else {
    const spiral=[];
    for(let n=0;n<=40;n++){
      const a=n*.29,r=.052+n*.013;
      spiral.push([r*Math.cos(a),r*Math.sin(a),0]);
    }
    cord(token,0xffc542,spiral,.073);
    ball(token,cream,...spiral[0],.095);
    ball(token,0xffc542,...spiral[40],.075);
  }
  batch(token);
  return token;
}
function drawWash(dt){
  const shot=washScene, {eye,wheel}=shot;
  const count=s.program||0;
  if(shot.width!==innerWidth || shot.height!==innerHeight){
    const rect=$("panel").getBoundingClientRect();
    const side=rect.left>innerWidth*.25;
    const w=side?rect.left:innerWidth, h=side?innerHeight:rect.top;
    const height=6.3*innerHeight/Math.max(50,Math.min(w,h));
    eye.position.set(0,0,height/(2*Math.tan(eye.fov*pi/360))+.4);
    eye.setViewOffset(innerWidth,innerHeight,(innerWidth-w)/2,(innerHeight-h)/2,innerWidth,innerHeight);
    eye.updateMatrixWorld();
    shot.width=innerWidth;
    shot.height=innerHeight;
  } else if(shot.still && shot.selected===document.activeElement)return;
  shot.selected=document.activeElement;
  const target=(count-1)*tau/3;
  const delta=target-wheel.rotation.z;
  shot.still=reducedMotion.matches||Math.abs(delta)<.001;
  wheel.rotation.z=shot.still?target:target-delta*Math.exp(-11*dt);
  shot.tokens.forEach((token,i)=>{
    const angle=i*tau/3-wheel.rotation.z;
    token.position.set(1.08*Math.sin(angle),1.08*Math.cos(angle),.24);
    token.scale.setScalar(i<count ? .72 : 1);
    shot.checks[i].position.copy(token.position);
    shot.checks[i].visible=i<count;
  });
  const selected=shot.tokens[shot.selected?.dataset.wash];
  shot.cursor.visible=!!selected;
  if(selected)shot.cursor.position.copy(selected.position);
  r.render(shot.room,eye);
}
function buildPorthole(programming=false) {
  const room = new T.Scene(), eye = new T.PerspectiveCamera(36, 1, .1, 100);
  room.background = new T.Color(0x68c9bd);
  room.add(new T.HemisphereLight(0xfffaff, 0x9079bb, 1.65));
  const key = new T.DirectionalLight(0xfff7e5, 2.15);
  key.position.set(-4,6,5);
  room.add(key);
  const rim = group(room), wheel = group(room);
  box(rim,0x68c9bd,0,0,-.74,42,18,.42);
  for (const [radius,width,color,z] of [
    [2.69,.21,cream,-.08],[2.4,.15,0x345574,.01],[2.23,.055,0xc1edff,.05],
    [2.86,.04,0xffcc74,.03],
  ]) ring(rim,color,0,0,z,radius,width);
  ball(wheel,0x202148,0,0,-.36,2.53,2.53,.35);
  for (let i=0;i<36;i++) {
    const a=i*tau/36;
    for(const radius of [1.96,2.1])
      ball(wheel,0x526792,radius*Math.sin(a),radius*Math.cos(a),-.083,.044);
  }
  for (let i=0;i<3;i++) {
    const section=group(wheel);
    section.rotation.z=-i*tau/3;
    box(section,0x58668c,0,-1.48,.02,.24,1.28,.22,.11);
    box(section,0x9baad1,-.045,-1.48,.125,.052,1.01,.03);
    ball(section,0x3d4978,0,1.08,0,.91,.8,.14);
    ring(section,0x7184aa,0,1.08,.07,.8,.038);
    if(programming)continue;
    const item=group(section,0,1.08,.21);
    if (i===0) {
      // Pince en bois et ressort.
      for (const side of [-1,1]) {
        box(item,0xffbd60,side*.145,0,0,.215,1.19,.25,.04).rotation.z=-side*.08;
        box(item,0xfa995a,side*.145,-.33,.135,.14,.26,.02);
      }
      ring(item,ink,0,.06,.15,.12,.041);
      item.rotation.z=-.56;
    } else if (i===1) {
      for (const side of [-1,0,1]) {
        const sprig=group(item,0,-.51,0);
        sprig.rotation.z=side*.38;
        box(sprig,0x5ec398,0,.45,0,.048,.94,.05);
        for (let j=0;j<4;j++) for(const d of [-1,1])
          ball(sprig,j%2?0xcf97ff:0x9768f3,d*(.07-.013*j),.61+.125*j,.03,.072,.108,.077).rotation.z=-d*.38;
      }
      box(item,0xf35587,0,-.29,.1,.37,.115,.09);
    } else {
      box(item,0xe45366,0,0,0,1.24,1.03,.18,.12);
      box(item,cream,0,0,.12,1, .85,.095,.045);
      for(let j=-3;j<=3;j++)
        box(item,0xc9656a,j*.12,.33,.18,.066,.028,.02);
      snowflake(item,0,-.045,.19,1);
    }
  }
  ball(wheel,0x7ea2c3,0,0,.1,.22,.22,.17);
  if(!programming){
    ring(rim,gold,0,1.08,.45,.87,.067);
    for (const d of [-1,1])
      box(rim,gold,d*.12,2.13,.4,.13,.4,.16,.05).rotation.z=-d*.8;
  }
  for(const d of [-1,1]) for(let j=0;j<4;j++){
    const x=d*(3.15+j*.45),y=1.36-.4*j;
    ring(rim,0xaeefe5,x,y,0,.14+.058*j,.028);
    ball(rim,cream,x-.08,y+.1,0,.05);
  }
  batch(rim);
  batch(wheel);
  if(programming){
    const tokens=[0,1,2].map(i=>washSymbol(room,i));
    const checks=tokens.map(()=>{
      const badge=group(room);
      ball(badge,0x14875c,.41,-.37,.32,.26,.26,.12);
      box(badge,cream,.335,-.4,.44,.075,.17,.05).rotation.z=.8;
      box(badge,cream,.45,-.37,.44,.078,.3,.05).rotation.z=-.65;
      batch(badge);
      return badge;
    });
    const cursor=ring(room,gold,0,0,0,.89,.056);
    return {room,eye,wheel,tokens,checks,cursor};
  }
  return {room,eye,wheel};
}
function drawPorthole(dt) {
  const shot=portholeScene;
  // Une fois le tambour à l’arrêt, conserver la dernière image jusqu’au
  // prochain choix, changement de taille ou réveil de la WebView.
  if (shot.still && shot.width === innerWidth && shot.height === innerHeight) return;
  frameSet(shot,5.86,6,0);
  if (studioPress?.moving && !studioPress.cancelled) {
    r.render(shot.room,shot.eye);
    return;
  }
  const delta=s.pocket*tau/3-shot.wheel.rotation.z;
  const arc=Math.atan2(Math.sin(delta),Math.cos(delta));
  shot.still = reducedMotion.matches || Math.abs(arc)<.001;
  shot.wheel.rotation.z=shot.still ? s.pocket*tau/3 :
    shot.wheel.rotation.z+arc*(1-Math.exp(-12*dt));
  r.render(shot.room,shot.eye);
}
function inspectPorthole(index=0, turning=false, examined=false) {
  const clues=[
    ["Pince à linge","Micheline · « Une pince ! Elle a tenu bon. Mes nerfs, un peu moins. »"],
    ["Lavande","Bernadette · « Mon parfum ! Tu vois bien que je ne cache rien. Enfin… sauf les peluches. »"],
    ["Étiquette de Timi","Micheline · « Un flocon ! Lavage à froid. Qui a choisi le programme soupe ? »"],
  ];
  if (s.pocket !== index || examined !== !!s.examinedPocket) {
    if (examined) s.examinedPocket=true;
    else delete s.examinedPocket;
    s.pocket=index;
    if (examined && index===2) s.coldWash=true;
    saveCheckpoint();
  }
  const turn = delta => {
    sound("swish",delta*.43,.42);
    inspectPorthole((index+delta+3)%3,true);
  };
  const back = () => {
    delete s.pocket;
    delete s.examinedPocket;
    enquiry("washer");
  };
  const guide = () => {
    delete s.pocket;
    delete s.examinedPocket;
    s.followTimi=true;
    chooseRoute(null);
  };
  const [name,reply]=clues[index];
  panel(examined ? name : "Le hublot · " + (index+1) + "/3",
    "<p>"+(examined ? reply : "Tourne le tambour au doigt ou avec L1/R1. Trouve l’étiquette de Timi.")+"</p>"+
      pendingNotice("Inspection non enregistrée"),
    [["Tourner",()=>turn(1),false],
     examined && index===2 && !s.teddy ? ["Vers Timi",guide] : [examined ? "Revoir" : "Examiner",()=>{
       if (!examined && index===2) sound("ring",0,.55);
       inspectPorthole(index,false,!examined);
     }],
     ["Retour",back]],back,"talk");
  $("panel").className="studio broadcast";
  insideWasher=true;
  flipNote=turn;
  const shot=portholeScene ??= buildPorthole();
  shot.width=0;
  if (!turning) shot.wheel.rotation.z=index*tau/3;
  if (lastPad && turning) $("panel").querySelectorAll("button")[1].focus();
}
// Souvenir d’Albert. Le point d’attache de sa ceinture reste dans
// la main de Berte pendant tout le balancement, même à faible fréquence.
let cartScene, cartPart = null;
function makeCartScene() {
  const room = new T.Scene(), eye = new T.PerspectiveCamera(38,1,.08,80);
  room.background = new T.Color(0xffdea2);
  room.add(new T.HemisphereLight(0xfff0cf,0xb093ba,1.72));
  for (const [x,z,tint] of [[-4,5,0xffe7ca],[4,-4,0xffb867]]) {
    const sun = new T.DirectionalLight(tint,2.08);
    sun.position.set(x,4,z);
    room.add(sun);
  }
  const set = group(room);
  // Une caisse unitaire suffit aux dalles, rayons et étiquettes.
  // Les piles de linge gardent leurs bords arrondis.
  const cube=new T.BoxGeometry();
  function board(color,x,y,z,w,h,d){
    mesh(set,cube,color,x,y,z).scale.set(w,h,d);
  }
  board(0x395875,0,2,-4.4,36,18,.25);
  board(0xa66853,0,-.25,0,36,.5,16);
  for(let i=-9;i<=9;i++) {
    for(let j=-2;j<=3;j++)
      board((i+j)%2 ? 0xffc992 : 0xf2b37c,i*1.7,-.02,j*1.7,1.69,.08,1.69);
    for(let level=0;level<3;level++){
      const y=.12+level*1.52;
      board(0x805752,i*1.75,y,-3.52,1.75,.16,1.35);
      for(let n=0;n<3;n++){
        const tint=[0x986582,0x417987,0x517399,0xd78367,0xc69961][(i+10+level*2+n)%5];
        box(set,tint,i*1.75,y+.3+n*.39,-3.54,1.57,.39,1.09,.15);
      }
      board(cream,i*1.75-.33,y+.67,-2.98,.19,1.14,.05);
      board(0xb24d57,i*1.75,y+.66,-2.93,.58,.12,.06);
    }
  }
  for(let j=-2;j<=2;j++) board(0x643f4a,j*3.5+.875,2.29,-3.48,.13,4.64,1.47);
  board(0xffbf5d,0,4.67,-3.3,35,.26,1.72);
  batch(set);
  const cart=group(room), steel=0x9fbac7, red=0xdf3648;
  for(const z of [-.59,.59]){
    for(const x of [-1.45,1.37]){
      ring(cart,ink,x,.25,z,.17,.061);
      ball(cart,steel,x,.25,z,.129,.129,.071);
      box(cart,steel,x,.45,z,.091,.36,.084,.03);
    }
    box(cart,steel,-.05,.58,z,3.34,.1,.1,.04);
    box(cart,steel,-1.52,1.4,z,.11,1.8,.1,.04).rotation.z=.32;
    for(const y of [.85,1.18,1.53])
      box(cart,y>1.5 ? teal : steel,0,y,z,3.53,y>1.5?.119:.042,.09,.019);
    for(let i=-7;i<=7;i++) box(cart,steel,i*.24,1.19,z,.035,.68,.043);
    box(cart,teal,0,.85,z,3.6,.17,.13,.045);
    box(cart,red,-1.91,2.25,z,.49,.145,.17,.061);
    for(const x of [-1.7,1.7]) ball(cart,gold,x,1.54,z,.09);
  }
  for(const x of [-1.7,1.7])box(cart,teal,x,1.53,0,.1,.125,1.22,.032);
  box(cart,red,-2.11,2.25,0,.16,.16,1.36,.069);
  box(cart,steel,0,.87,0,3.39,.1,1.15);
  box(cart,"#6c87a5",-.88,1.1,0,1.42,.33,1.05,.13);
  box(cart,"#ffb852",-.84,1.41,0,1.39,.32,1.03,.13);
  batch(cart);
  const shade=shadow.clone();
  shade.visible=true;
  shade.scale.set(4.9,1,2.42);
  shade.position.set(0,.03,.16);
  room.add(shade);
  const berte=sock(room,"#ff88bb",true);
  berte.position.set(-.84,1.57,.17);
  const grip=group(room);
  const albert=actors[0].clone();
  albert.visible=true;
  albert.rotation.set(0,0,0);
  albert.scale.setScalar(.76);
  albert.position.set(.54*.76,-2.14*.76,-.45*.76);
  grip.add(albert);
  return {room,eye,berte,grip,albert,t:0};
}
function cartMemory(part, back = null, restored = false) {
  const rescue=part==="belt";
  const lifting=rescue && cartPart==="cart" && !restored;
  const forward=()=>back ? cartMemory("belt",back) : enquiry("belt");
  const finish=back || (()=>enquiry("witness"));
  const again=()=>back ? cartMemory("cart",back) : enquiry("cart");
  panel("Albert", "<p>"+(rescue
    ? "Ta sœur ! Haute comme une poche, elle a repêché un pantalon entier !"
    : "Chez Zeeman, je basculais du caddie. Qui m’a retenu par la ceinture ?")+
    "</p>"+(back ? "" : pendingNotice("Dialogue non enregistré")),
    rescue ? [[back ? "Retour aux indices" : "Qui peut nous aider ?",finish],["Revoir",again]]
           : [["Berte ?",forward]],back || (rescue ? finish : forward),"talk");
  $("panel").className="studio interview cart";
  cartPart=part;
  const shot=cartScene??=makeCartScene();
  shot.width=0;
  shot.angle=lifting && shot.t>0 ? shot.grip.rotation.z : 1.14;
  shot.t=restored ? 1.5 : 0;
  shot.foley=lifting && !reducedMotion.matches;
  flipNote=dir=>{
    if(!rescue && dir>0) forward();
    else if(rescue && dir<0) again();
  };
}
function drawCart(dt) {
  const shot=cartScene;
  const rescue=cartPart==="belt";
  // Le dernier plan ne bouge plus. Un changement de taille ou un réveil
  // invalide le cadre et déclenche un nouveau rendu.
  if(rescue && shot.t>=1.14 && shot.width===innerWidth && shot.height===innerHeight)return;
  if(holdStudioPose(shot))return;
  const {berte,grip,room,eye}=shot;
  frameSet(shot,3.85,5.86,1.76);
  const before=shot.t;
  const t=shot.still ? 1.5 : (shot.t+=dt);
  if(shot.foley && !shot.still){
    const cue=cartCue(before,t);
    if(cue)sound(...cue);
  }
  const lift=rescue ? T.MathUtils.smootherstep(t,0,1.14) : 0;
  const swing=shot.still || rescue ? 0 : Math.sin(t*5)*.055;
  const strain=Math.sin(pi*lift);
  berte.rotation.z=-.16+.18*lift+.24*strain;
  berte.rotation.y=.14;
  berte.userData.eyes.scale.y=1-.88*strain**8;
  berte.userData.arms[0].rotation.z=-.45-.71*strain;
  const hand=berte.userData.arms[1];
  hand.rotation.z=1.13+.27*lift+.38*strain;
  hand.localToWorld(grip.position.set(.246,-.525,.01));
  grip.rotation.z=(rescue ? shot.angle : 1.14)*(1-lift)+swing;
  r.render(room,eye);
}

// Un seul point de reprise par réplique, y compris pour la promesse à Timi.
// Relire après fermeture ne réécrit pas la copie de secours.
function enquiry(part, restoring = false) {
  if (!restoring) {
    s.enquiry = part;
    saveCheckpoint();
  }
  function leave() {
    delete s.enquiry;
    save();
    play();
  }
  const go = id => () => enquiry(id);
  const [, , , who, line] = missions[s.step];
  function show(text,buttons,back = leave,title = who) {
    panel(title,"<p>"+text+"</p>"+pendingNotice("Dialogue non enregistré"),buttons,back,"talk");
    if (s.step !== 2) {
      $("panel").className = "enquiry";
      $("panel").style.setProperty("--actions",buttons.length);
    }
  }
  const single = (text,cb,label = "Suite  ›") => show(text,[[label,cb]],cb);
  switch (part) {
    case "albert":
      return show("Micheline ! Tu trembles comme une chaussette à l’essorage…",[
        ["Tu as vu Berte ?",go("witness")],["Je soupçonne Bernadette",go("suspicion")],
      ],leave,"Albert le pantalon");
    case "suspicion":
      return show("Une machine qui blanchit les preuves ? C’est plausible… Mais Berte, je la connais depuis le caddie.",[
        ["Tu as vu quelque chose ?",go("witness")],["Le caddie ?",go("cart")],
      ],go("albert"));
    case "cart":
    case "belt":
      return cartMemory(part,null,restoring);
    case "thread":
      return show(line,[["Voir Bernadette",next],["Comparer le fil",go("stitches")]]);
    case "stitches":
      return single("Deux mailles roses, une blanche… Maman nous a recousues ensemble.",go("deduction"),"Et mon élastique ?");
    case "deduction":
      return single("J’ai toutes mes mailles. Ce fil est à toi, Berte, tu es passée par ici !",next,"Voir Bernadette");
    case "washer":
      return show("Je suis présumée innocente jusqu’à preuve du linge contraire !",[
        ["Montrer le fil rose",go("kraken")],
        ["Et Timi le tee-shirt ?",go("timi")],
        ["Inspecter le hublot",()=>{delete s.enquiry;inspectPorthole();}],
      ]);
    case "timi":
      return show("Il a rétréci il y a trois ans et on en parle encore ! Personne ne m’a demandé ce que j’ai vu, moi.",[
        ["Montrer le fil rose",go("kraken")],
        [s.timi ? "Il habille Nounours…" : "Qu’as-tu vu ?",go("explanation")],
      ],go("washer"));
    case "explanation":
      return single(s.apology === "delivered"
        ? "On a fait la paix. Timi m’a même confié le bonnet de Nounours. Lavage à froid !"
        : s.timi ? "Alors il a trouvé quelqu’un à sa taille… J’avais peur qu’on le jette. Tu lui diras que je suis désolée ?"
          : "Timi, tout petit, qui frappait à mon hublot. Depuis, je vérifie chaque étiquette. Même celles qui grattent !",
        () => {
          if (s.timi && !s.apology) s.apology = "message";
          enquiry("kraken");
        },s.timi && !s.apology ? "Je lui dirai." : "Et ma sœur ?");
    case "witness":
      return single(line,next);
    case "kraken":
      return show(line,[
        ["Affronter le Kraken",next],
        ["Pourquoi la mer à boire ?",go("defence")],
      ],next);
    case "defence":
      return show("La maman de Timéo n’était pas bien réveillée… J’ai fait mon travail et maintenant, tout le placard a peur de moi !",[
        ["Tendre le micro",go("signoff")],
        ["Revoir le fil",go("kraken")],
      ],go("kraken"));
    case "signoff":
      show("Merci, Bernadette. C’était Téléplacard, en direct de la buanderie. Bonne journée à vous !",[
        ["Bonne journée ?!",go("retort")],
      ],go("defence"),"Monsieur le Bac à linge");
      return frameInterview(false);
    case "retort":
      show("Il est gonflé ! Comment passer une bonne journée sans savoir si ma sœur va bien ?",[
        ["Affronter le Kraken",next],
        ["Réécouter le flash",go("signoff")],
      ],go("signoff"),"Micheline");
      return frameInterview(true);
  }
}
function interact() {
  if (s.beachTrip) return focus?.shell != null ? collectShell() : undefined;
  if (stageBoss) return act("hit");
  if (focus?.lines) return interview(focus.lines(), 0, focus);
  if (focus === "main") {
    if (s.step === 0) return enquiry("albert");
    if (s.step === 2) return enquiry("thread");
    if (s.step === 3) return enquiry("washer");
  }
  // En dialogue, la boucle ne déclenche plus les sauvegardes périodiques.
  if (mode === "play" && focus && focus !== "rail" && !(focus === "main" && [1, 6, 7, 10].includes(s.step))) saveCheckpoint();
  if (focus === timi) return askTimi();
  if (focus === "rail") {
    return boardRail(rails.find((a) => dist(a.x, a.z) < 1.9));
  }
  if (focus === "jose" && s.step === 12 && s.side) return visitJose();
  if (focus === "jose")
    return say(
      "José",
      s.coins.length < 6
        ? "Trouve six boutons dorés sur les serviettes. Je te tricoterai une tenue. Sans motif mouche, promis !"
        : "Comme promis ! J’ai glissé les nouvelles couleurs dans ton carnet.",
      () => {
        if (s.coins.length >= 6) s.side = true;
        saveCheckpoint();
        play();
      },
    );
  if (!focus) return;
  let [x, z, title, who, line] = missions[s.step];
  let done = s.step === 12 ? play : next,
    reply = () => say(who, line, done);
  if (s.step === 1) return witness();
  if (s.step === 5) {
    if(s.pausedSpin){
      s.spin=s.pausedSpin;
      delete s.pausedSpin;
      saveCheckpoint();
      return resumeSpin();
    }
    if(s.program)delete s.washMode;
    else s.washMode="start";
    saveCheckpoint();
    return puzzle();
  }
  if (s.step === 6) return broadcast();
  if (s.step === 7) return inspectTag("code");
  if (s.step === 9) return postcard();
  if (s.step === 8) return callGerard();
  if (s.step === 10) return returnFlight();
  if (s.step === 11) return reunite("micheline");
  reply();
}
const boardingSound = { x: boardingSpot[0], z: boardingSpot[1] };
let flightView = 0, flightOrbit = 0;
function returnFlight(reviewDone = null) {
  if (!reviewDone && !s.boarding) {
    s.boarding = true;
    saveCheckpoint();
  }
  departureTime = time;
  say(missions[10][3], missions[10][4], reviewDone || next,
    reviewDone ? "Retour aux indices" : "Retour à la maison");
  watchingFlight = true;
  $("panel").className = "clue boarding";
  if (!reviewDone) dialogueNotice(true);
  flightView = flightOrbit = 0;
  flipNote = delta => {
    flightView = clamp(flightView + Math.sign(delta), -1, 1);
  };
  $("panel").querySelector("p").setAttribute("aria-description",
    "Balayer la scène ou utiliser L1 et R1 pour changer la vue de l’hydravion.");
}
function inspectTag(face, turning = false, reviewDone = null) {
  const back = face === "drawing";
  const keepFlip = turning && lastPad &&
    document.activeElement === $("panel").querySelectorAll("button")[1];
  if (!reviewDone && s.tag !== face) {
    s.tag = face;
    saveCheckpoint();
  }
  const flip = () => {
    sound("turnTag", back ? -0.32 : 0.32, 0.36);
    inspectTag(back ? "code" : "drawing", true, reviewDone);
  };
  const leave = () => {
    delete s.tag;
    saveCheckpoint();
    play();
  };
  panel(
    missions[7][3],
    reviewDone && !back
      ? "<p>PPT, c’est Papeete ! Et moi qui croyais que ça voulait dire « Petite Paire de Timéo »…</p>"
      : back
      ? "<p>Deux chatons et des fleurs ! Timéo nous a dessinées sur la valise de son papa.</p>"
      : "<p>" + missions[7][4] + "</p>",
    [
      reviewDone ? ["Retour aux indices", reviewDone] : ["Au téléphone !", next],
      [back ? "Relire le code" : "Retourner l’étiquette", flip],
    ],
    back ? () => {
      // Retour quitte l’examen du verso, contrairement à A ou aux gâchettes.
      flip();
      if (lastPad) $("panel").querySelector("button").focus();
    } : (reviewDone || leave),
    "talk",
  );
  if (reviewDone) {
    reviewingTag = true;
    $("panel").className = "clue";
    if (!tagStudio) {
      const {room, eye} = morningRoom();
      const tag = actors[7].clone();
      tag.visible = true;
      tag.position.set(0, 0.025, 0);
      room.add(tag);
      const luggage = travelCase(room);
      luggage.position.set(-1.85, 0.02, -0.55);
      luggage.rotation.y = 0.42;
      batch(luggage);
      tagStudio = {room, eye, tag};
    }
    tagStudio.width = 0;
  }
  $("panel").classList.add("tagCard");
  if (!reviewDone) dialogueNotice(true);
  if (keepFlip) $("panel").querySelectorAll("button")[1].focus();
  tagBack = back;
  // Au rechargement, montrer la face sauvegardée dès la première image.
  if (!turning) tagTurn = Number(back);
  flipNote = flip;
}
function reunite(part, reviewDone = null) {
  if (!reviewDone && s.reunion !== part) {
    s.reunion = part;
    saveCheckpoint();
  }
  const continued = reunionPart === "micheline" || reunionPart === "berte";
  if (part === "micheline")
    say("Micheline", missions[11][4], () => reunite("berte", reviewDone));
  else say(
    "Berte",
    s.gift === "lunettes"
      ? "J’ai rapporté des lunettes à José ! Même ses mouches pourront bronzer."
      : "J’ai rapporté un souvenir à José… une chemise à fleurs !",
    reviewDone || (() => {
      delete s.reunion;
      next();
      ending();
    }),
    reviewDone ? "Retour aux indices" : "Affaire classée !",
  );
  $("panel").className = "studio interview";
  reunionPart = part;
  if (!reviewDone) dialogueNotice(true);
  // Le geste ne valide jamais la fin et ne rejoue pas le saut des jumelles.
  flipNote = delta => {
    if (delta < 0 && part === "berte") reunite("micheline",reviewDone);
    if (delta > 0 && part === "micheline") reunite("berte",reviewDone);
  };
  reunionScene ??= makeReunion();
  const shot = reunionScene;
  shot.width = 0;
  if (!continued) shot.t = part === "berte" ? 1.3 : 0;
  if (shot.shells) for (const model of shot.shells) model.visible = false;
  prepareTwins(shot);
}
function prepareTwins(shot) {
  if (shot.color !== hero.userData.color) {
    if (shot.twins[0]) {
      shot.room.remove(shot.twins[0]);
      shot.twins[0].traverse(o => { if (o.isMesh) o.geometry.dispose(); });
    }
    shot.color = hero.userData.color;
    shot.twins[0] = sock(shot.room, shot.color, true);
  }
  dressSatchel(shot.twins[0]);
  dressBerte(shot.twins[1]);
  for (const [name, gift] of Object.entries(shot.gifts))
    gift.visible = name === (s.gift || "chemise");
}
let reunionScene, reunionPart = null;
function makeReunion() {
  const {room, eye} = morningRoom();
  const suitcase = travelCase(room);
  suitcase.position.set(2.64, 0.01, -0.34);
  suitcase.rotation.y = -0.32;
  batch(suitcase);
  const gifts = souvenirModels(room);
  for (const [name, model] of Object.entries(gifts)) {
    model.position.set(2.64, name === "lunettes" ? 0.82 : 1.08, -0.22);
    model.rotation.y = -0.28;
    model.scale.setScalar(name === "lunettes" ? 1.45 : 1.1);
  }
  const twins = [null, sock(room, "#ff88bb", true)];
  const shades = twins.map(() => {
    const shade = shadow.clone();
    shade.visible = true;
    room.add(shade);
    return shade;
  });
  return {room, eye, twins, shades, gifts};
}
function listenToShell(index = 0, reviewDone = null, id = s.shellGift ?? 0) {
  const offer = [
    "Corail ! Approche ton oreille. J’ai fait entrer Tahiti dans ma valise !",
    "Lavande ! Approche ton oreille. Promis, je l’ai bien rincé.",
    "Soleil ! Approche ton oreille. J’ai gardé le sable chaud pour toi.",
  ];
  const lines = [
    ["Berte", offer[id]],
    ["Micheline", "J’entends la mer… Attends. Elle tourne à combien de tours par minute ?"],
    ["Berte", [
      "Bernadette ! Tu peux couper l’essorage deux secondes ?",
      "Bernadette ! Même à Tahiti, je reconnaîtrais ton parfum !",
      "Zéro. C’est le maillot de Gérard qui fait des bulles !",
    ][id]],
    ["Micheline", "Ah, là oui. Dis, on reste encore un peu toutes les deux ?"],
  ];
  const [speaker, line] = lines[index];
  // Seule la première écoute fait avancer le point de reprise.
  const next = (photo = false) => {
    if (index + 1 < lines.length) {
      if (!reviewDone) {
        s.shellLine = index + 1;
        save();
      }
      return listenToShell(index + 1, reviewDone, id);
    }
    if (!reviewDone) {
      delete s.shellLine;
      s.shellHeard = true;
      save();
    }
    if (photo === true && s.peg) return twinsPhoto(() => readNotes(11), 3);
    (reviewDone || play)();
  };
  const last = index === lines.length - 1;
  const actions = [[last ? "Retour" : "Suite  ›", () => next()]];
  function change(delta) {
    const choice = (id + delta + shellSpots.length) % shellSpots.length;
    if (!reviewDone) {
      s.shellGift = choice;
      save();
    }
    sound("turnTag",delta*.26,.32);
    listenToShell(0,reviewDone,choice);
  }
  if (!index) actions.push(["Autre coquillage", () => change(1), false]);
  if (last && s.peg) actions.push(["Photo à Tahiti", () => next(true)]);
  const continued = reunionPart === "shell";
  const wasChoosing = continued && reunionScene.line === 0;
  panel(speaker, "<p>" + line + "</p>" +
    (reviewDone ? "" : pendingNotice("Écoute non enregistrée")),
    actions, () => next(), "talk");
  $("panel").className = "studio interview";
  if (!index) flipNote = change;
  reunionPart = "shell";
  const shot = reunionScene ??= makeReunion();
  prepareTwins(shot);
  shot.width = 0;
  shot.line = index;
  // Berte garde le coquillage tant que le joueur peut le changer.
  // Après rechargement, Micheline tient déjà le modèle choisi.
  if (!index || wasChoosing) shot.t = 0;
  else if (!continued) shot.t = 1.6;
  shot.shells ??= shellSpots.map(([,,,color]) => {
    const model = makeShell(color);
    shot.room.add(model);
    model.scale.setScalar(.72);
    return model;
  });
  shot.inHand = shot.shells[id];
  shot.shells.forEach((model,slot) => {
    const i = (slot - id + shot.shells.length) % shot.shells.length;
    model.visible = true;
    if (i) {
      model.position.set(i === 1 ? -.3 : .39, .07, .62);
      model.rotation.set(-.31, i === 1 ? .3 : -.3, i === 1 ? .23 : -.23);
    }
  });
}
// Chaque réplique invalide le cadrage. En mode réduit, montrer directement
// la pose correspondante sans rejouer le trajet du coquillage au réveil.
function holdStudioPose(shot) {
  const still = reducedMotion.matches;
  const cached = still && shot.still && shot.width === innerWidth && shot.height === innerHeight;
  shot.still = still;
  return cached;
}
function drawShellScene(dt) {
  const shot = reunionScene;
  if (holdStudioPose(shot)) return;
  const t = shot.t = shot.still ? (shot.line ? 1.8 : 0) : shot.t + dt;
  frameSet(shot, 2.8, 6.5, 1.14);
  const pass = shot.line ? T.MathUtils.smootherstep(t, .12, 1.12) : 0;
  const arch = Math.sin(pi * pass);
  const shell = shot.inHand;
  shell.position.set(.63 - 1.27 * pass, 1.02 + .28 * pass + .31 * arch, .51);
  shell.rotation.set(-.12, -.34 + .68 * pass, .34 - .76 * pass);
  shot.twins.forEach((body,i) => {
    const side = i ? 1 : -1;
    const {eyes,arms} = body.userData;
    const speaking = i !== shot.line % 2;
    body.position.set(side * 1.36, .025, 0);
    body.rotation.set(0, -side * .41, side * (.025 + (i ? 0 : .096 * pass)));
    eyes.scale.y = !i && shot.line === 1 ? .07 :
      1 - .94 * Math.max(0, 1 - Math.abs((t+i)%3.1 - .86)/.09);
    arms[1-i].rotation.z = -side * (.47 + (i ? 1-pass : pass) * 1.08 + .72 * arch);
    arms[i].rotation.z = side * (.18 + (speaking ? .24*(1+Math.cos(6*t)) : 0));
    shot.shades[i].position.set(body.position.x,.018,.22);
  });
  r.render(shot.room, shot.eye);
}
function drawReunion(dt) {
  if (reunionPart === "shell") return drawShellScene(dt);
  const shot = reunionScene;
  if (holdStudioPose(shot)) return;
  const t = shot.t = shot.still ? 1.8 : shot.t + dt;
  frameSet(shot, 2.78, 7.9, 1.12);
  const meet = T.MathUtils.smootherstep(t, 0.05, 1.15);
  const settle = T.MathUtils.smoothstep(t, 1.15, 1.62);
  const speaker = reunionPart === "berte" ? 1 : 0;
  shot.twins.forEach((body, i) => {
    const side = i ? 1 : -1;
    const phase = clamp((t - 0.07 * i) / 1.06, 0, 1) * 2;
    const arc = phase - Math.floor(phase);
    const lift = 1.34 * arc * (1 - arc);
    const lean = meet * (0.1 - 0.065 * settle);
    const {eyes, arms} = body.userData;
    body.position.set(side * (1.87 - 1.16 * meet + 0.08 * settle), 0.02 + lift, 0);
    body.rotation.set(0, -side * (0.92 - 0.57 * meet), side * lean);
    eyes.scale.y = 1 - 0.95 * Math.max(0, 1 - Math.abs((t + 0.13 * i) % 3.5 - 1.18) / 0.12);
    arms[1-i].rotation.z = -side * (0.88 - 0.44 * meet);
    arms[i].rotation.z = side * (0.18 + lift + (i === speaker ? 0.25 * (1 + Math.sin(t * 6)) : 0));
    const shade = shot.shades[i];
    shade.position.set(body.position.x, 0.018, 0.23);
    shade.scale.set(1.76 - lift, 1, 1.52 - lift);
  });
  r.render(shot.room, shot.eye);
}
// Le plateau n'est construit qu'après les retrouvailles, à la première émission.
let studio = null,
  onAir = false;
function buildStudio() {
  const room = new T.Scene(),
    eye = new T.PerspectiveCamera(38, 1, 0.1, 80);
  room.background = new T.Color(0x281745);
  room.add(new T.HemisphereLight(0xfff6ff, 0xb788ba, 1.6));
  for (const [x, z, color] of [
    [-4, 5, 0xffdfad],
    [3, -3, 0x87efff],
  ]) {
    const lamp = new T.DirectionalLight(color, 2.15);
    lamp.position.set(x, 4, z);
    room.add(lamp);
  }
  const set = group(room);
  for (let i = -16; i <= 16; i++) {
    const x = i * 0.58;
    box(set, i % 2 ? 0x533780 : 0x69479a, x, 1, -2.75, 0.8, 10, 0.84, 0.36);
    ball(set, gold, x, 3.44 - 0.86 * Math.cos(0.65 * x), -2.17, 0.09);
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const x = side * (4.15 + i * 0.48);
      box(set, i % 2 ? 0xb7275d : 0xeb4772, x, 1, -1.85, 0.69, 10, 0.82, 0.33);
      box(set, gold, x, 0.67, -1.85, 0.73, 0.24, 0.88, 0.11);
    }
    for (const [x, y] of [
      [3, 2.46],
      [3.53, 1.93],
      [2.36, 3.06],
    ]) {
      for (let k = 0; k < 3; k++)
        box(set, 0xffc662, x * side, y, -2, 0.063, 0.44, 0.1, 0.03).rotation.z =
          (k * pi) / 3;
    }
  }
  box(set, 0x1f7c93, 0, -0.15, 0, 17, 0.3, 7, 0.14);
  box(set, 0x347486, 0, 0.14, 0, 6.25, 0.32, 2.32, 0.15);
  box(set, gold, 0, 0.24, 0, 6.29, 0.08, 2.36, 0.04);
  box(set, 0x17576c, 0, 0.34, 0, 6.34, 0.14, 2.42, 0.06);
  for (let i = -9; i <= 9; i++) ball(set, cream, i * 0.31, 0.11, 1.16, 0.041);
  batch(set);
  const reporter = actors[6].clone();
  reporter.visible = true;
  reporter.scale.setScalar(0.84);
  reporter.position.set(0, 0.41, -0.16);
  reporter.rotation.set(0, 0, 0);
  room.add(reporter);
  const twins = [sock(room, "#ff5287", true), sock(room, "#ff88bb", true)];
  twins.forEach((a, i) => {
    a.position.set(i ? 2.19 : -2.19, 0.41, 0.04);
    a.rotation.y = i ? -0.42 : 0.42;
  });
  for (const actor of [reporter, ...twins]) {
    const shade = shadow.clone();
    shade.visible = true;
    shade.position.set(actor.position.x, 0.415, 0.2);
    shade.scale.set(actor === reporter ? 2.4 : 1.65, 1, 1.55);
    room.add(shade);
  }
  // Une seule rampe mobile souligne la personne au micro sans éclairer
  // le reste du plateau ni ajouter de lumière dynamique.
  const rim = ring(room,new T.MeshBasicMaterial({color:0xffdf87}),0,.438,.16,.85,.031);
  rim.rotation.x = -pi/2;
  rim.scale.y = .84;
  return { room, eye, twins, reporter, rim, curtains: set, t: 0 };
}
function frameSet(set, minHeight, minWidth, center) {
  const { eye } = set;
  if (set.width !== innerWidth || set.height !== innerHeight) {
    set.width = innerWidth;
    set.height = innerHeight;
    // Centrer le plateau dans la zone qui reste au-dessus du dialogue.
    const space = Math.max(60, $("panel").getBoundingClientRect().top);
    const height = Math.max(
      (minHeight * innerHeight) / space,
      (minWidth * innerHeight) / innerWidth,
    );
    const distance = height / (2 * Math.tan((eye.fov * pi) / 360));
    eye.position.set(0, center + 0.55, distance + 0.72);
    eye.lookAt(0, center, 0);
    eye.setViewOffset(
      innerWidth,
      innerHeight,
      0,
      (innerHeight - space) / 2,
      innerWidth,
      innerHeight,
    );
  }
}
function drawStudio(dt) {
  const { room, eye, twins, reporter, speaker } = studio;
  // Le rythme suit le temps de jeu. Ni minuterie persistante, ni pas
  // supplémentaires après un changement de réplique ou un rechargement.
  const hops = studio.guest === studio.phone && studio.hops;
  let pulse = false;
  if (hops) {
    hops.elapsed += dt;
    const beat = hops.elapsed - .18 - .46 * hops.count;
    if (beat >= 0 && hops.count < 3) {
      sound(...hopCue(hops.count, narrator.speaking));
      hops.count++;
    }
    pulse = hops.count > 0 && hops.elapsed - (.18 + .46 * (hops.count - 1)) < .16;
  }
  if (holdStudioPose(studio)) return;
  const t = studio.still ? 0 : (studio.t += dt);
  studio.rim.position.x = speaker ? twins[speaker-1].position.x : 0;
  studio.rim.scale.x = speaker ? .94 : 1.18;
  if (studio.award) frameSet(studio, 3.68, 7.3, 1.73);
  else frameSet(studio, 2.98, 7.3, 1.43);
  const host = studio.guest || reporter;
  if (host === studio.phone)
    studio.waves.forEach((wave, i) => {
      wave.visible = speaker === 0 && (i % 2 === 0 ||
        (hops ? pulse : Math.sin(t * 10) > 0));
    });
  if (host === studio.jose) {
    host.userData.arms[1].rotation.z = speaker === 0 ? 1.16 + 0.25 * Math.sin(t * 6) : 0.18;
    host.userData.eyes.scale.y = 1 - 0.94 * Math.max(0, 1 - Math.abs((t % 3.1) - 1.4) / 0.1);
  }
  host.rotation.y = 0.12 * Math.sin(t * 1.7);
  host.rotation.z = speaker === 0 ? 0.028 * Math.sin(t * 6) : 0;
  twins.forEach((a, i) => {
    const live = speaker === i + 1;
    a.userData.eyes.scale.y =
      1 - 0.95 * Math.max(0, 1 - Math.abs(((t + i * 1.3) % 3.3) - 0.7) / 0.095);
    a.rotation.z = (i ? 1 : -1) * (0.052 + 0.028 * Math.cos(t * 3 + i));
    a.position.y = 0.41 + (live ? 0.09 : 0.018) * (1 + Math.sin(t * 5 + i));
    a.userData.arms[i].rotation.z =
      (i ? 1 : -1) * (live ? 1.5 + 0.34 * Math.sin(7 * t) : 0.22);
  });
  if (studio.award) drawAward(dt);
  r.render(room, eye);
}
// Le plateau conserve son propre exemplaire de la couronne, pour laisser
// celle de Berte intacte dans la maison et dans le tambour.
function drawAward(dt) {
  const shot=studio.award;
  const [micheline,berte]=studio.twins;
  const crown=berte.userData.tiare;
  const t=studio.still ? 2 : (shot.age+=dt);
  const u=shot.line===0 ? 0 : shot.line===1 ? clamp(t/1.24,0,1) : 1;
  const arc=4*u*(1-u);
  const pass=studio.flyingCrown;
  crown.visible=u===1;
  pass.visible=!crown.visible;
  micheline.userData.arms[1].rotation.z=.18+(.7+1.12*arc)*(1-u);
  berte.userData.arms[0].rotation.z=-.16-.88*arc;
  if(pass.visible){
    // Le lancer suit une parabole et rejoint la tête même en plein rebond.
    studio.landing.copy(crown.position);
    berte.updateMatrix();
    studio.landing.applyMatrix4(berte.matrix);
    pass.position.set(-1.34,1.25,.58).lerp(studio.landing,u);
    pass.position.y+=1.29*arc;
    pass.quaternion.copy(berte.quaternion).multiply(crown.quaternion);
    pass.rotateX(.33*(1-u));
    pass.rotateZ(.34*arc);
  }
  if(u===1 && shot.landingCue){
    shot.landingCue=false;
    if(!studio.still)sound("magic",.5,.43);
  }
}
function crownShow(back,line=0) {
  if(s.bestRings!==12)return back();
  const [speaker,name,text]=[
    [0,"Monsieur le Bac à linge","Flash info ! Berte a traversé les douze anneaux sans perdre une seule maille !"],
    [1,"Micheline","Attrape, Berte ! Douze anneaux, ça mérite une couronne de fleurs de Tahiti."],
    [2,"Berte","Merci, ma jumelle ! Si je repars à Tahiti, cette fois, on prend la même valise !"],
  ][line];
  const next=line===2?back:()=>crownShow(back,line+1);
  livePanel(speaker,name,text,[[line===2?"Retour":"Suite",next]],back);
  $("panel").className="studio interview cart witness detail";
  if(!studio.flyingCrown){
    studio.flyingCrown=tiareModel.clone();
    studio.room.add(studio.flyingCrown);
    studio.landing=new V();
  }
  studio.award={line,age:0,landingCue:line===1};
  if(line===1 && !reducedMotion.matches)sound("swish",-.56,.39,.48);
  flipNote=dir=>{
    if(line+dir>=0 && line+dir<=2)crownShow(back,line+dir);
  };
}
const reportQuestions = [
  [
    "À 6 h 30, quelle odeur planait sur Plouf-les-Bains ?",
    "La lavande",
    "La noix de coco",
    0,
    "La noix de coco, c’était à Tahiti. Ici, même le crime sentait le propre !",
  ],
  [
    "Quel détail a innocenté Bernadette ?",
    "Le fil rose",
    "Le chaton brodé",
    1,
    "Le fil prouve que je suis entrée. Le chaton, lui, prouve que je suis ressortie !",
  ],
  [
    "Comment Berte a-t-elle traversé le Pacifique ?",
    "Dans la valise de Gérard",
    "À dos de mouche",
    0,
    "José a bien proposé ses mouches. Aucune n’avait de passeport !",
  ],
];
// Les témoins reprennent le micro après le premier direct. Le score reste
// propre à l’émission et ne remplace jamais les progrès de la campagne.
function guestRound(back, round = 0, score = 0) {
  const quizzes = [
    [
      "Albert",
      actors[0],
      0.86,
      "Où ai-je rencontré Berte pour la première fois ?",
      ["Dans le placard", "Dans un caddie"],
      1,
      "Timéo nous a choisis ensemble. J’avais déjà les deux jambes par-dessus bord !",
      "On a emménagé au placard après le passage en caisse. Notre premier voyage, c’était en caddie !",
    ],
    [
      "Timi",
      timi.actor,
      1.24,
      "Il y a trois ans, qu’est-ce que la lessive m’a fait ?",
      ["Tu as rétréci", "Tu as déteint"],
      0,
      "J’ai perdu deux tailles. Heureusement, mon étiquette fait toujours office de couverture !",
      "Je suis resté rouge. Mais je suis devenu si petit qu’on m’a pris pour une lavette !",
    ],
    [
      "Jean-Patrique-Michel",
      actors[1],
      0.83,
      "Quel indice rose bonbon ai-je trouvé ?",
      ["Un lacet", "Un fil élastique"],
      1,
      "Le fil de Berte ! Je suis le seul et l’unique… Oui, Micheline, je surveille la taille de ma tête.",
      "Un lacet ? Tu me prends pour une chaussure ? C’était un bout de l’élastique de Berte !",
    ],
  ];
  if (round === quizzes.length)
    return livePanel(
      2,
      score + " / 3 · Les témoins",
      score === 3
        ? "Trois bonnes réponses ! Albert, range le micro. Non, pas dans la poche qui part au lavage !"
        : "Fin du direct. Micheline, on leur prête notre carnet pour la prochaine émission ?",
      [
        ["Retour", back],
        ["Rejouer", () => guestRound(back)],
        ["José au micro", () => joseLive(() => guestRound(back, round, score))],
      ],
      back,
    );
  const [name, model, scale, prompt, choices, solution, yes, no] =
    quizzes[round];
  const host = () => studioGuest(round, model, scale);
  livePanel(
    0,
    name + " · " + (round + 1) + " / 3",
    prompt,
    choices.map((text, i) => [
      text,
      () => {
        const right = i === solution;
        sound(right ? "magic" : "bump", 0, right ? 0.48 : 0.28);
        livePanel(
          0,
          name + (right ? " · Exact !" : " · Rectificatif"),
          right ? yes : no,
          [["Suite", () => guestRound(back, round + 1, score + Number(right))]],
          back,
        );
        host();
      },
    ]),
    back,
  );
  host();
}
function joseLive(back, topic = "") {
  const lines = {
    paire: [
      [1, "Micheline", "À six heures et demie, j’ai dit que j’avais peur de faire la paire avec toi. Tu écoutais ?"],
      [0, "José", "Tout le placard écoutait ! J’avais même repassé mon revers pour notre premier jour d’école."],
      [1, "Micheline", "J’avais surtout peur de perdre ma sœur. Demain, on demande à Timéo une journée chaussettes dépareillées ?"],
      [0, "José", "D’accord. Mais cette fois, je choisis le pied !"],
    ],
    cadeau: [
      [2, "Berte", "Dis, José, il te plaît, mon souvenir de Tahiti ?"],
      [0, "José", s.gift === "lunettes"
        ? "Avec ces lunettes, je peux regarder le soleil se coucher sur le panier à linge. Mes mouches se disputent la meilleure place !"
        : "Depuis que je porte ta chemise à fleurs, mes mouches font du miel. Enfin… elles essaient."],
    ],
  };
  function present(index) {
    const line = lines[topic]?.[index];
    const again = () => joseLive(back);
    livePanel(
      line?.[0] ?? 0,
      line?.[1] ?? "José au micro",
      line?.[2] ?? "En direct de Plouf-les-Bains, José et ses six mouches répondent à vos questions !",
      line
        ? lines[topic][index + 1]
          ? [["Suite", () => present(index + 1)]]
          : [["Autre question", again], ["Retour", back]]
        : [
            ["La paire", () => joseLive(back, "paire")],
            ["Le cadeau", () => joseLive(back, "cadeau")],
            ["Retour", back],
          ],
      back,
    );
    studio.jose ??= jose(studio.room, true);
    studio.guest = studio.jose;
    studio.guest.position.copy(studio.reporter.position);
    studio.guest.visible = true;
    studio.reporter.visible = false;
    showGift(studio.guest);
  }
  present(0);
}
function teleplacard(back, round = 0, score = 0) {
  const question = reportQuestions[round];
  if (!question) {
    const gift =
      s.gift === "lunettes" ? "tes lunettes sont" : "ta chemise à fleurs est";
    return livePanel(
      2,
      score + " / 3 · Fin du direct",
      score === 3
        ? "Sans faute ! José propose de vous payer en boutons. Il vous en manque combien ?"
        : "Merci, Plouf-les-Bains ! José, " +
            gift +
            " dans ma valise. Ne ferme pas le couvercle !",
      [
        ["Retour", back],
        ["Rejouer", () => teleplacard(back)],
        ["Les témoins", () => guestRound(back)],
      ],
      back,
    );
  }
  const [prompt, a, b, correct, reply] = question;
  function answer(choice) {
    const right = choice === correct;
    sound(
      right ? "magic" : "bump",
      round === 0 ? -0.34 : 0.34,
      right ? 0.48 : 0.28,
    );
    livePanel(
      round === 0 ? 1 : 2,
      (round === 0 ? "Micheline" : "Berte") +
        (right ? " · Exact !" : " · Rectificatif"),
      right
        ? [
            "Et dire qu’on a failli me mettre en paire avec José !",
            "Bernadette est blanchie. Et moi, je suis toujours rose !",
            "Gérard m’a emmenée par erreur. Le billet retour, c’était sa poche !",
          ][round]
        : reply,
      [["Suite", () => teleplacard(back, round + 1, score + Number(right))]],
      back,
    );
  }
  livePanel(
    0,
    "Téléplacard · " + (round + 1) + " / 3",
    prompt,
    [
      [a, () => answer(0)],
      [b, () => answer(1)],
    ],
    back,
  );
}
function livePanel(speaker, title, line, buttons, back) {
  panel(title, "<p>" + line + "</p>", buttons, back, "talk");
  $("panel").className = "studio telecast";
  $("panel").style.setProperty("--actions",buttons.length);
  studio ??= buildStudio();
  studio.award=null;
  if(studio.flyingCrown) {
    studio.flyingCrown.visible=false;
    studio.twins[0].userData.arms[1].rotation.z=0;
    studio.twins[1].userData.arms[0].rotation.z=0;
  }
  if (studio.guest) studio.guest.visible = false;
  studio.guest = null;
  showPeg(studio.reporter,!!s.peg);
  studio.reporter.visible = true;
  dressBerte(studio.twins[1]);
  studio.width = 0;
  studio.speaker = speaker;
  onAir = true;
}
const shellModels = [];
const pickups = shellSpots.map(([,,name],shell) => ({shell, label:"Ramasser " + name}));
let shellCircle;
function makeShellCircle() {
  // Une seule couronne de points cousus, déplacée entre les trois trouvailles.
  const circle = group(ocean,0,.09,0);
  for (let i=0;i<20;i++) {
    const a=i*tau/20;
    const stitch=ball(circle,i%5 ? 0xfff6ce : 0xba275b,
      .86*Math.sin(a),0,.86*Math.cos(a),.102,.036,.048);
    stitch.rotation.y=a;
  }
  batch(circle);
  circle.visible=false;
  for (const mesh of circle.children) mesh.castShadow=mesh.receiveShadow=false;
  return circle;
}
const beachReturn = {shell:-1, label:"Rentrer"};
let beachGoal;
// Chaque souvenir garde la même silhouette sur le sable et dans le carnet.
// Les trois décors partagent les géométries assemblées, jamais les poses.
const shellPrototypes = new Map();
function makeShell(color) {
  if (shellPrototypes.has(color)) return shellPrototypes.get(color).clone();
  const shell = new T.Group();
  if (color === shellSpots[1][3]) {
    // Nautile. Le tube s'élargit avec la croissance de la spirale.
    const points = [];
    for (let i=0; i<=64; i++) {
      const t=i/64, a=1.8 - 1.88*tau*(1-t), radius=.028+.33*t*t;
      points.push(new V(Math.sin(a)*radius-.04, .48+Math.cos(a)*radius, .19-.11*t));
    }
    const coil = new T.TubeGeometry(new T.CatmullRomCurve3(points),80,1,12,false);
    const pos = coil.attributes.position;
    const center = new V(), v = new V();
    for(let i=0;i<=80;i++){
      coil.parameters.path.getPointAt(i/80,center);
      for(let j=0;j<=12;j++){
        const k=i*13+j;
        v.fromBufferAttribute(pos,k).sub(center).multiplyScalar(.024+.153*(i/80)).add(center);
        pos.setXYZ(k,v.x,v.y,v.z);
      }
    }
    coil.computeVertexNormals();
    mesh(shell,coil,color,0,0,0);
    ball(shell,0x663485,0,.46,-.046,.334,.335,.122);
    for(let i=0;i<12;i++){
      const p=points[64-i];
      const lip=ring(shell,i ? 0xe9bcff : cream,p.x,p.y,p.z,.17-i*.005,i ? .009 : .028);
      lip.quaternion.setFromUnitVectors(new V(0,0,1),v.subVectors(p,points[63-i]).normalize());
    }
    ball(shell,0x45285c,.31,.39,.08,.146,.04,.15).rotation.z=.07;
    ball(shell,cream,.31,.352,.14,.071);
  } else if (color === shellSpots[2][3]) {
    // Buccin à spire étagée, lèvre nacrée et ouverture ambrée.
    for(let i=0;i<5;i++){
      const r=.346-.069*i;
      const band=ball(shell,i%2 ? 0xffbb56 : color,0,.356+.21*i-.015*i*i,0,r,r*.88,r*.82);
      band.rotation.z=-.18;
      const rim=ring(shell,cream,0,band.position.y+.018,0,r*.97,.017);
      rim.rotation.set(pi/2,0,-.18,"ZXY");
      rim.scale.y=.82;
    }
    ball(shell,color,-.07,.17,.06,.116,.17,.12).rotation.z=-.34;
    const mouth=group(shell,.115,.278,.219);
    mouth.rotation.z=-.46;
    ball(mouth,0xffefbf,0,0,0,.173,.265,.104);
    ball(mouth,0xb94734,0,0,.037,.139,.23,.09);
    ball(mouth,0x70253c,.01,.03,.068,.103,.162,.067);
    ball(mouth,cream,-.015,-.097,.15,.067);
    for(let i=0;i<10;i++){
      const a=i*tau/10;
      pebble(shell,0xffde86,.296*Math.sin(a),.473,.24*Math.cos(a),.058,.071,.058);
    }
  } else {
    for (let i=-5; i<=5; i++) {
      const a=i*.188, length=.48-.0045*i*i;
      const rib=ball(shell,i%2 ? color : 0xffb7ad,
        Math.sin(a)*length,Math.cos(a)*length,.105-.004*i*i,.117,length,.104);
      rib.rotation.z=-a;
      pebble(shell,cream,1.83*Math.sin(a)*length,1.83*Math.cos(a)*length,.166-.004*i*i,.039,.039,.039);
    }
    ball(shell,gold,0,.1,.13,.32,.15,.1);
    ball(shell,cream,0,.16,.245,.137);
  }
  shellPrototypes.set(color,batch(shell));
  return shell.clone();
}
$("shellBag").onclick = () => {
  if (!s.beachTrip || mode !== "play") return;
  if (!s.shells?.length) return book();
  saveCheckpoint();
  openShellGallery(play, s.shells.length - 1);
};
function refreshShells() {
  const bag = $("shellBag");
  bag.hidden = !s.beachTrip;
  $("life").hidden = !!s.beachTrip;
  if (s.beachTrip) {
    const count = s.shells?.length || 0;
    bag.querySelector("span").textContent = count + " / 3";
    bag.setAttribute("aria-label", (count ? "Mes coquillages" : "Les trésors du lagon") +
      " · " + count + " sur 3");
  }
  if (shellCircle) shellCircle.visible = false;
  if (s.beachTrip && !shellModels.length) {
    shellCircle=makeShellCircle();
    for (const [x,z,,color] of shellSpots) {
      const model = makeShell(color);
      model.position.set(x,.28,z);
      shellModels.push(model);
      ocean.add(model);
    }
  }
  shellModels.forEach((model,i) => {
    model.visible = !!s.beachTrip && !s.shells?.includes(i);
  });
  if (s.beachTrip && !shellModels[s.beachTrip.pin]?.visible) delete s.beachTrip.pin;
  beachGoal = shellDestination(s.beachTrip?.pin);
}
function shellDestination(pin) {
  const id = pin ?? shellModels.findIndex(model => model.visible);
  const spot = shellSpots[id];
  return spot ? [spot[0],spot[1],spot[2] + " · " + (s.shells?.length || 0) + "/3","Ramasser",id]
    : [0,15,"Les trois coquillages !","Rentrer",-1];
}
function nearSuitcase() {
  return P.y <= 1.2 && dist(0,15) < 2;
}
function nearBeachGoal() {
  const id = beachGoal[4];
  return id === -1 ? nearSuitcase() : nearShell(id,P.x,P.y,P.z);
}
function switchBeach(enter) {
  if (enter) {
    rememberPosition();
    s.beachTrip = {pos:[0,.05,18]};
  } else {
    delete s.beachTrip;
    if (s.shells?.length === 3 && !s.shellHeard) s.shellLine = 0;
  }
  resetActions();
  place();
  saveCheckpoint();
  play();
  hud();
  if (enter) centerCamera();
  else if (s.shellLine != null) listenToShell();
}
let shellGallery, inspectingShell = false;
function makeShellGallery() {
  const room = new T.Scene(), eye = new T.PerspectiveCamera(38,1,.05,80);
  room.background = new T.Color(0xffb694);
  room.add(new T.HemisphereLight(0xfff6e8,0xb783ca,1.48));
  for (const [x,y,z,c,power] of [[-4,6,4,0xffe4bc,2.25],[3,2,-3,0xffcc84,3.2]]) {
    const light = new T.DirectionalLight(c,power);
    light.position.set(x,y,z);
    room.add(light);
  }
  const set = group(room);
  box(set,0x1a9fa4,0,-.22,-2,54,.32,10);
  box(set,0x72d7c0,0,-.13,.1,54,.24,3.7);
  sunsetSky(room,5.25,-8);
  const sun = new T.Mesh(new T.CircleGeometry(.71,48),
    new T.MeshBasicMaterial({color:0xffefaf}));
  sun.position.set(3.44,1.06,-6.5);
  room.add(sun);
  for(let i=0;i<6;i++)
    pebble(set,0xffe6b0,2.82+.3*Math.sin(4*i),-.052,-5.2+i*.56,.58-.064*i,.017,.056);
  for(let i=0;i<4;i++){
    const h=[1.1,1.92,1.34,.64][i];
    mesh(set,new T.CylinderGeometry(.16,.98,h,9),i%2 ? 0x446b76 : 0x427f79,
      -4.8+i*.82,h/2-.09,-5+i*.14).rotation.z=.16;
  }
  for(let i=0;i<34;i++){
    const x=5*Math.sin(i*2.4), z=-.6-(i%8)*.65;
    pebble(set,i%3 ? 0xffefa5 : 0xc3f9ed,x,z < -1.75 ? -.06 : -.01,z,.13+.16*(i%4),.012,.034);
  }
  ball(set,0xfbd491,0,-.18,.36,4.8,.32,1.92);
  mesh(set,new T.CylinderGeometry(1.02,1.09,.19,48),0x783d44,0,.16,0);
  mesh(set,new T.CylinderGeometry(1,1,.046,48),0x274960,0,.26,0);
  ring(set,gold,0,.267,0,1.01,.023).rotation.x=pi/2;
  for(const side of [-1,1]){
    for(let i=0;i<6;i++){
      const leaf=ball(set,i%2 ? 0x31886a : 0x195c55,side*(2.2+.17*i),.16,-.16,.16,.54+.29*(i%3),.12);
      leaf.rotation.z=side*(.96-i*.37);
    }
    flower(set,side*1.89,.27,.14,.18);
  }
  batch(set);
  const shade=shadow.clone();
  shade.visible=true;
  shade.scale.set(1.3,1,.84);
  shade.position.set(0,.29,0);
  room.add(shade);
  return {room,eye,models:[]};
}
function displayShell(shot,id) {
  cancelDisplayTurn(shot);
  if(shot.model) shot.model.visible=false;
  const color=shellSpots[id][3];
  const model=shot.models[id]??=makeShell(color);
  if(!model.parent) shot.room.add(model);
  model.visible=true;
  model.scale.setScalar(1.84);
  // Les points les plus bas diffèrent pour la spire, le pied et l’éventail.
  const shape=model.children[0].geometry;
  if(!shape.boundingBox) shape.computeBoundingBox();
  model.position.y=.29-shape.boundingBox.min.y*model.scale.y;
  shot.model=model;
  shot.yaw=shot.target=shot.width=0;
}
function openShellGallery(back = beachBook, index = 0) {
  const shot=shellGallery??=makeShellGallery();
  const collection=s.shells;
  function change(delta){
    index=(index+collection.length+delta)%collection.length;
    const id=collection[index], [,,name]=shellSpots[id];
    displayShell(shot,id);
    $("panel").querySelector("h2").textContent=name+" · "+["Éventail","Nautile","Buccin"][id]+
      "　"+(index+1)+"/"+collection.length;
    if(delta) sound("turnTag",.34*delta,.32);
  }
  const cycle=collection.length>1;
  panel("Coquillages","",[
    ...(cycle ? [["Précédent",()=>change(-1),false],["Suivant",()=>change(1),false]] : []),
    ["Tourner",()=>{shot.target+=pi; sound("swish",0,.28);},false],
    ["Retour",back],
  ],back,"talk");
  $("panel").className="studio interview fourChoices"+(cycle ? "" : " singleShell");
  $("panel").querySelector("h2").setAttribute("aria-live","polite");
  inspectingShell=true;
  if(cycle) flipNote=change;
  change(0);
}
function drawShellGallery(dt){
  const shot=shellGallery;
  rotateDisplay(shot,dt,reducedMotion.matches);
  if(shot.lastYaw===shot.yaw && shot.width===innerWidth && shot.height===innerHeight) return;
  shot.lastYaw=shot.yaw;
  frameSet(shot,2.6,4.1,1.18);
  shot.model.rotation.y=shot.yaw;
  r.render(shot.room,shot.eye);
}
function beachBook() {
  const gallery = s.shells?.length ? [["Mes coquillages",openShellGallery]] : [];
  const visiting = !!s.beachTrip;
  const back = visiting ? play : ending;
  panel("Les trésors du lagon",
    "<p>Berte · « Micheline voulait entendre la mer. Trois coquillages, ça devrait suffire pour une petite marée ! »</p><p>" +
    (s.shells?.length || 0) + " / 3 coquillages · " +
    (visiting ? "Suis le fil rose ou rentre à tout moment." : "Ta place dans la maison est gardée.") + "</p>",
    visiting ? [["Continuer",play],["Voir le plan",()=>tripMap()],...gallery,["Rentrer à la maison",()=>switchBeach(false)]]
      : [["Partir avec Berte",()=>switchBeach(true)],
         ...gallery,
         ...(s.shells?.length === 3 ? [["Écouter la mer",()=>listenToShell(0, beachBook)]] : []),
         ["Retour",back]], back);
  $("panel").className="lagoonBook";
}
function suitcaseStop() {
  const count = s.shells?.length || 0;
  if (count === shellSpots.length) return switchBeach(false);
  saveCheckpoint();
  const line = [
    "Cette fois, Gérard, je monte dans ta valise exprès !",
    "Un coquillage pour Micheline… et moi, j’écoute quoi ?",
    "Deux, ça fait la paire. Et si j’en rapportais un au Bac à linge ?",
  ][count];
  panel("La valise de Gérard",
    "<p>Berte · « " + line + " »</p><p>" + count + " / 3 coquillages" +
    pendingNotice(" Sauvegarde en attente.") + "</p>",
    [["Rester", () => { play(); centerCamera(); }],
     ["Rentrer", () => switchBeach(false)]], play);
  $("panel").className = "lagoonBook suitcaseStop";
}
function collectShell() {
  const i = focus.shell;
  if (i === -1) return suitcaseStop();
  if (s.shells?.includes(i)) return;
  (s.shells ??= []).push(i);
  refreshShells();
  const done = s.shells.length === 3;
  burst(shellModels[i].position);
  sound(...shellCue(P, shellModels[i].position, angle, done));
  s.beachTrip.found = i;
  saveCheckpoint();
  showFoundShell(i);
}
function showFoundShell(i) {
  const done = s.shells.length === 3;
  function resume() {
    delete s.beachTrip.found;
    save();
    play();
  }
  focus = null;
  panel("Berte · " + shellSpots[i][2],
    "<p>" + (done ? "Trois ! Micheline, prépare tes oreilles. J’ai mis tout le Pacifique dans ma poche !"
      : ["J’entends les vagues… et un peu la fermeture de la valise.",
         "Celui-là sent la lavande. Bernadette, tu es venue à la nage ?",
         "Il est chaud comme le sable. Je vais le garder au bout du pied."][i]) +
    "</p>" + pendingNotice("Coquillage non enregistré"),
    [["Continuer",resume],...(done ? [["Rentrer à la maison",()=>switchBeach(false)]] : [])], resume,"talk");
  $("panel").className="studio interview foundShell";
  inspectingShell=true;
  displayShell(shellGallery??=makeShellGallery(),i);
}
function ending() {
  panel(
    "Affaire classée !",
    "<p>Plouf-les-Bains retrouve enfin la paire. Bernadette est blanchie et José " +
      (s.gift === "lunettes"
        ? "cherche six paires de lunettes pour ses mouches."
        : "lance la mode des mouches tropicales.") +
      "</p><p>✦ " +
      s.coins.length +
      " / 24 boutons　 •　" +
      s.won.length +
      " / 5 gardiens</p><p>D’après « L’Affaire Berte la chaussette »</p>",
    [
      ["Explorer librement", play],
      ["En direct sur Téléplacard", () => teleplacard(ending)],
      ["Carnet", book],
      ...(!riding && !stageBoss && s.step === 12 ? [["Tahiti", beachBook]] : []),
    ],
    play,
  );
  $("panel").className = "ending";
}
// Préparer le premier passage sans lancer la course pendant le choix.
function leaveWash(){
  if(s.program)s.washMode="away";
  else delete s.washMode;
  saveCheckpoint();
  play();
}
function prepareSpin(){
  const launch=()=>beginSpin({passed:0,x:(s.startLane??0)*2,miss:0});
  const choose=lane=>{
    if((s.startLane??0)!==lane){
      s.startLane=lane;
      saveCheckpoint();
      sound("tick",lane*.6,.46);
    }
    update();
  };
  function update(){
    const lane=s.startLane??0;
    const panel=$("panel");
    panel.querySelectorAll("[data-start-lane]").forEach(b=>{
      b.setAttribute("aria-pressed",String(+b.dataset.startLane===lane));
    });
    panel.querySelector(".launchStatus").innerHTML=pendingNotice("Départ non enregistré");
  }
  panel("Bernadette",
    "<p>Choisis ta piste. Vise les anneaux d’or. "+
      (lastPad ? "Appuie sur A pour sauter les blocs roses." :
       touch ? "Glisse vers le haut pour sauter les blocs roses." :
       "Appuie sur " + keyLabel("jump") + " pour sauter les blocs roses.")+"</p>"+
    '<div class="launchStatus"></div>',
    [["Entrer dans le tambour",launch],
     ...laneNames.map((label,i)=>[label,()=>choose(i-1),false]),
     ["Plus tard",leaveWash]],
    leaveWash,"talk");
  const card=$("panel");
  card.className="launch";
  const [start,...choices]=card.querySelectorAll("button");
  choices.slice(0,3).forEach((button,i)=>{
    button.dataset.startLane=i-1;
    if(i-1===ringLanes[0]){
      button.classList.add("goldLane");
      button.setAttribute("aria-label",laneNames[i]+" · premier anneau");
    }
  });
  flipNote=dir=>{
    choose(clamp((s.startLane??0)+dir,-1,1));
    start.focus();
  };
  update();
}
function puzzle() {
  const count = s.program || 0;
  if(count===3)return prepareSpin();
  const names = ["Lavage", "Rinçage", "Essorage"];
  function choose(i) {
    if (i !== count) {
      sound("tock",0,.35);
      return say(
        "Bernadette",
        count === 0
          ? "Le savon d’abord ! On ne va tout de même pas essorer des chaussettes sales."
          : "Il reste de la mousse dans mes moustaches ! Un peu d’eau claire avant de tourner, s’il te plaît.",
        puzzle,
      );
    }
    sound(["pop","swish","ring"][i],-.4,.38,-.18);
    delete s.washMode;
    s.program = count + 1;
    saveCheckpoint();
    puzzle();
  }
  const steps = names
    .map((name, i) => (i < count ? "✓ " + name : "" + (i + 1) + " · ?"))
    .map(
      (text, i) =>
        '<span class="' +
        (i < count ? "done" : i === count ? "current" : "") +
        '">' +
        text +
        "</span>",
    )
    .join("");
  panel(
    "La mémoire de Bernadette",
    "<p>Savon, eau claire, puis essorage.</p>" +
      '<div class="washSteps" aria-label="' +
      count +
      ' sur 3">' +
      steps +
      "</div>" +
      pendingNotice("Lavage non enregistré"),
    [
      ...[2, 0, 1]
        .filter((i) => i >= count)
        .map((i) => [names[i], () => choose(i),false]),
      ["Retour", leaveWash],
    ],
    leaveWash,
    "talk",
  );
  $("panel").className="wash";
  $("overlay").className="washView";
  $("panel").querySelectorAll("button").forEach(b=>{
    const id=names.indexOf(b.textContent);
    if(id>=0)b.dataset.wash=id;
  });
  notebookColumn=0;
  washPanel=true;
  washScene??=buildPorthole(true);
  washScene.width=0;
  washScene.still=false;
  if(!count || washScene.count!==count-1 || reducedMotion.matches)
    washScene.wheel.rotation.z=(count-1)*tau/3;
  washScene.count=count;
}
function skills() {
  let names = [
    "Équilibre",
    "Bulle rapide",
    "Super élastique",
    "Tornade double",
  ];
  panel(
    "Atelier des pouvoirs",
    "<p>Équipe un pouvoir à la fois. Collecte les boutons dorés pour débloquer de nouveaux talents.</p><p>Bulle rapide • recharge accélérée<br>Super élastique • sauts plus hauts<br>Tornade double • dégâts doublés</p>",
    [
      ["Retour", book],
      ...names.map((n, i) => [
        (i === (s.power || 0) ? "★ " : "") +
          n +
          (s.coins.length < i * 2 ? " (" + i * 2 + " boutons)" : ""),
        () => {
          if (s.coins.length >= i * 2) {
            s.power = i;
            saveCheckpoint();
            skills();
          }
        },
      ]),
    ],
    book,
  );
}
function zoneIndex(x, z) {
  return (
    clamp(Math.round(x / 18), -1, 1) +
    1 +
    3 * (clamp(Math.round(z / 18), -1, 1) + 1)
  );
}
// Garder la cible choisie jusqu'à sa collecte, même entre deux piles équidistantes.
let optionalTarget;
function pinTarget(id) {
  const {x, z} = stars[id].position;
  return [x, z, "Bouton choisi · " + (id + 1), "bouton"];
}
function objective() {
  if (s.beachTrip) return beachGoal;
  if (s.followTimi && world.visible) return s.coldWash && !s.teddy ? labelRoute : timiRoute;
  if (s.step !== 12) return missions[s.step];
  if (s.pin != null) {
    if (optionalTarget?.pin !== s.pin)
      optionalTarget = { pin: s.pin, target: pinTarget(s.pin) };
    return optionalTarget.target;
  }
  const coins = s.coins.length,
    won = s.won.length,
    side = s.side;
  if (
    optionalTarget?.coins === coins &&
    optionalTarget.side === side &&
    optionalTarget.won === won
  )
    return optionalTarget.target;
  let target = null,
    nearest = Infinity;
  if (!s.side && s.coins.length >= 6)
    target = [0, 0, "Retrouve José pour ta tenue", "José"];
  else if (s.coins.length < stars.length) {
    stars.forEach(({ position: { x, z } }, i) => {
      if (!s.coins.includes(i) && dist(x, z) < nearest) {
        nearest = dist(x, z);
        target = [x, z, "Boutons dorés · " + s.coins.length + "/24", "bouton"];
      }
    });
  } else
    for (const f of foes) {
      if (f.id && !s.won.includes(f.id) && dist(f.x, f.z) < nearest) {
        nearest = dist(f.x, f.z);
        target = [f.x, f.z, "Défie " + f.name, f.name];
      }
    }
  optionalTarget = { coins, side, won, target };
  return target;
}
const completeTitle = "Tout trouvé ! Balade avec Berte";
// Les revanches sont des essais temporaires. Seules les étoiles entrent dans la sauvegarde.
let duel = null,
  arena = null,
  edgeMarks = null;
const arenaRadius = 5.65,
  arenaSegments = 96,
  houseLimit = 28;
// Petits repères dirigés vers le centre. Un seul maillage, invisible loin
// du bord. Les triangles suivent aussi les trois côtés coupés par les murs.
function makeEdgeMarks() {
  const geometry = new T.BufferGeometry();
  const points = new T.BufferAttribute(
    new Float32Array((arenaSegments / 4) * 9),
    3,
  );
  geometry.setAttribute("position", points);
  const marks = new T.Mesh(
    geometry,
    new T.MeshBasicMaterial({
      color: 0xfff1a0,
      side: T.DoubleSide,
    }),
  );
  marks.visible = false;
  return marks;
}
function placeEdgeMarks(vertices) {
  const points = edgeMarks.geometry.attributes.position;
  for (let i = 0; i < arenaSegments; i += 4) {
    const index = i + arenaSegments + 1,
      k = (i / 4) * 3;
    const x = vertices.getX(index),
      y = vertices.getY(index);
    const size = Math.hypot(x, y),
      dx = x / size,
      dy = y / size;
    points.setXYZ(k, x - 0.55 * dx, y - 0.55 * dy, 0.012);
    points.setXYZ(
      k + 1,
      x - 0.21 * dx + 0.18 * dy,
      y - 0.21 * dy - 0.18 * dx,
      0.012,
    );
    points.setXYZ(
      k + 2,
      x - 0.21 * dx - 0.18 * dy,
      y - 0.21 * dy + 0.18 * dx,
      0.012,
    );
  }
  points.needsUpdate = true;
  edgeMarks.geometry.computeBoundingSphere();
}
function arenaFeedback(evading, dx, dz, distance, moved) {
  const clearance = Math.min(
    arenaRadius - dist(arena.position.x, arena.position.z),
    houseLimit - Math.abs(P.x),
    houseLimit - Math.abs(P.z),
  );
  edgeMarks.visible = clearance < (edgeMarks.visible ? 0.57 : 0.42);
  if (
    edgeMarks.visible &&
    clearance < 0.02 &&
    evading &&
    moved < distance * 0.82 &&
    !duel.bump
  ) {
    duel.bump = true;
    sound(...arenaImpact(dx, dz, angle, moved / distance));
  }
}
// Limiter le tracé aux murs de la maison, comme le déplacement. Le plan
// de l'anneau est tourné de -π/2, donc son axe Y pointe vers -Z.
function fitArena(f) {
  const vertices = arena.geometry.attributes.position;
  for (let i = 0; i <= arenaSegments; i++) {
    const t = ((i % arenaSegments) * tau) / arenaSegments;
    const x = Math.cos(t),
      z = -Math.sin(t);
    const distance = Math.min(
      arenaRadius,
      x ? (Math.sign(x) * houseLimit - f.x) / x : Infinity,
      z ? (Math.sign(z) * houseLimit - f.z) / z : Infinity,
    );
    vertices.setXYZ(i, x * (distance - 0.09), -z * (distance - 0.09), 0);
    vertices.setXYZ(i + arenaSegments + 1, x * distance, -z * distance, 0);
  }
  vertices.needsUpdate = true;
  arena.geometry.computeBoundingSphere();
  placeEdgeMarks(vertices);
  edgeMarks.visible = false;
  arena.position.set(f.x, 0.075, f.z);
}
function rematches() {
  const count = s.medals?.length || 0;
  panel(
    "Les défis de Téléplacard",
    "<p>Rejoue un gardien vaincu avec un seul cœur. Reste dans le cercle et gagne sans être touchée pour décrocher une étoile.</p>" +
      "<p>★ " +
      count +
      "/5 · " +
      (count === 5
        ? "La tenue Nuit étoilée est à toi !"
        : "Cinq étoiles débloquent la tenue Nuit étoilée.") +
      "</p>",
    [
      ["Retour au carnet", book],
      ...(count ? [["Mes étoiles · " + count + "/5", () => medalPanel(foes[s.medals[count-1]])]] : []),
      ...foes
        .filter((f) => s.won.includes(f.id))
        .map((f) => [
          (s.medals?.includes(f.id) ? "★ " : "") + f.name,
          () => startDuel(f),
        ]),
      ["Le sprint de Berte · " + (s.bestRings ?? 0) + "/12", raceRules],
    ],
    book,
  );
}
function resetActions() {
  attack = spell = dash = inv = landing = vy = jumps = 0;
  hero.visible = true;
  hero.rotation.z = hero.children[0].rotation.y = 0;
  shield.visible = halo.visible = false;
  for (const a of spark) a.visible = false;
}
function faceGuardian(f) {
  // Les points de départ sont au sol, face à chaque adversaire.
  const [dx, dz] = [
    [0, 5],
    [0, 5],
    [-3, 4],
    [0, -5],
    [5, 0],
  ][f.id];
  P.set(f.x + dx, ground(f.x + dx, f.z + dz), f.z + dz);
  angle = Math.atan2(dx, dz);
  pitch = 0.55;
  hero.rotation.y = angle + pi;
  hero.position.copy(P);
  combatView = 0;
  combatOffset.set(0, 0, 0);
  focus = null;
  guidance = null;
}
function retryGuardian(f) {
  resetActions();
  faceGuardian(f);
  if (buddy.visible) positionTwin();
  combat(0);
  saveCheckpoint();
  if (saveStatus.conflict) return saveConflict();
  play();
  hud();
}
let adviceRoom,
  advising = false;
const advice = [
  "Saute au signal, juste avant la vague. L’anneau bleu donne un cœur de dégâts en plus !",
  "Il avale tout, sauf son propre bouton ! Au signal, renvoie-le avec ton bouclier.",
  "Trois mites, fais un pas de côté. Quatre, recule au milieu pour attraper la bobine bleue.",
  "Vise un rayon avec ton élan. Quand le bouton devient vert, traverse-le pour regagner un cœur !",
  "Place-toi dans le cercle bleu. Au signal, ton bouclier renverra les deux peluches à la fois !",
];
function makeAdviceRoom() {
  const { room, eye } = morningRoom();
  const shirt = group(room, -1.89, 0.025, 0);
  const cloth = group(shirt),
    eyes = group(shirt);
  makeTimi(cloth, eyes);
  batch(cloth);
  batch(eyes);
  const badge = timiBadge(shirt);
  const spool = group(room);
  for (const h of [0.085, 0.79])
    mesh(spool, new T.CylinderGeometry(0.7, 0.7, 0.15, 32), wood, 0, h, 0);
  for (let i = 0; i < 8; i++)
    ring(
      spool,
      i % 2 ? 0x259794 : 0x4bbab1,
      0,
      0.196 + i * 0.079,
      0,
      0.52,
      0.059,
    ).rotation.x = pi / 2;
  batch(spool);
  for (const x of [-1.89, 0, 1.68]) {
    const shade = shadow.clone();
    shade.visible = true;
    shade.position.set(x, 0.018, 0.16);
    shade.scale.set(x < 0 ? 2.18 : 1.62, 1, 1.43);
    room.add(shade);
  }
  return { room, eye, shirt, eyes, badge, models: [] };
}
// Une seule médaille pour toute la vitrine. Seuls l’émail et le relief
// au dos changent quand on passe d’une étoile à la suivante.
function makeMedal(room) {
  const medal = group(room);
  const frame = group(medal, 0, 0.7, 0);
  const star = new T.Shape();
  for (let i = 0; i < 10; i++) {
    const t = (i * pi) / 5,
      radius = i % 2 ? 0.32 : 0.55;
    const x = Math.sin(t) * radius,
      y = Math.cos(t) * radius;
    if (i) star.lineTo(x, y);
    else star.moveTo(x, y);
  }
  star.closePath();
  const relief = new T.ExtrudeGeometry(star, {
    depth: 0.052,
    bevelSize: 0.029,
    bevelThickness: 0.025,
    bevelSegments: 2,
  });
  mesh(frame, relief, 0xffcb44, 0, 0, 0.095);
  mesh(
    frame,
    new T.CylinderGeometry(0.65, 0.65, 0.15, 48),
    0xc57430,
    0,
    0,
    0,
  ).rotation.x = pi / 2;
  for (const sign of [-1, 1]) {
    ring(frame, 0xffcd66, 0, 0, sign * 0.073, 0.63, 0.048);
    for (let i = 0; i < 30; i++) {
      const t = (i * tau) / 30;
      ball(
        frame,
        0xffefa9,
        Math.sin(t) * 0.624,
        Math.cos(t) * 0.624,
        sign * 0.118,
        0.021,
      );
    }
  }
  ring(frame, 0xb85c29, 0, 0, 0.18, 0.124, 0.025);
  ball(frame, cream, 0, 0, 0.18, 0.11, 0.11, 0.042);
  batch(frame);
  const enamel = mesh(
    medal,
    new T.CylinderGeometry(0.592, 0.592, 0.18, 48),
    new T.MeshStandardMaterial({ roughness: 0.38, metalness: 0.14 }),
    0,
    0.7,
    0,
  );
  enamel.rotation.x = pi / 2;
  return { medal, enamel };
}
const trophies = [
  "Timi · Même à l’essorage, tu gardes pied !",
  "Timi · Un bouton dans le tuyau et le voilà qui tousse !",
  "Timi · Merci pour mes manches ! Elles ont déjà rétréci.",
  "Timi · Il perd sa couronne et tu gagnes une étoile !",
  "Timi · Deux peluches d’un coup ! Ça fait la paire.",
];
function medalPanel(f, victory = false, reverse = false) {
  const count = s.medals.length;
  const next = () => {
    const back = Math.abs(Math.round(adviceRoom.targetYaw / pi) % 2) === 1;
    medalPanel(
      foes[s.medals[(s.medals.indexOf(f.id) + 1) % count]],
      false,
      back,
    );
    if (lastPad) $("panel").lastElementChild.focus();
  };
  const warning = saveWarning();
  panel(
    (victory ? "★ Défi réussi !" : "★ " + f.name) + " · " + count + "/5",
    "<p>" +
      (victory && count === 5
        ? "Les cinq étoiles sont réunies. Retrouve la tenue Nuit étoilée dans le carnet."
        : trophies[f.id]) +
      "</p>" +
      warning,
    [
      ...(warning && !saveStatus.conflict
        ? [["Réessayer la sauvegarde", retryPendingSave]]
        : []),
      ["Autres défis", rematches],
      ["Retourner", () => flipNote(1), false],
      !victory && count > 1
        ? ["Étoile suivante", next]
        : ["Retour à la maison", play],
    ],
    victory ? play : rematches,
    "talk",
  );
  $("panel").className = "studio broadcast pegCard";
  setAdvice(f, true);
  if (reverse) adviceRoom.yaw = adviceRoom.targetYaw = pi;
}
function setAdvice(f, award = false) {
  const shot = (adviceRoom ??= makeAdviceRoom());
  if (shot.model) shot.model.visible = false;
  const model = (shot.models[f.id] ??= f.a.children[0].clone());
  shot.award = award;
  if (award && !shot.medal) Object.assign(shot, makeMedal(shot.room));
  if (shot.medal) shot.medal.visible = award;
  if (award) {
    shot.enamel.material.color
      .setHex(guardians[f.id].color)
      .multiplyScalar(0.28);
    shot.medal.add(model);
  } else shot.room.add(model);
  model.visible = true;
  const { radius, height } = f.a.userData.outline;
  if (award) {
    const size = Math.min(0.43 / radius, 0.88 / height);
    model.scale.set(size, size, 0.11 / radius);
    model.position.set(0, 0.7 - (height * size) / 2, -0.18);
    model.rotation.set(0, pi, 0);
  } else {
    model.position.set(0, 0, 0);
    model.scale.setScalar(Math.min(0.78 / radius, 1.37 / height));
  }
  shot.model = model;
  if (shot.color !== hero.userData.color || !shot.player) {
    if (shot.player) {
      shot.room.remove(shot.player);
      shot.player.traverse((o) => {
        if (o.isMesh) o.geometry.dispose();
      });
    }
    shot.color = hero.userData.color;
    shot.player = sock(shot.room, shot.color, true);
    shot.player.position.set(1.68, 0.025, 0);
  }
  dressSatchel(shot.player);
  shot.badge.visible = !!s.teddy;
  shot.width = shot.t = shot.yaw = shot.targetYaw = 0;
  advising = true;
  flipNote = (delta) => {
    shot.targetYaw -= delta * (award ? pi : pi / 4);
    shot.width = 0;
    sound("turnTag", delta * 0.32, 0.34);
  };
}
function drawAdvice(dt) {
  const shot = adviceRoom;
  const { room, eye, model, shirt, eyes, player } = shot;
  const still = reducedMotion.matches;
  if (
    still &&
    shot.still &&
    shot.width === innerWidth &&
    shot.height === innerHeight
  )
    return;
  shot.still = still;
  frameSet(shot, 2.91, 7.4, 1.14);
  const t = still ? 0 : (shot.t += dt);
  const display = shot.award ? shot.medal : model;
  display.position.y = 0.94 + 0.044 * Math.sin(3 * t);
  shot.yaw = still
    ? shot.targetYaw
    : T.MathUtils.damp(shot.yaw, shot.targetYaw, 14, dt);
  display.rotation.y = shot.yaw - 0.2 + 0.32 * Math.sin(t * 1.43);
  model.morphTargetInfluences[0] = 0.26 + 0.24 * Math.sin(t * 3);
  shirt.rotation.set(0, 0.45, 0.04 * Math.sin(4 * t));
  const blink = Math.max(0, 1 - Math.abs((t % 3.6) - 1.8) / 0.12);
  eyes.scale.y = 1 - 0.94 * blink;
  eyes.position.y = 1.2 * (1 - eyes.scale.y);
  player.rotation.set(0.052 * Math.sin(3 * t), -0.56, 0.09);
  player.userData.arms[0].rotation.z = -0.74 - 0.11 * Math.cos(3 * t);
  r.render(room, eye);
}
const duelDodge =
  "Les huit rayons tournent à chaque salve. Traverse un rayon avec ton élan pour l’éviter !";
function lossPanel(f, rematch = false) {
  const retry = rematch ? () => startDuel(f) : () => retryGuardian(f);
  const hint = rematch && f.id === 3 ? duelDodge : advice[f.id];
  const warning = saveWarning();
  panel(
    rematch ? "Défi à retenter · " + f.name : "Timi · " + f.name,
    "<p>" + hint + "</p>" + warning,
    [
      [rematch ? "Réessayer" : "Retenter", retry],
      ["Conseil de Timi", () => showLesson(f, rematch ? "duel" : "campaign")],
      [rematch ? "Retour à la maison" : "Rester au placard", play],
      ...(warning && !saveStatus.conflict
        ? [["Réessayer la sauvegarde", retryPendingSave]]
        : []),
    ],
    play,
    "talk",
  );
  $("panel").className = "studio broadcast pegCard";
  setAdvice(f);
}
function loseEncounter(f) {
  // Tant que la joueuse hésite ou regarde la démo, le point de reprise
  // reste au placard. Retenter enregistre ensuite une rencontre neuve.
  resetToCloset();
  if (saveStatus.conflict) return saveConflict();
  if (!saveWarning()) return lossPanel(f);
  // Ne pas masquer les conseils sur petit écran. Une nouvelle tentative
  // écrit le point en attente sans relancer le combat ni rejouer la perte.
  const next = () => saveStatus.conflict ? saveConflict() : lossPanel(f);
  const retry = () => {
    retryPendingSave();
    if (!saveWarning() || saveStatus.conflict) next();
  };
  panel(
    "Retour au placard",
    "<p>Micheline a récupéré ses cinq cœurs.</p>" + saveWarning(),
    [["Réessayer la sauvegarde", retry], ["Voir le bilan", next]],
    next,
  );
}
function startDuel(f) {
  if (
    s.step !== 12 ||
    !s.won.includes(f.id) ||
    duel ||
    riding ||
    drum ||
    stageBoss
  )
    return;
  saveCheckpoint();
  duel = { id: f.id, angle, pitch, health };
  clearAttacks();
  resetActions();
  stageBoss = null;
  health = 1;
  faceGuardian(f);
  buddy.visible = false;
  focus = null;
  for (const other of foes) other.a.visible = other === f;
  for (const button of stars) button.visible = false;
  f.hp = f.max;
  if (!arena) {
    arena = mesh(
      scene,
      new T.RingGeometry(arenaRadius - 0.09, arenaRadius, arenaSegments),
      new T.MeshBasicMaterial({ color: 0xffdb78, side: T.DoubleSide }),
      0,
      0,
      0,
    );
    arena.rotation.x = -pi / 2;
    edgeMarks = makeEdgeMarks();
    arena.add(edgeMarks);
  }
  fitArena(f);
  arena.visible = true;
  combat(0);
  play();
  hud();
}
function endDuel(outcome) {
  const f = foes[duel.id],
    previous = duel;
  duel = null;
  arena.visible = false;
  resetActions();
  place();
  angle = previous.angle;
  pitch = previous.pitch;
  health = previous.health;
  positionTwin();
  hideControl("book", false);
  if (outcome === "quit") return play();
  if (outcome !== "win") return lossPanel(f, true);
  s.medals ??= [];
  if (!s.medals.includes(f.id)) {
    s.medals.push(f.id);
    if (s.medals.length === 5) {
      s.costume = 4;
      costume();
    }
    save();
  }
  sound("magic");
  medalPanel(f,true);
}
// Le plan est dessiné à l’ouverture du carnet, sans travail par image en jeu.
let shortcut = null;
function railGuide(rail, target) {
  return {
    rail,
    target,
    via: [rail.x, rail.z, "Rejoins la tyrolienne", "Tyrolienne"],
  };
}
function chooseRoute(option) {
  if (s.beachTrip) {
    saveCheckpoint();
    play();
    centerCamera();
    return;
  }
  shortcut = option;
  if (option) {
    const [x, z] = option.target;
    s.detour = { id: rails.indexOf(option.rail), step: s.step, x, z };
  } else delete s.detour;
  saveCheckpoint();
  play();
  centerCamera();
}
function guideTarget() {
  const target = objective();
  if (shortcut && (target !== shortcut.target || !world.visible)) {
    shortcut = null;
    delete s.detour;
  }
  return shortcut?.via ?? target;
}
const walkSpeed = 5.7,
  railSpeed = 0.43;
function cableOption(target, length) {
  // Même unité que le trajet direct : la traversée prend 1 / 0,43 s à 5,7 m/s.
  const cost = walkSpeed / railSpeed;
  if (!target || !world.visible || stageBoss || length <= cost + 3) return null;
  const obstacles = routeObstacles(),
    end = { x: target[0], z: target[1] };
  let best = length - 3,
    option = null;
  for (const rail of rails) {
    const arrival = { x: rail.u, z: rail.v };
    if (
      dist(rail.x, rail.z) +
        cost +
        Math.hypot(end.x - rail.u, end.z - rail.v) >=
      best
    )
      continue;
    const before = planRoute(P, rail, obstacles, 28);
    const after = planRoute(arrival, end, obstacles, 28);
    const total = pathLength(before) + cost + pathLength(after, arrival);
    if (total >= best) continue;
    best = total;
    option = { ...railGuide(rail, target), before, after, total };
  }
  return option;
}
function planScale(home) {
  return home ? 10 : 12;
}
function planPoint(plan, event, home) {
  const bounds = plan.getBoundingClientRect();
  const span = plan.width / planScale(home);
  return [
    span * ((event.clientX - bounds.left) / bounds.width - .5),
    span * ((event.clientY - bounds.top) / bounds.height - .5),
  ];
}
function selectShell(pin) {
  s.beachTrip.pin = pin;
  refreshShells();
  guidance = null;
}
function nearbyDetour() {
  const id = focus?.shell;
  return s.beachTrip && id >= 0 && id !== beachGoal[4] && shellModels[id]?.visible &&
    nearShell(id,P.x,P.y,P.z) ? shellModels[id].position : null;
}
function shellAction() {
  return nearbyDetour() ? "Cadrer" : (s.shells?.length || 0) < 2 ? "Suivant" : "Viser";
}
function nextShell() {
  const local = nearbyDetour();
  if (local) return centerCamera(local);
  const available = pickups.filter(p => shellModels[p.shell].visible);
  if (available.length < 2) return centerCamera();
  const current = Math.max(0, available.findIndex(p => p.shell === s.beachTrip.pin));
  selectShell(available[(current + 1) % available.length].shell);
  sound("pop");
  chooseRoute(null);
  hud();
}
function tripMap(inspected = -1, pin = null, back = book) {
  const home = world.visible;
  const canPin = home && s.step === 12 && !s.followTimi && !stageBoss && !riding &&
    s.coins.length < stars.length;
  const shells = s.beachTrip ? pickups.filter(p => shellModels[p.shell].visible) : [];
  const target = s.beachTrip ? shellDestination(pin ?? s.beachTrip.pin)
    : pin != null ? pinTarget(pin) : stageBoss
    ? [stageBoss.x, stageBoss.z, stageBoss.name]
    : objective();
  const path = target ? directions(target[0], target[1]) : [];
  const length = pathLength(path);
  const option = cableOption(target, length);
  // Une prévisualisation ne modifie ni le trajet en cours ni la sauvegarde.
  function confirmRoute(route) {
    if (s.beachTrip && pin != null) {
      selectShell(pin);
    } else if (pin != null) {
      s.pin = pin;
      optionalTarget = {pin, target};
    }
    chooseRoute(route);
  }
  const destination = target
    ? home
      ? zones[zoneIndex(...target)]
      : "Tahiti"
    : "";
  panel(
    home ? "Plan de la maison" : "Plan de Tahiti",
    '<canvas id="trip" width="640" height="640" role="img" aria-label="Plan orienté au nord"></canvas>' +
      '<div class="tripInfo"><b>' +
      (target ? target[2] : completeTitle) +
      "</b>" +
      (target
        ? "<p>" + destination + " · " + Math.ceil(length) + " m</p>"
        : "") +
      "<small>" +
      (home
        ? '<b id="roomName" aria-live="polite">Toucher une pièce · L1/R1</b><br>↑ N　'
        : "Nord en haut<br>") +
      "▲ Position" +
      (target ? "　<span>★ Destination</span>" : "") +
      "<br>" +
      (home
        ? target
          ? "● Bouton　◆ Gardien"
          : "Collection complète"
        : s.beachTrip ? "● Coquillage" + (shells.length > 1 ? " · L1/R1" : "") : "Palmiers et valises") +
      "</small></div>",
    [
      ["Retour", back],
      ...(target
        ? [[option ? "À pied" : "Me guider", () => confirmRoute(null)]]
        : []),
      ...(option ? [["Tyrolienne", () => confirmRoute(option)]] : []),
    ],
    back,
  );
  const mapPanel = $("panel");
  mapPanel.className = "tripMap";
  if (shells.length > 1) {
    const plan = $("trip");
    const current = Math.max(0, shells.findIndex(p => p.shell === (pin ?? s.beachTrip.pin)));
    cycleRoom = cyclePin = delta => {
      tripMap(-1, shells[(current + delta + shells.length) % shells.length].shell, back);
    };
    plan.onclick = e => {
      const [x,z] = planPoint(plan,e,home);
      let best = 8, selected = null;
      for (const {shell} of shells) {
        const [sx,sz] = shellSpots[shell];
        const d = Math.hypot(sx-x,sz-z);
        if (d < best) { best = d; selected = shell; }
      }
      if (selected != null) tripMap(-1, selected, back);
    };
  }
  if (home) {
    const plan = $("trip");
    function describeRoom(index) {
      inspected = index;
      const choices = [];
      stars.forEach(({visible, position}, id) => {
        if (visible && zoneIndex(position.x, position.z) === index) choices.push(id);
      });
      const remaining = choices.length;
      const label = $("roomName");
      label.textContent = zones[index] + " · " + remaining + " ●";
      if (canPin && remaining > 1 && choices.includes(pin)) {
        label.textContent += " · LT/RT";
        cyclePin = delta => {
          const next = (choices.indexOf(pin) + delta + remaining) % remaining;
          tripMap(index, choices[next], back);
        };
      }
      label.setAttribute("aria-label", zones[index] + ", " + remaining +
        (remaining === 1 ? " bouton restant" : " boutons restants"));
    }
    // Conserver l’identité de la cible utilisée par le détour en tyrolienne.
    if (inspected < 0 && canPin && s.pin != null) {
      pin = s.pin;
      inspected = zoneIndex(...target);
    }
    if (inspected >= 0) describeRoom(inspected);
    else if (canPin) $("roomName").textContent = "Choisir une pièce · L1/R1";
    function inspectRoom(index, x = P.x, z = P.z) {
      if (canPin) {
        let closest = null, best = Infinity;
        stars.forEach(({position}, id) => {
          if (s.coins.includes(id) || zoneIndex(position.x, position.z) !== index) return;
          const d = Math.hypot(position.x - x, position.z - z);
          if (d < best) {
            best = d;
            closest = id;
          }
        });
        return tripMap(index, closest, back);
      }
      describeRoom(index);
      drawPlan(home, target, path, option, mapPanel.dataset.preview === "cable", index);
    }
    plan.onclick = e => {
      const [x,z] = planPoint(plan,e,home);
      if (Math.abs(x) <= 27 && Math.abs(z) <= 27) inspectRoom(zoneIndex(x, z), x, z);
    };
    cycleRoom = delta => {
      const from = inspected < 0 ? zoneIndex(P.x, P.z) : inspected;
      inspectRoom((from + delta + zones.length) % zones.length);
    };
  }
  if (option) {
    const actions = document.createElement("div");
    actions.className = "tripChoices";
    const buttons = mapPanel.querySelectorAll("button");
    const via = shortcut?.rail === option.rail && shortcut.target === target;
    function preview(index) {
      mapPanel.dataset.preview = index === 2 ? "cable" : "walk";
      const metres =
        index === 2 ? option.total - walkSpeed / railSpeed : length;
      mapPanel.querySelector(".tripInfo p").textContent =
        destination + " · " + Math.ceil(metres) + " m à pied";
      drawPlan(home, target, path, option, index === 2, inspected);
    }
    for (const i of [1, 2]) {
      const estimate =
        ((i === 1 ? length : option.total) / walkSpeed)
          .toFixed(1)
          .replace(".", ",") + " s";
      const button = buttons[i];
      button.setAttribute("aria-label", button.textContent);
      button.dataset.duration = "≈ " + estimate;
      button.setAttribute(
        "aria-description",
        "Durée estimée en marchant " + estimate,
      );
      button.onfocus = () => preview(i);
      button.onpointerenter = (e) => {
        if (e.pointerType === "mouse") preview(i);
      };
    }
    buttons[0].onfocus = () => preview(via ? 2 : 1);
    actions.append(buttons[1], buttons[2]);
    mapPanel.append(actions);
    preview(via ? 2 : 1);
  } else {
    delete mapPanel.dataset.preview;
    drawPlan(home, target, path, null, false, inspected);
  }
  // Les points du plan sont trop petits pour les viser tous au pouce.
  if (cyclePin) {
    const back = mapPanel.querySelector("button");
    const row = document.createElement("div");
    row.className = "tripBrowse";
    const next = document.createElement("button");
    next.id = "nextPin";
    next.textContent = "Suivant ›";
    next.setAttribute("aria-label", home ? "Bouton suivant dans la pièce" : "Coquillage suivant");
    next.onclick = () => {
      audioStart();
      sound("pop");
      cyclePin(1);
      if (lastPad) $("nextPin")?.focus();
    };
    back.replaceWith(row);
    row.append(back, next);
  }
}
function drawPlan(home, target, path, option, via, inspected = -1) {
  const ctx = $("trip").getContext("2d");
  ctx.resetTransform();
  ctx.clearRect(0, 0, 640, 640);
  ctx.translate(320, 320);
  const scale = planScale(home);
  ctx.scale(scale, scale);
  function rect(x, z, w, h, c, r = 0.6) {
    ctx.fillStyle = c;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, z, w, h, r);
    else ctx.rect(x, z, w, h);
    ctx.fill();
  }
  function disk(x, z, r, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, z, r, 0, tau);
    ctx.fill();
  }
  function line(points, color, width) {
    ctx.beginPath();
    ctx.lineJoin = ctx.lineCap = "round";
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    points.forEach(({ x, z }, i) => (i ? ctx.lineTo(x, z) : ctx.moveTo(x, z)));
    ctx.stroke();
  }
  rect(-32, -32, 64, 64, home ? "#463254" : "#248a9b", 3);
  if (home) {
    // Éviter canapés, piles de linge et stations de tyrolienne sur le plan.
    const offsets = [
      [-5, -5], [0, 5], [5, -2],
      [5, 4], [-5, -5], [5, -5],
      [-4, -5], [0, 5], [-1, -5],
    ];
    for (let i = 0; i < 9; i++) {
      const x = ((i % 3) - 1) * 18,
        z = (Math.floor(i / 3) - 1) * 18;
      rect(
        x - 8.8,
        z - 8.8,
        17.6,
        17.6,
        i === zoneIndex(P.x, P.z) ? "#ffdea1" : "#f1dfc8",
        1.5,
      );
      rect(x - 8.5, z - 8.5, 17, 17, rugColors[i] + "52", 1.3);
      if (i === inspected) {
        ctx.lineWidth = .85;
        ctx.strokeStyle = "#14635e";
        ctx.stroke();
      }
      const [dx, dz] = offsets[i];
      ctx.drawImage(
        badges.map.image,
        128 * (i % 3),
        128 * Math.floor(i / 3),
        128,
        128,
        x + dx - 3,
        z + dz - 3,
        6,
        6,
      );
    }
    for (const w of twinWalls)
      rect(w.left, w.top, w.right - w.left, w.bottom - w.top, "#8c6e74");
  } else {
    rect(-24, -24, 48, 48, "#91e1d5", 8);
    rect(-23, -23, 46, 46, "#ffdc9e", 7);
    for (const [x, z] of beachPalms) {
      for (let i = 0; i < 5; i++)
        disk(
          x + 0.7 * Math.sin((i * tau) / 5),
          z + 0.7 * Math.cos((i * tau) / 5),
          0.74,
          "#287661",
        );
      disk(x, z, 0.51, "#96d980");
    }
    if (s.beachTrip) shellSpots.forEach(([x,z],i) => {
      if (s.shells?.includes(i)) return;
      disk(x,z,1.35,"#872455");
      disk(x,z,.77,"#fff7ea");
    });
    for (const id of [9, 10]) {
      const { x, z } = actors[id].position;
      rect(x - 1.45, z - 1.1, 2.9, 2.2, "#9e492d");
      rect(x - 0.25, z - 1.1, 0.5, 2.2, "#ffe58f");
    }
  }
  for (const f of floor)
    if (f.p.visible) rect(f.x - f.w, f.z - f.d, 2 * f.w, 2 * f.d, "#b4a6ba");
  if (home) {
    for (const rail of cables) {
      const { x, z, u, v } = rail;
      const selected = option && (option.rail.x === x || option.rail.x === u);
      const color = selected ? "#01675b" : "#488488";
      ctx.setLineDash([1.3, 0.7]);
      line([rail, { x: u, z: v }], color, selected ? 0.72 : 0.42);
      ctx.setLineDash([]);
      for (const [cx, cz] of [
        [x, z],
        [u, v],
      ]) {
        disk(cx, cz, 1.2, color);
        disk(cx, cz, 0.66, "#97ffe4");
      }
    }
    for (const a of stars)
      if (a.visible) {
        const { x, z } = a.position;
        disk(x, z, 1.06, "#825218");
        disk(x, z, 0.74, "#ffce32");
      }
    for (const f of foes)
      if (f.a.visible) {
        ctx.save();
        ctx.translate(f.x, f.z);
        ctx.rotate(pi / 4);
        rect(-1.2, -1.2, 2.4, 2.4, "#7c255e", 0.1);
        ctx.restore();
      }
  }
  if (target) {
    if (via) {
      const { rail, before, after } = option;
      const arrival = { x: rail.u, z: rail.v };
      for (const leg of [
        [P, ...before],
        [arrival, ...after],
      ]) {
        line(leg, "#fffaf0", 1.45);
        line(leg, "#01675b", 0.78);
      }
      line([rail, arrival], "#fffaf0", 1.35);
      ctx.setLineDash([1.5, 0.7]);
      line([rail, arrival], "#01675b", 0.92);
      ctx.setLineDash([]);
      for (const point of [rail, arrival]) {
        disk(point.x, point.z, 1.42, "#01675b");
        disk(point.x, point.z, 0.78, "#97ffe4");
      }
    } else {
      line([P, ...path], "#fffaf0", 1.45);
      line([P, ...path], "#ce1859", 0.78);
    }
    const [x, z] = target;
    disk(x, z, 2.52, "#bd174b");
    ctx.fillStyle = "#fff7d8";
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const radius = i % 2 ? 0.89 : 2.06;
      ctx.lineTo(
        x + Math.sin((i * pi) / 5) * radius,
        z - Math.cos((i * pi) / 5) * radius,
      );
    }
    ctx.fill();
  }
  ctx.translate(P.x, P.z);
  ctx.rotate(-angle);
  ctx.fillStyle = "#212045";
  ctx.strokeStyle = "#fffefa";
  ctx.lineWidth = 0.45;
  ctx.beginPath();
  ctx.moveTo(0, -2.55);
  ctx.lineTo(1.72, 1.74);
  ctx.lineTo(0, 1.15);
  ctx.lineTo(-1.72, 1.74);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}
let notebookColumn = 0;
function book() {
  notebookColumn = 0;
  if (duel) return pause();
  if (mode === "play") saveCheckpoint();
  if (s.beachTrip) return beachBook();
  const target = objective();
  const destination = target ? zoneIndex(target[0], target[1]) : -1;
  const current = zoneIndex(P.x, P.z);
  let cells = zones
    .map(
      (z, i) =>
        '<div style="padding:.45em;background:' +
        (current === i ? "#ffd6ae" : "#eadfc9") +
        '">' +
        z +
        (current === i ? " ●" : "") +
        (destination === i ? " ★" : "") +
        "</div>",
    )
    .join("");
  panel(
    "Carnet d’enquête",
    '<section class="caseSummary"><p>' +
      (target?.[2] ?? completeTitle) +
      "</p>" +
      (world.visible
        ? '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:3px;font-size:.81em">' +
          cells +
          "</div><small>● Position　 ★ Objectif　 •　 Nord en haut</small>" +
          '<small class="shortRoute">' +
          zones[current] +
          (destination >= 0 && destination !== current
            ? " → " + zones[destination]
            : "") +
          "</small>"
        : "<p>Île de Tahiti • Suis le fil rose.</p>") +
      '<p class="totals">✦ ' +
      s.coins.length +
      "/24 boutons　 •　" +
      s.won.length +
      "/5 gardiens</p><p>" +
      [
        "",
        "Témoin identifié",
        "Témoignage du tee-shirt",
        "Fil rose bonbon",
        "Défi du Kraken",
        "Mémoire du tambour",
        "Bernadette innocentée",
        "Valise jaune",
        "Étiquette PPT",
        "Berte retrouvée",
        "Billet retour",
        "De retour au placard",
        "Jumelles réunies",
      ][s.step] +
      '</p><small aria-live="polite">' +
      (s.side
        ? "Collection de José obtenue"
        : "José attend six boutons au centre de la maison.") +
      "</small></section>",
    [
      ["Retour", play],
      ["Mes indices · " + s.step, () => readNotes()],
      ["Voir le plan", () => tripMap()],
      ...(s.pin != null ? [["Retirer le repère", () => {
        delete s.pin;
        optionalTarget = null;
        chooseRoute(null);
      }]] : []),
      ["Pouvoirs", skills],
      ...(s.step === 12 && !riding && !drum && !stageBoss
        ? [
            [
              "Défis de Téléplacard · " + (s.medals?.length || 0) + "/5",
              rematches,
            ],
          ]
        : []),
      ...((s.timi || s.coldWash) ? [[s.timi ? "Le petit mot de Timi" : "L’étiquette de Timi", timiNote]] : []),
      ...(s.side || s.medals?.length === 5
        ? [
            [
              "Changer de tenue",
              () => {
                s.costume = s.side
                  ? (s.costume + 1) % (s.medals?.length === 5 ? 5 : 4)
                  : s.costume === 4
                    ? 0
                    : 4;
                costume();
                saveCheckpoint();
                sound("magic", 0, 0.42);
                const note = $("panel").querySelector(
                  ".caseSummary small:last-child",
                );
                note.textContent =
                  (world.visible ? "Tenue de Micheline · " : "Au retour · ") +
                  outfitNames[s.costume];
              },
            ],
          ]
        : []),
      ...(s.step === 12
        ? [
            ["Épilogue", ending],
            ["En direct sur Téléplacard", () => teleplacard(book)],
          ]
        : []),
    ],
    play,
  );
  $("panel").className =
    $("panel").querySelectorAll("button").length > 4
      ? "casebook expanded"
      : "casebook";
}
// Horloge indépendante du combat. Chaque démonstration reprend la trajectoire
// du gardien et ralentit toute la scène, y compris le geste de Micheline.
function lessonMotion(id, phase) {
  const specs = volley(id, phase);
  const first = specs[0];
  const loop = id === 4 ? (-2 * first.angle) / first.curve : 0;
  const distance = id === 4 ? trajectoryDistance(first, loop) : 4;
  const contact =
    id === 4 ? loop : (distance - (id === 0 ? waveStart : 0)) / first.speed;
  const block = id === 1 || id === 4;
  const arrival = block ? contact - 0.68 / first.speed : contact;
  return { specs, distance, contact, arrival, block };
}
function trajectoryDistance(spec, t) {
  const point = new V();
  trajectory(point, { x: 0, z: 0 }, spec.angle, spec, t);
  return Math.hypot(point.x, point.z);
}
let lesson, lessonSet;
function guardianHelp(f) {
  return ["Conseil de Timi", () => showLesson(f)];
}
function showLesson(f, afterLoss = null, resumeSaved = null) {
  const rematch = afterLoss === "duel";
  const singleHeart = rematch || !!duel;
  // Après une défaite, la revanche repart de la première salve.
  const turn = resumeSaved ? s.fight.phase : afterLoss ? 0 : f.turn;
  const phase = f.id >= 2 && turn % 2 ? 1 : 0;
  const canHeal = !singleHeart && (resumeSaved ? s.fight.hearts : afterLoss ? 5 : health) < 5;
  const sidestep = f.id === 2 && !phase;
  let tip = !canHeal && f.id === 3 ? duelDodge : guardians[f.id].tip;
  if (sidestep) tip = "Trois mites ! Dès le départ du tir, décale-toi entre la mite du milieu et celle de gauche.";
  if (f.id === 2 && phase) tip = "Quatre mites ! Recule au centre. Si ton bouclier se recharge, attrape la bobine bleue pour le récupérer.";
  if (f.id === 4) tip = (phase ? "Grandes boucles. " : "Petites boucles. ") + tip;
  // Une reprise doit réinstaller le combat avant de rendre la main.
  // play() seul laisserait les valeurs d’initialisation du gardien.
  const back = resumeSaved ? () => resumeEncounter(f, true)
    : afterLoss ? () => lossPanel(f, rematch) : pause;
  panel(
    f.name,
    "<p>" +
      tip +
      "</p>" +
      "<p>À portée, maintiens Frappe ou RT pour riposter.</p>" +
      "<p class='scrubTip'>Touche la scène ou presse Y pour figer le geste. Glisse ou utilise L1 et R1 pour le revoir.</p>",
    [
      [afterLoss || resumeSaved ? "Retour" : "Retour à la pause", back],
      rematch ? ["Réessayer", () => startDuel(f)]
        : afterLoss ? ["Retenter", () => retryGuardian(f)] : ["Reprendre", resumeSaved ?? play],
    ],
    back,
  );
  $("overlay").classList.add("lesson");
  const card = $("panel");
  card.className = "lessonCard";
  lessonSet ??= makeLessonSet();
  const toggle = document.createElement("button");
  toggle.className = "demoButton";
  toggle.onclick = () => {
    lesson.still = !lesson.still;
    lessonButton();
  };
  card.append(toggle);
  const { players, targets, room } = lessonSet;
  if (lessonSet.demo) room.remove(lessonSet.demo);
  const demo = (players[f.id] ??= f.a.clone());
  demo.visible = true;
  room.add(demo);
  lessonSet.demo = demo;
  const motion = lessonMotion(f.id, phase);
  for (const target of targets) if (target) target.visible = false;
  // Les deux éventails ont un nombre différent de modèles en cache.
  const slot = sidestep ? guardians.length : f.id;
  let shots = targets[slot];
  if (!shots) {
    shots = targets[slot] = group(room);
    if (!f.id) ring(shots, 0x77ffff, 0, 0.18, 0, 1, 0.023).rotation.x = pi / 2;
    else
      for (const spec of motion.specs) shots.add(projectileShape(f.id).clone());
  }
  shots.visible = true;
  const still = reducedMotion.matches;
  const result = [
    "Frappe +1",
    "Tuyau bouché",
    sidestep ? "Évitée !" : "Bouclier prêt",
    canHeal ? "Soin +1" : "Esquivé !",
    "Double renvoi",
  ][f.id];
  cycleRoom = (delta) => {
    studioPress = null;
    seekLesson(lesson.t + delta * 0.1);
  };
  // Arrêt juste avant le contact, ou pendant le déplacement entre les mites.
  const keyTime = .88 + (f.id === 2 ? .32 : motion.arrival - .15);
  lesson = {
    id: f.id,
    a: demo,
    result,
    sidestep,
    duration: motion.contact + 1.95,
    keyTime,
    t: still ? keyTime : 0,
    ...motion,
    shots,
    card,
    toggle,
    still,
  };
  $("overlay").style.setProperty("--demo-key", (100 * keyTime / lesson.duration) + "%");
  lessonButton();
  drawLesson(0);
}
function seekLesson(t) {
  lesson.t = clamp(t, 0, lesson.duration - 0.001);
  lesson.dirty = true;
  if (!lesson.still) {
    lesson.still = true;
    lessonButton();
  }
}
function lessonButton() {
  const { toggle, still } = lesson;
  toggle.textContent = still ? "Lire la démo" : "Figer la démo";
  toggle.setAttribute(
    "aria-label",
    still ? "Lire la démonstration" : "Suspendre la démonstration",
  );
}
function makeLessonSet() {
  const room = new T.Scene();
  room.background = new T.Color(0x272040);
  room.add(new T.HemisphereLight(0xffefd5, 0xceb0fa, 1.9));
  const key = new T.DirectionalLight(0xffeed9, 2);
  key.position.set(-4, 8, 5);
  const rim = new T.DirectionalLight(0xffba91, 3);
  rim.position.set(1, 4, -5);
  room.add(key, rim);
  // Métier à broder, toile et points de bâti.
  const board = group(room);
  mesh(
    board,
    new T.CylinderGeometry(4.25, 4.25, 0.34, 64),
    "#257079",
    0,
    -0.17,
    0,
  );
  for (const y of [-0.34, 0])
    ring(board, 0xcf8059, 0, y, 0, 4.28, 0.12).rotation.x = pi / 2;
  ring(board, gold, 0, -0.16, 0, 4.32, 0.06).rotation.x = pi / 2;
  for (let i = 0; i < 48; i++) {
    const a = (tau * i) / 48;
    box(
      board,
      cream,
      3.96 * Math.sin(a),
      0.02,
      3.96 * Math.cos(a),
      0.24,
      0.035,
      0.057,
      0.015,
    ).rotation.y = a;
  }
  for (const x of [-0.34, 0.34])
    box(board, gold, x, 0.06, -4.3, 0.3, 0.5, 0.45);
  box(board, cream, 0, 0.14, -4.3, 1.4, 0.13, 0.16);
  batch(board);
  const eye = new T.OrthographicCamera(-5, 5, 5, -5, 0.1, 70);
  eye.position.set(0, 10, 14);
  eye.lookAt(0, 0.42, 0);
  const player = sock(room, "#ff5287", true);
  const barrier = shield.clone();
  const marker = ring(room, 0x8effff, 0, 0.06, 0, 0.75, 0.06);
  marker.rotation.x = pi / 2;
  const spool = makeSilk(room);
  const shades = [shadow.clone(), shadow.clone()];
  for (const shade of shades) shade.visible = true;
  shades[0].scale.set(3.2, 1, 2.7);
  shades[1].scale.set(1.65, 1, 1.65);
  room.add(...shades, barrier);
  return {
    room,
    eye,
    player,
    marker,
    barrier,
    shades,
    spool,
    players: [],
    targets: [],
  };
}
function drawLesson(dt) {
  const l = lesson,
    { id, a, specs, shots, arrival, contact, block, distance } = l;
  const { room, eye, player, marker, barrier, shades, spool } = lessonSet;
  if (
    l.still &&
    !l.dirty &&
    l.w === innerWidth &&
    l.h === innerHeight &&
    l.pad === lastPad
  )
    return;
  l.dirty = false;
  l.pad = lastPad;
  if (l.w !== innerWidth || l.h !== innerHeight) {
    l.w = innerWidth;
    l.h = innerHeight;
    const rect = l.card.getBoundingClientRect();
    const stacked = innerHeight >= innerWidth;
    const w = stacked ? innerWidth : rect.left;
    const h = stacked ? rect.top : innerHeight;
    l.span = w;
    l.depth = h;
    const scale = Math.max(9.65 / w, 7.65 / Math.max(80, h - 86));
    $("overlay").style.setProperty("--board-x", w / 2 + "px");
    $("overlay").style.setProperty("--board-h", h + "px");
    eye.left = (-w * scale) / 2;
    eye.right = eye.left + innerWidth * scale;
    eye.top = (h * scale) / 2;
    eye.bottom = eye.top - innerHeight * scale;
    eye.updateProjectionMatrix();
  }
  if (!l.still) {
    const previous = l.t;
    l.t = (l.t + dt * 0.53) % l.duration;
    // Une seule invitation sonore, même si la scène tourne en boucle.
    // La recherche manuelle et les arrêts sur image restent silencieux.
    if (!l.heard && previous < l.keyTime && l.t >= l.keyTime) {
      l.heard = true;
      sound("beacon", 0, .32);
    }
  }
  $("overlay").style.setProperty("--demo-time", String(l.t / l.duration));
  const t = l.t - 0.88;
  const cue =
    t < (id === 2 ? 0 : arrival - 0.45)
      ? "Observe…"
      : t > arrival + 0.18
        ? l.result
        : id === 2
          ? l.sidestep ? "Décale-toi !" : "Au centre !"
          : id === 0
            ? lastPad
              ? "A · Saute !"
              : "Saute !"
            : id === 3
              ? lastPad
                ? "B · Élan !"
                : "Élan !"
              : lastPad
                ? "LT · Bouclier !"
                : "Bouclier !";
  if (l.cue !== cue) {
    l.cue = cue;
    $("overlay").dataset.cue = cue;
  }
  const heading = 1.04,
    dx = Math.sin(heading),
    dz = Math.cos(heading);
  const x = -distance * 0.5 * dx,
    z = -distance * 0.5 * dz;
  a.position.set(x, 0, z);
  a.rotation.set(0, 0.58, 0);
  const charge = clamp(1 + t / 0.75, 0, 1);
  guardianPose(l, t < 0 ? charge : 0, t < 0 ? Infinity : t);
  const squash = t < 0 ? charge : Math.max(0, 1 - t / 0.18);
  a.scale.set(1 + squash * 0.09, 1 - squash * 0.2, 1 + squash * 0.09);
  const jump = clamp(t - contact + 0.4, 0, 0.8);
  // Traverser le rayon pendant les 210 ms de poussée, puis rester
  // hors de son axe quand la protection s’arrête.
  let dodge = 0, retreat = 0;
  const dashing = id === 3 && Math.abs(t - contact) < .105;
  if (id === 3) {
    // La salve impaire est décalée d’un demi-secteur. Traverser le
    // rayon de gauche à angle droit, en visant son point à quatre mètres.
    const tilt = specs[0].angle;
    const side = Math.sin(tilt), forward = Math.cos(tilt);
    const stride = dashSpeed * clamp(t - contact, -.105, .105);
    const ready = T.MathUtils.smoothstep(t, 0, .52);
    dodge = ready * (distance * side + stride * forward);
    retreat = ready * (distance * (1 - forward) + stride * side);
  } else if (id === 2) {
    if (l.sidestep) dodge = 1.1 * T.MathUtils.smoothstep(t, 0, .42);
    else retreat = 1.2 * (1 - T.MathUtils.smoothstep(t, 0, .52));
  }
  player.position.set(
    -x - dodge * dz - retreat * dx,
    id === 0 ? 10.5 * jump * (0.8 - jump) : 0,
    -z + dodge * dx - retreat * dz,
  );
  player.rotation.y = -1.1;
  player.rotation.z =
    dashing ? 0.34 : 0.04 * Math.cos(l.t * 7);
  player.userData.arms[0].rotation.z = -0.22 - 0.13 * Math.sin(l.t * 5);
  shades[0].position.set(x, 0.035, z);
  shades[1].position.set(player.position.x, 0.035, player.position.z);
  marker.position.set(-x, 0.055, -z);
  marker.visible =
    (id === 4 && t < arrival) || (id === 0 && t > arrival + 0.18);
  barrier.visible = block && t > arrival - 0.34 && t < arrival + 0.59;
  barrier.position.set(-x, 0.94, -z);
  barrier.scale.setScalar(1.25);
  const elapsed = block && t > arrival ? arrival - (t - arrival) * 1.6 : t;
  shots.visible = elapsed >= 0 && elapsed <= contact + 0.48;
  if (id === 0) {
    shots.position.set(x, 0, z);
    const size = waveStart + Math.max(t, 0) * specs[0].speed;
    shots.scale.set(size, 1, size);
  } else if (shots.visible) {
    for (let i = 0; i < specs.length; i++) {
      const p = shots.children[i],
        spec = specs[i];
      trajectory(p.position, a.position, heading + spec.angle, spec, elapsed);
      p.position.y = 0.84;
      p.quaternion.copy(eye.quaternion);
      p.rotateZ(elapsed * 6);
      p.visible = Math.hypot(p.position.x, p.position.z) < 4.5;
    }
  }
  spool.visible = id === 2 && !l.sidestep && t > 0 && t < contact;
  if (spool.visible) {
    trajectory(spool.position, a.position, heading, specs[0], t);
    spool.position.y = 0.84;
    spool.quaternion.copy(eye.quaternion);
    spool.rotateZ(4 * t);
  }
  r.render(room, eye);
}
// Réafficher uniquement le bilan, sans rejouer la victoire ni modifier la position.
function challengeResult(title, body, actions, back = play) {
  const warning = saveWarning();
  const retry = () => {
    save();
    challengeResult(title, body, actions, back);
  };
  panel(
    title,
    body + warning,
    warning && !saveStatus.conflict
      ? [["Réessayer la sauvegarde", retry], ...actions]
      : actions,
    back,
  );
}
function saveWarning() {
  if (saveStatus.conflict)
    return "<p role='alert' data-save-warning>Partie modifiée ailleurs. Résultat non enregistré.</p>";
  return !saveStatus.progress
    ? "<p role='alert' data-save-warning>Progression non enregistrée. Vérifie l’espace disponible avant de quitter.</p>"
    : loadReport.pendingBackup
      ? "<p role='alert' data-save-warning>Partie enregistrée. Copie de secours non actualisée.</p>"
      : !saveStatus.settings
        ? "<p role='alert' data-save-warning>Partie enregistrée. Réglages non enregistrés.</p>"
        : "";
}
// Même sortie depuis une reprise et depuis le combat en cours.
function resetToCloset() {
  delete s.fight;
  delete s.flight;
  delete s.view;
  s.pos = [0, 0.05, 19];
  resetActions();
  cameraTurn = null;
  focus = null;
  place();
  hero.rotation.y = pi;
  saveCheckpoint();
}
function retreatToCloset() {
  resetToCloset();
  if (saveStatus.conflict) return saveConflict();
  if (saveWarning())
    return challengeResult("Retour au placard",
      "<p>Micheline reprend son souffle. Tes cinq cœurs sont de retour.</p>",
      [["Continuer", play]]);
  play();
  hud();
}
function confirmRetreat() {
  panel(
    "Retour au placard ?",
    "<p>Toi et le gardien récupérerez tous vos cœurs. Tu gardes les indices et les boutons trouvés.</p>",
    [["Annuler", pause], ["Confirmer le repli", retreatToCloset]],
    pause,
  );
}
function resumeDrum() {
  drum.ready = 1.5;
  play();
}
function pause() {
  if (drum) drum.jumpQueued = false;
  if (duel || drum?.race) retryPendingSave();
  const recovery = saveWarning() && !saveStatus.conflict
    ? [["Réessayer la sauvegarde", retryPendingSave]]
    : [];
  if (duel)
    return panel(
      "Pause",
      "<p>Défi · " + foes[duel.id].name + "</p>" + saveWarning(),
      [
        ["Reprendre", play],
        ["Quitter le défi", () => endDuel("quit")],
        guardianHelp(foes[duel.id]),
        ...recovery,
      ],
      play,
    );
  if (drum?.race) {
    const resume = resumeDrum;
    const drill = drum.race.drill;
    return panel(
      "Pause",
      (drill ? "<p>"+(drill.slow?"Ralenti":"Essai")+" · Anneau "+(drill.gate.i+1)+" sur 12</p>" :
        "<p>Sprint de Berte · " + drum.race.score + " anneaux sur 12</p>") + ringPreview(drum) + saveWarning(),
      [
        ["Reprendre", resume],
        [
          drill ? "Quitter l’essai" : "Quitter le sprint",
          () => {
            leaveDrum();
            if (drill) return drill.again();
            play();
            hud();
          },
        ],
        ...recovery,
      ],
      resume,
    );
  }
  if (drum) {
    saveCheckpoint();
    if (saveStatus.conflict) return saveConflict(resumeDrum);
    const warning = saveWarning();
    const resume = resumeDrum;
    return panel(
      "Pause",
      "<p>Essorage · " + s.spin.passed + " / 12</p>" + ringPreview(drum) + warning,
      [
        ["Reprendre", resume],
        ["Explorer la maison",parkSpin],
        ...(warning ? [["Réessayer la sauvegarde", pause]] : []),
      ],
      resume,
    );
  }
  if (mode === "play") {
    saveCheckpoint();
  }
  if (saveStatus.conflict) return saveConflict();
  panel(
    "Pause",
    "<p>" + (objective()?.[2] ?? completeTitle) + "</p>" + saveWarning(),
    [
      ["Reprendre", play],
      ...(stageBoss ? [guardianHelp(stageBoss), ["Se replier au placard", confirmRetreat]] : []),
      ...(!saveStatus.progress ||
      !saveStatus.settings ||
      loadReport.pendingBackup
        ? [
            [
              "Réessayer la sauvegarde",
              () => {
                saveCheckpoint();
                pause();
              },
            ],
          ]
        : []),
      ["Carnet", book],
      ["Commandes", help],
      ["Réglages", options],
      ["Accueil", returnHome],
      [
        "Recommencer",
        () =>
          panel(
            "Nouvelle partie",
            "<p>Effacer la progression de cette partie ?</p>",
            [
              ["Annuler", pause],
              [
                "Effacer",
                () => {
                  try {
                    // Ne pas rétablir la partie sur pagehide après un effacement.
                    pendingCheckpoint = null;
                    if (!eraseGame(storage, loadReport)) return saveConflict();
                    location.reload();
                  } catch {
                    panel(
                      "Effacement impossible",
                      "<p>Le stockage est indisponible.</p>",
                      [["Retour", pause]],
                      pause,
                    );
                  }
                },
              ],
            ],
            pause,
          ),
      ],
    ],
    play,
  );
}
function back() {
  if (r) pause();
  else {
    mode = "home";
    ui();
  }
}
const actions = {
  jump: "Saut",
  use: "Interaction",
  hit: "Frappe",
  spell: "Bouclier",
  dash: "Esquive",
  book: "Carnet",
  center: "Recentrer",
};
function keyLabel(action) {
  const code = cfg.keys[action] || defaults[action];
  if (code === "Space") return "Espace";
  if (code === "ControlLeft") return "Ctrl gauche";
  if (code === "ControlRight") return "Ctrl droit";
  return code.replace(/^Key([A-Z])$/, "$1").replace(/^Digit([0-9])$/, "$1");
}
function finishRemap() {
  const index = Object.keys(actions).indexOf(remap);
  remap = null;
  help();
  // La première commande vient juste après le bouton Retour.
  if (index >= 0) $("panel").querySelectorAll("button")[index + 1]?.focus();
}
function help() {
  panel(
    "Commandes",
    "<p>Déplacement • ZQSD, WASD, flèches, stick gauche ou croix directionnelle<br>Caméra • Glisser ou stick droit<br>L1 / R1 • Tourner de 45°, changer de piste ou feuilleter les indices<br>Recentrer • Touche la flèche ou le gardien affiché en haut, ou appuie sur R3<br>Course • Maj, L3 ou bord du joystick tactile　 Pause • Échap ou Menu</p><p>Double saut • A / ✕　 Parler • X / □<br>Frappe • clic / RT (maintiens RT ou Frappe pour enchaîner)　 Bouclier • clic droit / LT<br>Esquive • B / ○　 Carnet • Y / △</p><small>Choisis une commande pour la réattribuer au clavier. Interaction valide aussi les choix du menu, sauf avec Tab.</small><br>",
    [
      ["Retour", back],
      ...Object.entries(actions).map(([k, v]) => [
        v + " · " + keyLabel(k),
        () => {
          remap = k;
          $("panel").innerHTML =
            "<p>Appuie sur une touche pour « " +
            v +
            ' » ou sur Échap pour annuler.</p><button id="cancel">Annuler</button>';
          $("cancel").onclick = menuBack = finishRemap;
          $("cancel").focus();
        },
      ]),
      [
        "Par défaut",
        () => {
          cfg.keys = {};
          persistSettings("keys");
          help();
        },
      ],
    ],
    back,
  );
}
function comfort() {
  const close = () => {
    if (!saveStatus.settings) persistSettings();
    options();
    if (lastPad) $("panel").querySelector(".settingsActions button:last-child").focus();
  };
  const controls = [
    ["invertTouch", "Caméra tactile", "Axe Y normal", "Axe Y inversé"],
    ["invertStick", "Stick droit", "Axe Y normal", "Axe Y inversé"],
    ["reduceMotion", "Animations", "Selon le système", "Réduites"],
    ["stickRight", "Joystick tactile", "À gauche", "À droite"],
  ];
  const refresh = () => {
    $("comfortNotice").textContent = !saveStatus.settings
      ? "Réglages non enregistrés. Vérifie le stockage."
      : reducedMotion.matches ? "Démos en pause et clignotements réduits."
      : "L’axe Y règle les mouvements verticaux.";
  };
  panel(
    "Confort",
    '<small id="comfortNotice" role="status"></small>',
    [
      ...controls.map(([field, label]) => [label, () => {
        cfg[field] = !cfg[field];
        if (field === "stickRight") applyTouchLayout();
        persistSettings(field);
        update();
      }]),
      ["Retour", close],
    ],
    close,
  );
  const card = $("panel");
  card.className = "comfort";
  const buttons = card.querySelectorAll("button");
  function update() {
    controls.forEach(([field, label, off, on], i) => {
      const button = buttons[i];
      button.dataset.field = field;
      button.setAttribute("aria-pressed", String(cfg[field]));
      button.innerHTML = label + "<strong>" + (cfg[field] ? on : off) + "</strong>";
    });
    refresh();
  }
  voiceNotice = refresh;
  update();
}
function options() {
  const closeSettings = () => {
    if (!saveStatus.settings) persistSettings();
    back();
  };
  panel(
    "Réglages",
    '<div class="settings">' +
      Object.entries({
        theme: "Musique",
        ambient: "Ambiances",
        fx: "Effets sonores",
        voice: "Lecture vocale",
        speed: "Sensibilité",
      })
        .map(
          ([k, v]) =>
            '<label for="' +
            k +
            '"><span>' +
            v +
            '</span><output aria-hidden="true" for="' +
            k +
            '">' +
            cfg[k] +
            " %</output>" +
            '<input type="range" min="0" max="100" value="' +
            cfg[k] +
            '" id="' +
            k +
            '"></label>',
        )
        .join("") +
      '</div><small role="status" id="settingsNotice"></small><br>',
    [["Retour", closeSettings], ["Confort", comfort]],
    closeSettings,
  );
  $("panel").className = "controls";
  const actions = document.createElement("div");
  actions.className = "settingsActions";
  actions.append(...$("panel").querySelectorAll("button"));
  $("panel").append(actions);
  const syncNotice = () => {
    const notice = $("settingsNotice");
    const message = !saveStatus.settings
      ? "Réglages non enregistrés. Vérifie le stockage."
      : !cfg.voice
        ? "La lecture vocale nécessite une voix française hors ligne."
        : narrator.available
          ? "Une voix française hors ligne est disponible."
          : "Aucune voix française hors ligne détectée.";
    if (notice.textContent !== message) notice.textContent = message;
  };
  voiceNotice = syncNotice;
  syncNotice();
  $("panel")
    .querySelectorAll("input")
    .forEach((el) => {
      el.style.setProperty("--fill", el.value + "%");
      el.oninput = () => {
        el.style.setProperty("--fill", el.value + "%");
        cfg[el.id] = +el.value;
        el.previousElementSibling.value = el.value + " %";
        persistSettings(el.id);
        syncNotice();
        if (el.id === "voice") {
          clearTimeout(voiceSample);
          narrator.clear();
          if (cfg.voice)
            voiceSample = setTimeout(() => {
              if (sleeping || document.hidden || !el.isConnected) return;
              syncNotice();
              narrator.read("Micheline", "Berte, tu m’entends ?", cfg.voice);
            }, 350);
        }
      };
    });
}
for (let [id, cb] of Object.entries({
  start,
  help,
  options,
  pause,
  book,
  prompt: () => {
    if (mode === "play" && !riding) interact();
  },
}))
  $(id).onclick = e => {
    if (id === "prompt" && e.pointerType === "touch") takeTouch();
    audioStart();
    cb();
  };
let recharge = 3;
const shieldTime = () => Math.max(0, spell - recharge);
const touchActions = Object.fromEntries(
  Array.from(document.querySelectorAll("#mobile [data-a]"), (b) => [
    b.dataset.a,
    b,
  ]),
);
function actionMeter(key, remaining, duration, active = false) {
  const button = touchActions[key];
  const state = active ? "active" : remaining > 0 ? "charging" : "ready";
  if (button.dataset.state !== state) button.dataset.state = state;
  // Dix paliers suffisent pour une jauge de moins de 80 pixels.
  const progress =
    remaining <= 0
      ? ""
      : String(
          Math.round(
            10 * (active ? remaining / duration : 1 - remaining / duration),
          ) / 10,
        );
  if (button.style.getPropertyValue("--level") !== progress)
    button.style.setProperty("--level", progress);
}
function jumpFeedback(climb = "") {
  const button = touchActions.jump;
  if (button.hasAttribute("data-climb") !== !!climb)
    button.toggleAttribute("data-climb", !!climb);
  const caption = climb || (button.hasAttribute("data-wave") ? "Saute !" : "Saut");
  if (button.textContent !== caption) button.textContent = caption;
  const remaining = String(2 - jumps);
  if (button.dataset.jumps === remaining) return;
  button.dataset.jumps = remaining;
  button.setAttribute(
    "aria-description",
    ["Deux sauts disponibles", "Un saut disponible", "Attends l’atterrissage"][jumps],
  );
}
function touchFeedback(climb = "") {
  jumpFeedback(climb);
  const beach = !!s.beachTrip;
  const protection = shieldTime();
  const text = beach ? "Plan" : parryCueActive ? "Renvoie !" :
    protection > 0
      ? "Actif " + Math.ceil(protection) + " s"
      : spell > 0
        ? Math.ceil(spell) + " s"
        : "Bouclier";
  if (touchActions.spell.textContent !== text)
    touchActions.spell.textContent = text;
  actionMeter(
    "spell",
    protection || spell,
    protection ? 2 : recharge,
    protection > 0,
  );
  const protectedTime = Math.max(0, dash - 0.58);
  actionMeter(
    "dash",
    protectedTime || dash,
    protectedTime ? 0.32 : 0.58,
    protectedTime > 0,
  );
  actionMeter("hit", attack, 0.46);
  const hit = touchActions.hit;
  const action = beach ? shellAction() : "Frappe";
  if (hit.textContent !== action) hit.textContent = action;
  const reach = beach ? (action === "Cadrer" ? "frame" : action === "Viser" ? "aim" : "shell") : !stageBoss ? "free" :
    dist(stageBoss.x, stageBoss.z) >= meleeRange ? "far" :
    foamStrike ? "bonus" : "near";
  const buffered = attack > 0 && attack <= hitWindow &&
    (reach === "near" || reach === "bonus");
  if (hit.hasAttribute("data-chain") !== buffered)
    hit.toggleAttribute("data-chain", buffered);
  if (hit.dataset.reach !== reach) {
    hit.dataset.reach = reach;
    const hint = {
      frame: "Voir le coquillage proche sans changer de destination",
      aim: "Orienter la caméra vers le chemin",
      shell: "Guider Berte vers le coquillage suivant",
      far: "Approche-toi du gardien",
      near: "Gardien à portée",
      bonus: "À portée, un cœur de dégâts supplémentaire",
    }[reach];
    if (hint) hit.setAttribute("aria-description", hint);
    else hit.removeAttribute("aria-description");
  }
}
const hitWindow = .12;
function act(k, hitOffset = 0) {
  if (mode !== "play") return;
  if (k === "pause") return pause();
  if (k === "center") return centerCamera(nearbyDetour());
  if (riding) return;
  if (drum && k !== "jump") return;
  if (drum?.ready > 0) {
    // Tolérer un appui légèrement anticipé sans dépenser les deux sauts.
    if (drum.ready <= 0.15 && jumps < 2) drum.jumpQueued = true;
    return;
  }
  if (s.beachTrip && k === "hit") return nextShell();
  if (k === "map" || (s.beachTrip && k === "spell")) {
    if (duel || stageBoss) return book();
    saveCheckpoint();
    return tripMap(-1, null, play);
  }
  if (k === "book") book();
  if (k === "jump" && jumps === 2 && vy < 0) {
    // Un appui juste avant le contact ne donne jamais de troisième saut en vol.
    jumpBuffer = 0.12;
    return;
  }
  if (k === "jump" && jumps < 2) {
    jumpBuffer = 0;
    vy = s.power === 2 ? 10 : 8.6;
    if (!jumps) climbCuePlayed = false;
    jumps++;
    sound("leap", 0, 0.62);
  }
  if (k === "dash" && dash <= 0) {
    dashStopped = false;
    if (duel) duel.bump = false;
    dash = 0.9;
    inv = Math.max(inv, 0.32);
    if (stageBoss && !duel) saveCheckpoint();
    sound("swish");
  }
  if (k === "spell" && spell <= 0) {
    recharge = s.power === 1 ? 2 : 3;
    spell = recharge + 2;
    if (stageBoss && !duel) saveCheckpoint();
    sound("magic");
    burst(P);
  }
  if (k === "use") interact();
  if (k === "hit") {
    // Tolérer une pression brève en fin de recharge, seulement face au
    // gardien actuel. Une commande en attente ne survit pas à une pause.
    if (attack > 0) {
      if (attack <= hitWindow && stageBoss && dist(stageBoss.x, stageBoss.z) < meleeRange)
        held.nextHit = stageBoss;
      return;
    }
    held.nextHit = null;
    attack = .46 - hitOffset;
    sound("swish");
    let f = stageBoss;
    if (f && dist(f.x, f.z) < meleeRange) {
      hero.rotation.y = Math.atan2(f.x - P.x, f.z - P.z);
      f.hp -= (s.power === 3 ? 2 : 1) + (foamStrike ? 1 : 0);
      foamStrike = false;
      burst(f.a.position);
      vibrate();
      if (f.hp <= 0) {
        if (duel) return endDuel("win");
        f.a.visible = false;
        clearAttacks();
        s.won.push(f.id);
        s.victory=f.id;
        stageBoss = null;
        health = 5;
        saveCheckpoint();
        sound("magic");
        victoryLine(f);
      } else saveCheckpoint();
    }
  }
}
function victoryLine(f) {
  const finish=()=>{
    delete s.victory;
    // À la reprise, la victoire sur le Kraken a déjà débloqué le lavage.
    if(f.id===0 && s.step===4) return next();
    save();
    play();
  };
  const line=f.id===0 ? missions[4][4] : guardians[f.id].victory;
  panel(f.id===0 ? "Bernadette" : f.name,
    "<p>"+line+"</p>"+pendingNotice("Victoire non enregistrée"),
    [["Suite  ›",finish]],finish,"talk");
}
// Le maintien ne doit jamais activer un choix ou passer au menu suivant.
let heldMenu = null;
// Une dernière ligne impaire occupe toute la largeur. Conserver la colonne
// d’arrivée pour le trajet inverse, même en maintenant le stick.
function notebookTarget(list, index, key, wrap) {
  // En paysage compact, trois souvenirs et commandes en haut, deux en bas.
  if (list.length===5 && $("panel").classList.contains("fiveActions") &&
      list[2].offsetTop===list[0].offsetTop) {
    if (key>=14) {
      const start=index<3 ? 0 : 3, count=start ? 2 : 3;
      return list[start+(index-start+count+(key===14 ? -1 : 1))%count];
    }
    if (!wrap && (key===12)===(index<3)) return null;
    return list[[3,3,4,0,2][index]];
  }
  const solo = list.length % 2 && index === list.length - 1;
  if (!solo) notebookColumn = index % 2;
  if (key >= 14) return solo ? null : list[index ^ 1];
  const rows = Math.ceil(list.length / 2);
  const next = Math.floor(index / 2) + (key === 12 ? -1 : 1);
  if (!wrap && (next < 0 || next >= rows)) return null;
  const row = (next + rows) % rows;
  return list[Math.min(row * 2 + notebookColumn, list.length - 1)];
}
function repeatMenu(buttons, now) {
  if (!heldMenu) return;
  const { el, key, next } = heldMenu;
  if (
    !lastPad ||
    !buttons[key] ||
    buttons[key ^ 1] ||
    !el.isConnected ||
    document.activeElement !== el ||
    document.hidden
  ) {
    heldMenu = null;
    return;
  }
  if (now >= next) {
    const vertical = key < 14;
    heldMenu.next = now + (vertical ? 185 : 115);
    if (vertical) {
      const list = [...$("panel").querySelectorAll("button,input")];
      const index = list.indexOf(el);
      const grid = getComputedStyle($("panel")).display === "grid";
      const target = grid !== heldMenu.grid ? null : grid
        ? notebookTarget(list, index, key, false)
        : list[index + (key === 12 ? -1 : 1)];
      // Un appui maintenu s'arrête au bord de la liste. Un nouvel appui boucle.
      if (index < 0 || !target) {
        heldMenu = null;
        return;
      }
      heldMenu.el = target;
      target.focus();
    } else menuKey(key);
  }
}
function menuKey(i) {
  let list = [
      ...(mode === "home" ? $("home") : $("panel")).querySelectorAll(
        "button:not([data-resume-lane]),input",
      ),
    ],
    j = list.indexOf(document.activeElement);
  if (i === 9 && mode === "home") {
    start();
    return;
  }
  if (i === 1 || i === 9) {
    if (mode !== "home") menuBack?.();
    return;
  }
  if (i === 0 || i === 2) {
    // Après un passage du tactile à la manette, une action peut conserver
    // le même panneau. Garder alors un point de départ pour la croix.
    // Un toucher sur une piste la sélectionne déjà. A démarre la course.
    const selected = list[j]?.hasAttribute("data-start-lane") ? list[0] :
      list[j] || list[pairRound?.column ?? 0];
    if (j < 0 && selected?.tagName === "BUTTON") selected.focus();
    selected?.click();
    return;
  }
  if ((i === 14 || i === 15) && list[j]?.type === "range") {
    let el = list[j];
    const before = el.value;
    el.value = +el.value + (i === 14 ? -5 : 5);
    if (el.value !== before) el.oninput();
    return;
  }
  if ((i === 14 || i === 15) && flipNote && $("panel").classList.contains("spinPause"))
    return flipNote(i === 14 ? -1 : 1);
  if(mode==="talk" && $("panel").classList.contains("launch") && i>=12 && i<=15){
    if(i>=14)flipNote(i===14?-1:1);
    else list[j===0 ? 4 : 0].focus();
    return;
  }
  if(washPanel && i>=12 && i<=15){
    (j<0 ? list[0] : notebookTarget(list,j,i,true))?.focus();
    return;
  }
  if ($("panel").classList.contains("comfort") && mode !== "home" && i >= 12 && i <= 15) {
    // Deux colonnes de réglages et un bouton de retour sur sa propre ligne.
    const back = list.length - 1;
    const next = j < 0 ? 0 : j === back ? (i === 12 ? 3 : 0)
      : i >= 14 ? j ^ 1
      : i === 12 ? (j < 2 ? back : j - 2)
      : j < 2 ? j + 2 : back;
    list[next].focus();
    return;
  }
  if ((i === 14 || i === 15) && (choosingMotif() || $("panel").classList.contains("tagCard"))) {
    list[i - 14].focus();
    return;
  }
  if ((fitting || (inspectingShell && list.length===4) || teddyPart==="question") && i>=12 && i<=15 && innerWidth<480 && innerHeight>=280) {
    list[j<0 ? 0 : (j ^ (i>=14 ? 1 : 2))].focus();
    return;
  }
  if (pairRound && i >= 12 && i <= 15) {
    if (j >= 0 && j < 6) pairRound.column = j;
    if (j < 0 || j === 6) list[pairRound.column].focus();
    else if (i === 12 || i === 13) list[6].focus();
    else {
      // Une paire déjà retournée reste visible, mais ne bloque pas la croix.
      const step = i === 14 ? 5 : 1;
      let next = j;
      do next = (next + step) % 6;
      while (next !== j && pairRound.found.has(next));
      list[next].focus();
    }
    return;
  }
  // Trois modèles sur la première rangée, récompense et retour en dessous.
  if (j >= 0 && i >= 12 && i <= 15 && $("panel").classList.contains("archive")) {
    const horizontal = i === 14 || i === 15;
    const first = j < 3 ? 0 : 3;
    const size = first ? 2 : 3;
    const next = horizontal
      ? first + (j - first + size + (i === 14 ? -1 : 1)) % size
      : [3, 3, 4, 0, 2][j];
    list[next].focus();
    return;
  }
  // Deux commandes en haut, un ou deux trajets en dessous.
  if (cyclePin && j >= 0 && i >= 12 && i <= 15) {
    const next = i >= 14
      ? j < 2 || list.length === 4 ? j ^ 1 : j
      : j < 2 ? Math.min(j + 2, list.length - 1) : j - 2;
    list[next].focus();
    return;
  }
  // Les deux trajets sont sur la même ligne sous le bouton Retour.
  if (
    j >= 0 &&
    i >= 12 &&
    i <= 15 &&
    $("panel").querySelector(".tripChoices")
  ) {
    const next = i === 14 ? 1 : i === 15 ? 2 : j === 0 ? (i === 12 ? 2 : 1) : 0;
    list[next].focus();
    return;
  }
  if (j >= 0 && i >= 12 && i <= 15 && list.length === 4 &&
      $("panel").classList.contains("sprintCard")) {
    list[j ^ (i >= 14 ? 1 : 2)].focus();
    return;
  }
  // Le carnet compact se parcourt verticalement dans la colonne choisie.
  if (
    j >= 0 &&
    i >= 12 &&
    i <= 15 &&
    $("panel").matches(".casebook,.lagoonBook,.note") &&
    getComputedStyle($("panel")).display === "grid"
  ) {
    notebookTarget(list, j, i, true)?.focus();
    return;
  }
  list[
    j < 0
      ? 0
      : (j + list.length + ([12, 14].includes(i) ? -1 : 1)) % list.length
  ]?.focus();
}
window.onkeydown = (e) => {
  if (sleeping || document.hidden) return;
  let c = e.code;
  document.documentElement.classList.remove("padFocus");
  lastPad = false;
  if (remap) {
    // Une pression prolongée sur la touche de validation ne doit pas
    // réattribuer la commande que l’on vient de sélectionner.
    e.preventDefault();
    if (e.repeat) return;
    if (assignable(c)) {
      let other = Object.keys(actions).find(
        (i) => (cfg.keys[i] || defaults[i]) === c,
      );
      if (other) cfg.keys[other] = cfg.keys[remap] || defaults[remap];
      cfg.keys[remap] = c;
      persistSettings("keys");
    }
    finishRemap();
    return;
  }
  if (mode !== "play") {
    let i = {
      Enter: 0,
      Space: 0,
      KeyE: 0,
      Escape: 1,
      ArrowUp: 12,
      ArrowDown: 13,
      ArrowLeft: 14,
      ArrowRight: 15,
    }[c];
    // Tab reste disponible pour atteindre les contrôles du panneau.
    if (i == null && c !== "Tab" && c === cfg.keys.use) i = 0;
    if (i != null) {
      e.preventDefault();
      if (!e.repeat) menuKey(i);
    }
    return;
  }
  // Les touches réattribuées restent prioritaires. Un clic au clavier
  // ne doit pas propager la même pression au panneau qu’il vient d’ouvrir.
  if ((c === "Tab" || c === "Enter") && !Object.values(cfg.keys).includes(c)) {
    if (c === "Tab") return;
    if (e.target?.matches?.("button,[role=button]")) {
      e.preventDefault();
      if (!e.repeat) e.target.click();
      return;
    }
  }
  if (c === "Space" && e.target?.matches?.("[role=button]")) {
    e.preventDefault();
    if (!e.repeat) e.target.click();
    return;
  }
  keys[c] = true;
  e.preventDefault();
  if (e.repeat) return;
  act(
    c === "Escape"
      ? "pause"
      : c === "KeyM"
        ? "book"
        : Object.keys(actions).find((k) => (cfg.keys[k] || defaults[k]) === c),
  );
};
window.onkeyup = (e) => (keys[e.code] = false);
window.onblur = () => {
  jumpBuffer = 0;
  heldMenu = null;
  keys = {};
  held = {};
  drag = null;
  resetStick();
};
// La croix a priorité sur le stick pour éviter une addition des deux axes Android.
function padAxis(i) {
  if (!pad) return 0;
  if (i < 2) {
    const negative = pad.buttons[i === 0 ? 14 : 12]?.pressed;
    const positive = pad.buttons[i === 0 ? 15 : 13]?.pressed;
    if (
      pad.buttons[12]?.pressed ||
      pad.buttons[13]?.pressed ||
      pad.buttons[14]?.pressed ||
      pad.buttons[15]?.pressed
    )
      return Number(!!positive) - Number(!!negative);
    // Garder la zone morte carrée des manettes Android. Mesurer la course
    // disponible dans la direction du pouce jusqu'au bord du disque.
    const x = pad.axes[0] || 0, y = pad.axes[1] || 0;
    const strength = Math.max(Math.abs(x), Math.abs(y));
    if (strength <= 0.2) return 0;
    const radius = Math.hypot(x, y);
    const start = 0.2 * radius / strength;
    return ((i ? y : x) / radius) * Math.min(1, (radius - start) / (1 - start));
  }
  return singleAxis(pad.axes[i] || 0);
}
// Dans le tambour, seule la composante horizontale compte. Comme pour
// la caméra, partir de zéro sans à-coup au bord de la zone morte.
function singleAxis(value) {
  if (Math.abs(value) <= 0.2) return 0;
  return Math.sign(value) * (Math.min(1, Math.abs(value)) - 0.2) / 0.8;
}
let menuDirection = null;
function stickDirection(x = 0, y = 0) {
  // Conserver la direction tant que le pouce oscille près de la diagonale.
  const strength = Math.max(Math.abs(x), Math.abs(y));
  if (strength <= 0.35) return null;
  if (menuDirection !== null) {
    const value = menuDirection < 14 ? y : x;
    const previous = menuDirection % 2 ? value : -value;
    if (previous > 0.35 && previous + 0.18 >= strength) return menuDirection;
  }
  if (strength <= 0.6) return null;
  return Math.abs(x) > Math.abs(y) ? (x < 0 ? 14 : 15) : y < 0 ? 12 : 13;
}
let waitForRelease = false;
function activePad(device) {
  return (
    device.axes.some((v) => Math.abs(v) > 0.2) ||
    device.buttons.some((b) => b.pressed)
  );
}
function takeController() {
  if (lastPad) return;
  // Les boutons tactiles vont disparaître, même si le doigt est encore posé.
  resetStick();
  drag = null;
  held.finger = held.nextHit = null;
  document.documentElement.classList.add("padFocus");
  lastPad = true;
}
// Une manette au repos ne doit pas bloquer une autre manette Web.
// À activité égale garder celle du joueur, même si les indices ont des trous.
function choosePad(selected, candidate) {
  if (!candidate || candidate.connected === false) return selected;
  if (!selected) return candidate;
  const active = activePad(candidate);
  if (active !== activePad(selected)) return active ? candidate : selected;
  return pad && candidate.index === pad.index ? candidate : selected;
}
window.addEventListener("gamepaddisconnected", (event) => {
  // Les manettes natives Android ont un id et passent par berteReset.
  if (pad?.index == null || pad.index !== event.gamepad.index) return;
  releaseWebPad();
});
function releaseWebPad() {
  const interrupted = lastPad && mode === "play";
  pad = heldMenu = menuDirection = null;
  held.trigger = lastPad = false;
  waitForRelease = true;
  old = [];
  document.documentElement.classList.remove("padFocus");
  if (interrupted) pause();
}
// Une WebView peut interdire la lecture de Gamepad même quand l’API
// existe. Le pont Android reste indépendant de cette permission.
let webPadRetry = 0;
function readWebPads() {
  if (webPadRetry && performance.now() < webPadRetry) return null;
  try {
    const devices = navigator.getGamepads?.();
    if (webPadRetry) waitForRelease = true;
    webPadRetry = 0;
    return devices;
  } catch {
    webPadRetry = performance.now() + 1000;
    return null;
  }
}
function gamepad() {
  if (sleeping || document.hidden) return;
  const previous = pad;
  // La WebView peut retirer la manette de la liste avant l’événement
  // de déconnexion. Une seconde manette au repos ne doit pas masquer la perte.
  let present = previous?.index == null;
  let selected = nativePad;
  if (!selected) {
    const devices = readWebPads();
    for (let i = 0; i < (devices?.length ?? 0); i++) {
      const device = devices[i];
      if (device && device.connected !== false && device.index === previous?.index)
        present = true;
      selected = choosePad(selected, device);
    }
  }
  pad = selected;
  if (!present && lastPad && (!pad || pad.index != null)) {
    releaseWebPad();
    return;
  }
  if (pad && previous && pad.index !== previous.index) {
    old = [];
    heldMenu = menuDirection = null;
    held.trigger = false;
  }
  if (waitForRelease) {
    waitForRelease = !!pad && activePad(pad);
    if (waitForRelease) pad = null;
  }
  if (!pad) {
    if (lastPad) document.documentElement.classList.remove("padFocus");
    heldMenu = null;
    menuDirection = null;
    held.trigger = false;
    old.length = 0;
    lastPad = false;
    return;
  }
  if (pad.axes.some((v) => Math.abs(v) > 0.2)) takeController();
  // Deux instantanés réutilisables. Les directions virtuelles du menu
  // ne doivent jamais modifier les boutons physiques de la manette.
  const now = spareButtons;
  now.length = pad.buttons.length;
  for (let i = 0; i < now.length; i++) now[i] = pad.buttons[i].pressed;
  // Garder la même direction logique de la sélection jusqu’à la course.
  // Sinon R1 maintenu pendant A est lu comme un nouvel appui à droite.
  const laneMenu = mode !== "play" && flipNote && $("panel").matches(".spinPause,.launch");
  if ((mode === "play" && drum) || laneMenu) {
    now[14] ||= now[4];
    now[15] ||= now[5];
  }
  if (!now[7]) held.trigger = false;
  const direction = stickDirection(pad.axes[0], pad.axes[1]);
  if (
    mode !== "play" &&
    direction !== null &&
    !now[12] &&
    !now[13] &&
    !now[14] &&
    !now[15]
  )
    now[direction] = true;
  menuDirection = direction;
  if (heldMenu && now.some((down, i) => down && !old[i])) heldMenu = null;
  repeatMenu(now, performance.now());
  for (let i = 0; i < now.length; i++) {
    if (now[i] && !old[i]) {
      // Garder la touche physique dans old pour ne pas tourner la caméra
      // si le joueur retourne dans la maison sans relâcher L1 ou R1.
      if (laneMenu && (i === 4 || i === 5)) continue;
      // Conserver les deux états dans old pour que relâcher une direction
      // opposée ne déclenche pas de sélection ni de réglage involontaire.
      if (mode !== "play" && i >= 12 && i <= 15 && now[i ^ 1]) continue;
      takeController();
      audioStart();
      if (mode === "play") {
        if (drum && (i === 14 || i === 15) && now[14] !== now[15]) {
          shiftLane(i === 14 ? -1 : 1);
        }
        if ((i === 4 || i === 5) && !drum && now[4] !== now[5])
          stepCamera(i === 4 ? 1 : -1);
        if (i === 7) held.trigger = true;
        act(
          [
            "jump",
            "dash",
            "use",
            "book",
            null,
            null,
            "spell",
            "hit",
            "map",
            "pause",
            null,
            "center",
          ][i],
        );
        // Ne pas transmettre une pression au panneau qui vient de s’ouvrir.
        if (mode !== "play") break;
      } else if (i === 8 && mode === "menu" && $("panel").classList.contains("tripMap")) {
        menuBack();
        break;
      } else if (lesson && i === 3) {
        studioPress = null;
        seekLesson(lesson.keyTime);
        break;
      } else if (stitchButtons && (i === 4 || i === 5)) {
        if (now[4] !== now[5]) {
          const button = stitchButtons[i - 4];
          button.focus();
          button.click();
        }
        break;
      } else if (cyclePin && (i === 6 || i === 7)) {
        if (now[6] !== now[7]) cyclePin(i === 6 ? -1 : 1);
        break;
      } else if ((cycleRoom || flipNote) && (i === 4 || i === 5)) {
        if (now[4] !== now[5]) (cycleRoom || flipNote)(i === 4 ? -1 : 1);
        break;
      } else if ([0, 1, 2, 9, 12, 13, 14, 15].includes(i)) {
        const el = document.activeElement;
        heldMenu =
          (i === 14 || i === 15) && el?.type === "range"
            ? { el, key: i, next: performance.now() + 430 }
            : null;
        menuKey(i);
        if ((i === 12 || i === 13) && mode === "menu" && !now[i ^ 1]) {
          const panel = $("panel");
          const grid = getComputedStyle(panel).display === "grid";
          if (
            panel.contains(document.activeElement) &&
            panel.querySelectorAll("button:not([data-resume-lane]),input").length >= 5 &&
            (!grid || panel.matches(".casebook,.note"))
          ) {
            heldMenu = {
              el: document.activeElement,
              key: i,
              grid,
              next: performance.now() + 470,
            };
          }
        }
        break;
      }
      // Seule une action traitée interrompt la navigation. Un bouton
      // sans fonction ici laisse passer la direction du même échantillon.
    }
  }
  // Ouvrir le carnet en marchant ne doit pas déplacer le premier choix.
  if (direction !== null && mode !== "play") now[direction] = true;
  spareButtons = old;
  old = now;
}
function vibrate() {
  // Certains pilotes renvoient void ou refusent l’effet après déconnexion.
  try {
    pad?.vibrationActuator?.playEffect?.("dual-rumble", {
      duration: 100,
      weakMagnitude: 0.6,
      strongMagnitude: 0.35,
    })?.catch?.(() => {});
  } catch {
    // Le retour haptique est facultatif.
  }
}
function selectLane(lane) {
  // La commande discrète prime sur un pouce resté sur le joystick.
  if (stickPointer !== null) resetStick();
  drum.ignoreStick = Math.abs(pad?.axes[0] ?? 0) > 0.2;
  drum.target = lane;
}
function shiftLane(delta) {
  const from = drum.target ?? Math.round(drum.x / 2);
  selectLane(clamp(from + delta, -1, 1));
}
// Le tambour a une caméra fixe. Un geste y commande une seule action
// sans modifier le point de vue que le joueur retrouvera dans la maison.
function swipeDrum(e) {
  if (drag.consumed || mode !== "play" || drag.kind !== "touch") return;
  const dx = e.clientX - drag.startX,
    dy = e.clientY - drag.startY;
  const limit = clamp(innerHeight * 0.105, 28, 48);
  if (Math.max(Math.abs(dx), Math.abs(dy)) < limit) return;
  if (Math.abs(dx) > Math.abs(dy) * 1.35) shiftLane(Math.sign(dx));
  else if (-dy > Math.abs(dx) * 1.35) act("jump");
  else return;
  drag.consumed = true;
}
let drag = null;
$("quest").onpointerdown = $("view").onpointerdown = (e) => {
  if (drag) return;
  const map = e.currentTarget === $("quest");
  if (map && e.button !== 0) return;
  drag = {
    x: e.clientX,
    y: e.clientY,
    button: e.button,
    kind: e.pointerType,
    id: e.pointerId,
    startX: e.clientX,
    startY: e.clientY,
    // Le premier contact qui réaffiche les commandes ne déclenche pas de frappe.
    map,
    ignoreTap: !map && e.pointerType === "touch" && lastPad,
    moved: false,
  };
  $(map ? "quest" : "view").setPointerCapture(e.pointerId);
};
$("quest").onpointermove = $("view").onpointermove = (e) => {
  if (drag?.id !== e.pointerId) return;
  // Un aller-retour peut revenir au point de départ dans la même image.
  // Respecter les seuils intermédiaires puis la position finale de la WebView.
  const movePointer = drum ? swipeDrum : dragCamera;
  const samples = e.getCoalescedEvents?.();
  if (samples) {
    for (const sample of samples) {
      movePointer(sample);
      if (drag.consumed) return;
    }
  }
  movePointer(e);
};
function dragCamera(e) {
  if (!drag.moved) {
    // Un léger tremblement pendant une frappe ne libère pas la caméra du câble.
    if (Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) <= 4)
      return;
    drag.moved = true;
  }
  const dx = e.clientX - drag.x,
    dy = e.clientY - drag.y;
  if (dx || dy) {
    cameraTurn = null;
    releaseRailCamera();
  }
  // Préserver le rapport entre rotation et inclinaison à toute sensibilité.
  const sensitivity = (cfg.speed + 15) / 65;
  angle -= dx * 0.0065 * sensitivity;
  const vertical = drag.kind === "touch" && cfg.invertTouch ? -dy : dy;
  pitch = clamp(pitch + vertical * 0.004 * sensitivity, 0.12, 1.15);
  drag.x = e.clientX;
  drag.y = e.clientY;
}
$("quest").onlostpointercapture = $("quest").onpointercancel =
$("view").onlostpointercapture = $("view").onpointercancel = (e) => {
  if (drag?.id === e.pointerId) drag = null;
};
$("quest").onpointerup = $("view").onpointerup = (e) => {
  if (drag?.id !== e.pointerId) return;
  if (drum) {
    swipeDrum(e);
    drag = null;
    return;
  }
  // La WebView peut regrouper les déplacements et ne livrer que le point final.
  dragCamera(e);
  const tap = !drag.ignoreTap && !drag.moved;
  const {kind, button, map} = drag;
  drag = null;
  if (!tap || mode !== "play") return;
  if (map) return openQuickMap();
  if (kind === "touch") {
    if (tapNearbyActor(e)) return;
    // Un contact sur le sable ne doit pas déplacer le repère.
    if (s.beachTrip) return;
  }
  act(button === 2 ? "spell" : "hit");
};
window.oncontextmenu = (e) => e.preventDefault();
// Le raycaster de Three.js inclut les enfants de groupes masqués.
// Appliquer la même visibilité à la cible et aux obstacles devant elle.
function visibleContact({object, face}) {
  for (let node = object; node; node = node.parent)
    if (!node.visible) return false;
  const material = Array.isArray(object.material)
    ? object.material[face?.materialIndex ?? 0]
    : object.material;
  return material?.visible !== false && !(material?.transparent && material.opacity === 0);
}
// Uniquement au relâchement, sur le modèle désigné par l’invite.
function tapNearbyActor(e) {
  if (!focus || stageBoss || riding || duel) return false;
  const mission = focus.mission ?? s.step;
  const actor = focus === "rail" ? railBadge : focus === "jose" ? companion : focus === timi ? timi.actor :
    focus.shell != null ? (focus.shell < 0 ? actors[10] : shellModels[focus.shell]) :
    mission === 3 || mission === 5 ? washerModel : actors[mission];
  if (!actor?.visible) return false;
  const bounds = $("view").getBoundingClientRect();
  const ray = new T.Raycaster();
  ray.setFromCamera({
    x: 2 * (e.clientX - bounds.left) / bounds.width - 1,
    y: 1 - 2 * (e.clientY - bounds.top) / bounds.height,
  }, cam);
  const hit = ray.intersectObject(actor).find(visibleContact);
  if (!hit) return false;
  ray.far = hit.distance;
  if ((hero.visible && ray.intersectObject(hero).some(visibleContact)) ||
      (buddy.visible && ray.intersectObject(buddy).some(visibleContact))) return false;
  act("use");
  return true;
}
function takeTouch() {
  document.documentElement.classList.remove("padFocus");
  touch = true;
  // Ne pas reprendre la main au prochain rendu avec un stick encore incliné.
  if (pad && activePad(pad)) {
    waitForRelease = true;
    pad = null;
    held.trigger = false;
    heldMenu = null;
  }
  lastPad = false;
}
window.addEventListener("pointerdown", (e) => {
  if (e.pointerType !== "touch") {
    document.documentElement.classList.remove("padFocus");
    return;
  }
  // L’invite se déplace quand les commandes tactiles reviennent.
  // Attendre son clic pour ne pas toucher la scène ou le dialogue suivant.
  if (lastPad && e.target === $("prompt")) return;
  takeTouch();
});
let stick = $("stick"),
  stickPointer = null,
  stickBounds = null,
  sprinting = false;
function touchSprint(active) {
  if (sprinting === active) return;
  sprinting = active;
  stick.classList.toggle("running", active);
}
// Une seule mesure par geste, renouvelée si la WebView change de taille.
window.addEventListener("resize", () => {
  // Conserver le doigt capturé pour la prochaine mesure, sans prolonger
  // la course ou une frappe maintenue sur une ancienne zone de l’écran.
  if (stickPointer !== null) centerStick();
  held.finger = held.nextHit = null;
  // Les coordonnées avant et après rotation ne sont pas comparables.
  drag = null;
});
stick.onpointerdown = (e) => {
  if (riding || stickPointer !== null) return;
  stickPointer = e.pointerId;
  stick.setPointerCapture(e.pointerId);
  stick.onpointermove(e);
};
stick.onpointermove = (e) => {
  if (stickPointer !== e.pointerId || !stick.hasPointerCapture(e.pointerId))
    return;
  const b = (stickBounds ??= stick.getBoundingClientRect()),
    x = e.clientX - b.x - b.width / 2,
    y = e.clientY - b.y - b.height / 2,
    distance = Math.hypot(x, y),
    radius = Math.max(5, b.width * 0.31),
    strength = clamp((distance - 4) / (radius - 4), 0, 1),
    travel = Math.max(0, b.width - 4) * 0.275;
  touchSprint(
    !drum && !riding && distance >= b.width * (sprinting ? 0.4 : 0.49),
  );
  // Repartir à zéro au bord de la zone morte, sans saut de vitesse.
  axis[0] = strength ? (x / distance) * strength : 0;
  axis[1] = strength ? (y / distance) * strength : 0;
  $("nub").style.transform =
    "translate(" + axis[0] * travel + "px," + axis[1] * travel + "px)";
};
stick.onlostpointercapture =
  stick.onpointercancel =
  stick.onpointerup =
    (e) => {
      if (stickPointer !== e.pointerId) return;
      resetStick();
    };
function resetStick() {
  stickPointer = null;
  centerStick();
}
function centerStick() {
  touchSprint(false);
  stickBounds = null;
  axis = [0, 0];
  $("nub").style.transform = "";
}
// Les services d’accessibilité peuvent activer le bouton sans pointerdown.
// Un clic physique, déjà traité au contact, ne doit pas doubler l’action.
function directActivation(button, activate) {
  button.onclick = e => {
    if (e.detail || sleeping || document.hidden || mode !== "play" ||
        button.closest("[hidden]")) return;
    activate();
  };
}
document.querySelectorAll("[data-a]").forEach((b) => {
  directActivation(b, () => act(b.dataset.a));
  b.onpointerdown = (e) => {
    if (riding) return;
    if (b === touchActions.hit && mode === "play" && !s.beachTrip) {
      if (held.finger != null) return;
      held.finger = e.pointerId;
      if (e.isTrusted) b.setPointerCapture(e.pointerId);
    }
    act(b.dataset.a);
  };
});
touchActions.hit.onpointerup =
  touchActions.hit.onpointercancel =
  touchActions.hit.onlostpointercapture =
    (e) => {
      if (e.pointerId !== held.finger) return;
      if (e.type !== "pointerup") held.nextHit = null;
      held.finger = null;
    };
import { guardians, reactionTime, jamPeriod, volley, trajectory, warningFor } from "./guardians.mjs";
// Les flèches et les projectiles utilisent la même trajectoire, même si le joueur esquive.
let warningMarks,
  pendingVolley,
  foamStrike = false,
  counterNotice = "",
  counterTime = 0,
  shieldPulse = 0;
const cuePoint = { x: 0, z: 0 };
function prepareWarning(f) {
  if (!warningMarks) {
    const triangle = new T.BufferGeometry();
    triangle.setAttribute(
      "position",
      new T.Float32BufferAttribute(
        [
          -0.235, 0, -0.205, 0.235, 0, -0.205, 0, 0, 0.29, -0.145, 0.008, -0.14,
          0.145, 0.008, -0.14, 0, 0.008, 0.17,
        ],
        3,
      ),
    );
    triangle.setAttribute(
      "color",
      new T.Float32BufferAttribute(
        [
          0.065, 0.009, 0.08, 0.065, 0.009, 0.08, 0.065, 0.009, 0.08, 1, 1, 1,
          1, 1, 1, 1, 1, 1,
        ],
        3,
      ),
    );
    warningMarks = effectBatch(
      8 * 10,
      triangle,
      new T.MeshBasicMaterial({
        vertexColors: true,
        fog: false,
        color: 0xffcc56,
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
      }),
    );
  }
  const direction = Math.atan2(P.x - f.x, P.z - f.z);
  const specs = volley(f.id, f.turn);
  pendingVolley = { direction, specs, parried: false };
  if (f.id === 4) markCrossing(f, pendingVolley);
  sound(
    ["swish", "slide", "beacon", "ring", "leap"][f.id],
    stereoPan(P, f, angle),
    0.33,
  );
  if (f.id) projectileShape(f.id);
  let count = 0;
  function mark(x, z, heading) {
    transform.position.set(x, 0.102, z);
    transform.rotation.set(0, heading, 0);
    transform.scale.setScalar(1);
    transform.updateMatrix();
    warningMarks.setMatrixAt(count++, transform.matrix);
  }
  if (f.id === 0) {
    for (let i = 0; i < 24; i++) {
      const heading = (i * tau) / 24;
      mark(
        f.x + 2.24 * Math.sin(heading),
        f.z + 2.24 * Math.cos(heading),
        heading,
      );
    }
  } else {
    for (const spec of specs) {
      for (let i = 0; i < 10; i++) {
        const t = (1.45 + i * 0.56) / spec.speed;
        const heading = trajectory(
          cuePoint,
          f,
          direction + spec.angle,
          spec,
          t,
        );
        if (
          blocked(cuePoint.x, cuePoint.z) ||
          Math.max(Math.abs(cuePoint.x), Math.abs(cuePoint.z)) > 28
        )
          break;
        if (ground(cuePoint.x, cuePoint.z) < 0.11)
          mark(cuePoint.x, cuePoint.z, heading);
      }
    }
  }
  warningMarks.count = count;
  warningMarks.instanceMatrix.needsUpdate = true;
  warningMarks.visible = true;
}
// La poussière convergente indique le cône verrouillé avant le tir du bouton.
let dustFlow;
function showSuction(f, charge) {
  dustFlow ??= effectBatch(
    24,
    new T.OctahedronGeometry(1),
    new T.MeshBasicMaterial({
      color: 0xffdf91,
      transparent: true,
      depthWrite: false,
    }),
  );
  dustFlow.visible = true;
  dustFlow.material.opacity = 0.45 + 0.5 * charge;
  for (let i = 0; i < dustFlow.count; i++) {
    const t = (i * 0.618034 + charge * 1.45) % 1;
    const a = pendingVolley.direction + ((i % 6) - 2.5) * 0.153;
    const distance = 6.1 - t * 5;
    const x = f.x + Math.sin(a) * distance,
      z = f.z + Math.cos(a) * distance;
    const size = Math.sin(pi * t);
    transform.position.set(
      x,
      0.28 + 0.56 * t + 0.1 * Math.sin(i * 4 + t * 8),
      z,
    );
    transform.rotation.set(0.12, a, 0);
    transform.scale.set(0.049 * size, 0.044 * size, 0.235 * size);
    transform.updateMatrix();
    dustFlow.setMatrixAt(i, transform.matrix);
  }
  dustFlow.instanceMatrix.needsUpdate = true;
}
// L’esquive occupe les 210 premières millisecondes de sa recharge.
const dashSlice = (dt) => dashStopped ? 0 : clamp(dash - 0.69, 0, dt);
function suction(dt) {
  const f = stageBoss;
  if (
    f?.id !== 1 ||
    !pendingVolley ||
    shieldTime() > 0 ||
    P.y > 0.57 ||
    jumps > 0
  )
    return 0;
  const x = P.x - f.x,
    z = P.z - f.z;
  const d = Math.hypot(x, z);
  if (
    d <= 1.55 ||
    x * Math.sin(pendingVolley.direction) +
      z * Math.cos(pendingVolley.direction) <
      0.91 * d
  )
    return 0;
  // Intégrale de la montée linéaire pour conserver la même force à 20 et 60 Hz.
  const start = 0.75 - f.timer,
    t = clamp(start + dashSlice(dt), 0, 0.75),
    end = clamp(start + dt, 0, 0.75);
  return Math.min(d - 1.55, 2.4 * (end * end - t * t)) / d;
}
function endWarning() {
  if (dustFlow) dustFlow.visible = false;
  pendingVolley = null;
  if (warningMarks) warningMarks.visible = false;
}
// Entre les deux mites centrales, la bobine suit la bissectrice de la salve.
let silk, silkTrail;
const silkStart = 2.5, silkRadius = .64;
function makeSilk(parent) {
  const model = group(parent);
  for (const y of [-0.23, 0.23]) ball(model, cream, 0, y, 0, 0.24, 0.055, 0.24);
  for (let i = -3; i <= 3; i++)
    ball(
      model,
      i % 2 ? 0x00bfdf : 0x66fafa,
      0,
      i * 0.058,
      0,
      0.193,
      0.065,
      0.193,
    );
  ring(model, 0x6cffff, 0, 0, 0, 0.42, 0.031);
  return batch(model);
}
// Montrer uniquement la portion de fil où le bouclier peut être rechargé.
// Le fil suit la direction mémorisée au départ de la salve, pas le joueur.
function markSilk(f, reach, sin, cos) {
  const trail = silkTrail ??= effectBatch(
    34, new T.OctahedronGeometry(1), new T.MeshBasicMaterial({color:0x43fffc}),
  );
  // Inscrire les points à rebours une seule fois. La bobine raccourcit
  // ensuite le lot sans réécrire ses matrices à chaque image.
  if (trail.volley !== silk.volley) {
    trail.volley = silk.volley;
    const end = Math.min(encounterRange, reach + spell * silk.volley.specs[0].speed);
    let total = 0;
    for (let i = 0; i < trail.instanceMatrix.count / 2; i++) {
      const r = silkStart + .2 * i;
      if (r > end || blocked(f.x + r*sin, f.z + r*cos)) break;
      total++;
    }
    transform.rotation.set(0, silk.volley.direction, 0);
    transform.scale.set(.078, .066, .096);
    for (let i = 0; i < total; i++) {
      const r = silkStart + .2 * i;
      // Les deux coutures encadrent le rayon de ramassage de la bobine.
      for (let j = 0; j < 2; j++) {
        const side = j ? silkRadius : -silkRadius;
        const x = f.x + r*sin + side*cos, z = f.z + r*cos - side*sin;
        transform.position.set(x, .15, z);
        transform.updateMatrix();
        trail.setMatrixAt(2*(total-1-i)+j, transform.matrix);
      }
    }
    trail.total = total;
    trail.instanceMatrix.needsUpdate = true;
  }
  const passed = Math.max(0, Math.ceil((reach - silkStart) / .2));
  trail.count = 2 * Math.max(0, trail.total - passed);
  trail.visible = trail.count > 0;
}
function clearSilk() {
  if (silk) silk.visible = false;
  if (silkTrail) silkTrail.visible = false;
}
function silkAdvice(f) {
  const dx = P.x-f.x, dz = P.z-f.z, angle = silk.volley.direction;
  const sin = Math.sin(angle), cos = Math.cos(angle);
  if (Math.abs(dx*cos-dz*sin) > silkRadius) return "Suis le fil !";
  if (dx*sin+dz*cos < silkStart-silkRadius) return "Recule !";
  return "Recharge";
}
function launchSilk(volley) {
  silk ??= makeSilk(scene);
  silk.volley = volley;
  silk.visible = true;
}
function updateSilk(f, dt, oldX, oldZ, oldY) {
  if (!silk?.visible) return;
  const v = silk.volley;
  const t = guardians[2].period - f.timer;
  const reach = t * v.specs[0].speed;
  const sin = Math.sin(v.direction), cos = Math.cos(v.direction);
  const x = f.x + reach * sin, z = f.z + reach * cos;
  if (v.touched || reach > 6.5 || blocked(x, z) || spell <= 0) {
    clearSilk();
    return;
  }
  silk.position.set(x, 0.84, z);
  silk.quaternion.copy(cam.quaternion);
  silk.rotateZ(4 * t);
  silk.scale.setScalar(clamp(reach / silkStart, 0, 1));
  markSilk(f,reach,sin,cos);
  if (reach < silkStart || shieldTime() > 0) return;
  // Remonter le mouvement relatif jusqu’au début de l’image ou du fil.
  // Limiter le contact à la partie du saut où la bobine est à portée.
  const travel = dt * v.specs[0].speed;
  let first = 0, last = travel ? Math.min(1, (reach-silkStart)/travel) : 0;
  if (P.y > 1.22) {
    if (oldY > 1.22) return;
    first = (P.y-1.22)/(P.y-oldY);
  } else if (oldY > 1.22) last = Math.min(last, (1.22-P.y)/(oldY-P.y));
  if (first > last) return;
  const dx = P.x-x, dz = P.z-z;
  const vx = oldX-P.x + travel*sin, vz = oldZ-P.z + travel*cos;
  const speed2 = vx*vx + vz*vz;
  const closest = speed2 ? clamp(-(dx*vx+dz*vz)/speed2, first, last) : first;
  if (Math.hypot(dx+closest*vx, dz+closest*vz) > silkRadius) return;
  clearSilk();
  spell = 0;
  burst(silk.position);
  sound("ring", stereoPan(P, silk.position, angle), 0.62);
  if (!duel) saveCheckpoint();
}
// Les deux peluches parcourent des arcs symétriques. Elles se recroisent
// quand leur cap relatif est l’opposé du cap initial.
let crossing;
function markCrossing(f, volley) {
  const spec = volley.specs[0];
  const arrival = -2 * spec.angle / spec.curve;
  const heading = volley.direction + spec.angle;
  // Un meuble peut arrêter une seule branche de la boucle.
  for (const branch of volley.specs) {
    for (let i = 1; i <= 20; i++) {
      trajectory(cuePoint, f, volley.direction + branch.angle, branch, arrival * i / 20);
      if (blocked(cuePoint.x, cuePoint.z) ||
          Math.max(Math.abs(cuePoint.x), Math.abs(cuePoint.z)) > 28) return;
    }
  }
  trajectory(cuePoint, f, heading, spec, arrival);
  if (ground(cuePoint.x, cuePoint.z) > .1) return;
  if (!crossing) {
    const circle = group(scene);
    ring(circle, ink, 0, 0, 0, .57, .073).rotation.x = pi / 2;
    ring(circle, 0x64fffa, 0, .046, 0, .57, .051).rotation.x = pi / 2;
    for (let i = 0; i < 4; i++) {
      const chevron = group(circle);
      chevron.rotation.y = i * pi / 2;
      for (const side of [-1,1]) {
        box(chevron, cream, side * .078, .046, .82, .075, .055, .26, .022)
          .rotation.y = side * .76;
      }
    }
    crossing = batch(circle);
  }
  crossing.position.set(cuePoint.x, .125, cuePoint.z);
  crossing.visible = true;
  volley.crossingAt = arrival;
}
function updateCrossing(f) {
  if (!crossing) return;
  const first = shots[0];
  const volley = pendingVolley || (shots.length === 2 && first.volley);
  if (!volley?.crossingAt || volley.parried) {
    crossing.visible = false;
    return;
  }
  const eta = volley.crossingAt + (pendingVolley ? f.timer : -first.elapsed);
  // Laisser le temps de réagir si la recharge se termine pendant la salve.
  crossing.visible = eta > 0 && (spell <= 0 || spell + .22 <= eta || shieldTime() >= eta);
  crossing.rotation.y = eta * 1.6;
}
function crossingCue() {
  if (stageBoss?.id !== 4 || !crossing?.visible || spell > 0 || jumps || P.y >= 1.22)
    return false;
  const first = shots[0];
  if (!first || dist(crossing.position.x, crossing.position.z) > .55) return false;
  const volley = first.volley;
  const eta = volley.crossingAt - first.elapsed;
  if (eta < .08 || eta > .78) return false;
  if (!volley.parryHeard) {
    volley.parryHeard = true;
    sound("beacon", stereoPan(P, stageBoss, angle), .47);
  }
  return true;
}
// Points de couture le long de la trajectoire réelle. Au retour, la traînée
// repart du bouclier sans jamais dépasser le lieu de la parade.
let stitchesInFlight;
const outboundThread = new T.Color(0xffac51);
const returnThread = new T.Color(0x62ffef);
function drawShotThreads(f) {
  if (!shots.length) {
    if (stitchesInFlight) stitchesInFlight.visible = false;
    return;
  }
  // Au plus deux salves simultanées, huit points par projectile.
  const batch = stitchesInFlight ??= effectBatch(
    32, new T.OctahedronGeometry(1), new T.MeshBasicMaterial(),
  );
  let index = 0;
  for (const shot of shots) {
    const { spec, elapsed, returning, heading } = shot;
    for (let k = 0; k < 8; k++) {
      const offset = (.37 + .24 * k) / spec.speed;
      const t = elapsed + (returning ? offset : -offset);
      if (t < 0 || (returning && t > shot.reflectedAt)) break;
      const dir = trajectory(transform.position, f, heading, spec, t);
      transform.position.y = shot.position.y;
      transform.rotation.set(0, dir, 0);
      const r = .078 - k * .008;
      transform.scale.set(r, r, returning ? r : 1.65 * r);
      transform.updateMatrix();
      batch.setMatrixAt(index, transform.matrix);
      batch.setColorAt(index++, returning ? returnThread : outboundThread);
    }
  }
  batch.count = index;
  batch.visible = index > 0;
  if (index) {
    batch.instanceMatrix.needsUpdate = true;
    batch.instanceColor.needsUpdate = true;
  }
}
function clearAttacks() {
  held.nextHit = null;
  if (stitchesInFlight) stitchesInFlight.visible = false;
  if (crossing) crossing.visible = false;
  waveCueActive = parryCueActive = healCueActive = false;
  clearSilk();
  foamStrike = false;
  counterTime = 0;
  shieldPulse = 0;
  endWarning();
  for (const a of shots) scene.remove(a);
  shots.length = 0;
}
// Une géométrie partagée par gardien pour que les tirs restent reconnaissables
// sans ajouter de passe de rendu par détail.
const projectileShapes = [];
function projectileShape(id) {
  if (projectileShapes[id]) return projectileShapes[id];
  const model = new T.Group(),
    color = guardians[id].color;
  switch (id) {
    case 1: // Les boutons aspirés par Aspirator.
      ball(model, color, 0, 0, 0, 0.42, 0.42, 0.115);
      ring(model, gold, 0, 0, 0, 0.37, 0.066);
      for (const x of [-0.105, 0.105])
        for (const y of [-0.105, 0.105])
          ball(model, ink, x, y, 0, 0.061, 0.061, 0.128);
      break;
    case 2: // Les mites roses en éventail.
      for (const side of [-1, 1]) {
        ball(
          model,
          color,
          side * 0.145,
          0.07,
          0,
          0.092,
          0.18,
          0.053,
        ).rotation.z = -side * 0.68;
        ball(model, 0xd43688, side * 0.116, -0.09, 0, 0.092, 0.089, 0.045);
        ball(model, cream, side * 0.18, 0.12, 0, 0.042, 0.042, 0.06);
      }
      ball(model, ink, 0, 0, 0, 0.055, 0.164, 0.068);
      ball(model, gold, 0, 0.126, 0, 0.069);
      break;
    case 3: // Étoiles de la couronne.
      for (let k = 0; k < 4; k++)
        box(model, color, 0, 0, 0, 0.078, 0.56, 0.073, 0.029).rotation.z =
          (k * pi) / 4;
      ball(model, cream, 0, 0, 0, 0.122);
      break;
    case 4: // Peluches en spirale.
      for (let i = 0; i < 6; i++) {
        const a = (i * tau) / 6;
        ball(
          model,
          i % 2 ? cream : color,
          0.15 * Math.sin(a),
          0.15 * Math.cos(a),
          0,
          0.113,
        );
      }
      ball(model, 0xb77542, 0, 0, 0, 0.138);
      break;
  }
  batch(model);
  return (projectileShapes[id] = model.children[0]);
}
function fireVolley(f) {
  if (!pendingVolley) prepareWarning(f);
  const volleyState = pendingVolley;
  const { direction, specs } = volleyState;
  if (f.id === 2 && specs.length === 4 && spell > silkStart / specs[0].speed && !shieldTime())
    launchSilk(volleyState);
  f.turn++;
  endWarning();
  for (const spec of specs) {
    let shot;
    if (spec.kind === "wave") {
      const shape = (geo.wave ??= new T.TorusGeometry(1, 0.028, 6, 48));
      shot = mesh(scene, shape, guardians[f.id].color, f.x, 0.27, f.z);
      shot.rotation.x = pi / 2;
      shot.radius = waveStart;
    } else {
      shot = projectileShape(f.id).clone();
      scene.add(shot);
      shot.position.set(f.x, 0.84, f.z);
      shot.heading = direction + spec.angle;
    }
    shot.castShadow = false;
    shot.volley = volleyState;
    shot.spec = spec;
    shot.elapsed = 0;
    shot.life = 7 / spec.speed;
    shots.push(shot);
  }
  sound(
    ["foam", "button", "wings", "spokes", "curl"][f.id],
    stereoPan(P, f, angle),
    0.68,
  );
}
// La pose atteint son maximum au départ du tir, puis se relâche en 180 ms.
function guardianPose(f, charge = 0, sinceShot = Infinity) {
  const wings = f.id === 2;
  const idle =
    (wings ? 0.31 : 0.1) * (1 + Math.sin(time * (wings ? 11 : 3) + f.id));
  const release = clamp(1 - sinceShot / 0.18, 0, 1);
  const strength = Math.max(charge * charge, release * release);
  f.a.children[0].morphTargetInfluences[0] = idle + (1 - idle) * strength;
}
function doubleReturnInFlight() {
  return shots.some(shot => shot.returning && shot.volley.reflected === 2);
}
function afterDoubleReturn(hp) {
  // Le dernier cœur se gagne toujours en frappant soi-même.
  return Math.max(1, hp - 2);
}
// Interpoler la distance au gardien entre deux positions, même lors d’une
// esquive qui franchit toute la largeur de la vague en une seule image.
function waveContact(gap, initialGap, start, duration, y, speed) {
  if (Math.min(initialGap,gap) >= waveMargin || Math.max(initialGap,gap) <= -waveMargin)
    return "clear";
  const delta = gap - initialGap;
  const front = delta ? (waveMargin - initialGap) / delta : 0;
  const rear = delta ? (-waveMargin - initialGap) / delta : 1;
  const enter = start + duration * Math.max(0,Math.min(front,rear));
  const leave = start + duration * Math.min(1,Math.max(front,rear));
  // La hauteur minimale du saut parabolique est à une extrémité du contact.
  return Math.min(y + enter*(speed-10.5*enter), y + leave*(speed-10.5*leave)) < .57
    ? "hit" : "over";
}
function combat(dt, dashMoved = false, oldX = P.x, oldZ = P.z, oldY = P.y, oldVy = null) {
  counterTime = Math.max(0, counterTime - dt);
  shieldPulse = Math.max(0, shieldPulse - dt * 4);
  const last = stageBoss;
  stageBoss = null;
  if (world.visible)
    for (const f of foes) {
      if (!f.a.visible) continue;
      const d = dist(f.x, f.z);
      f.a.rotation.y = Math.atan2(P.x - f.x, P.z - f.z);
      f.a.position.y = 0.23 + 0.17 * Math.sin(time * 3 + f.id);
      f.a.scale.setScalar(1);
      guardianPose(f);
      if (d > encounterRange) continue;
      if (!stageBoss || d < dist(stageBoss.x, stageBoss.z)) stageBoss = f;
    }
  if (stageBoss !== last) clearAttacks();
  if (!stageBoss) return;
  const f = stageBoss;
  if (last !== f) {
    f.timer = reactionTime;
    f.turn = 0;
  }
  f.timer -= dt;
  // Le gardien se ramasse avant son attaque, même si le son est coupé.
  const charge = clamp(1 - f.timer / 0.75, 0, 1);
  f.a.scale.set(1 + charge * 0.12, 1 - charge * 0.21, 1 + charge * 0.12);
  guardianPose(f, charge, guardians[f.id].period - f.timer);
  if (charge > 0) {
    if (!pendingVolley) prepareWarning(f);
    warningMarks.material.opacity = 0.85 + 0.15 * charge;
    warningMarks.material.color.setHex(charge > 0.74 ? 0xff8a62 : 0xffec79);
    f.a.rotation.y = pendingVolley.direction;
    if (f.id === 1) showSuction(f, charge);
  }
  // Un tir émis entre deux images ne se déplace que pendant le temps
  // restant. Reporter ce décalage sur la prochaine salve évite la dérive.
  const existing = shots.length;
  const elapsed = clamp(-f.timer, 0, dt);
  if (f.timer <= 1e-9) {
    fireVolley(f);
    f.timer = guardians[f.id].period - elapsed;
  }
  let flyby = null;
  for (let i = shots.length - 1; i >= 0; i--) {
    const a = shots[i],
      spec = a.spec;
    const flight = i < existing ? dt : elapsed;
    // Les projectiles renvoyés suivent leur trajectoire à rebours et
    // ne peuvent plus toucher la joueuse.
    if (a.returning) {
      a.elapsed = Math.max(0, a.elapsed - flight * 1.6);
      trajectory(a.position, f, a.heading, spec, a.elapsed);
      a.rotateZ(-flight * 12);
      // Les deux souffles convergent vers le Mouton avant l’impact.
      if (f.id === 4 && !a.swept && a.elapsed <= .38 && a.elapsed > 0) {
        a.swept = true;
        sound(spec.angle < 0 ? "curlLow" : "curlHigh",
          stereoPan(P, a.position, angle), .18, stereoPan(P, f, angle));
      }
      if (!a.elapsed) {
        scene.remove(a);
        shots.splice(i, 1);
        if (f.id === 1) sound("clog", stereoPan(P, f, angle), 0.52);
        if (f.id === 4 && ++a.volley.returned === 2) {
          const damage = f.hp - afterDoubleReturn(f.hp);
          f.hp -= damage;
          counterNotice = damage ? "Renvoi −" + damage : "Frappe !";
          counterTime = 0.85;
          burst(f.a.position);
          sound("pop", stereoPan(P, f, angle), 0.6);
          if (!duel) saveCheckpoint();
        }
      }
      continue;
    }
    a.life -= flight;
    let hit = false;
    if (spec.kind === "wave") {
      a.radius += spec.speed * flight;
      a.scale.set(a.radius, a.radius, 1);
      const range = dist(f.x, f.z);
      const gap = range - a.radius;
      const radial = Math.hypot(oldX-f.x,oldZ-f.z) - range;
      const initialGap = gap + spec.speed*flight + (dt ? radial*flight/dt : 0);
      const contact = oldVy == null
        ? waveContact(gap,initialGap,0,0,P.y,0)
        : waveContact(gap,initialGap,dt-flight,flight,oldY,oldVy);
      hit = contact === "hit";
      // Attendre le bord arrière pour éviter de récompenser un saut trop court.
      if (contact === "over" && jumps > 0) a.jumped = true;
      if (!hit && a.jumped && gap <= -waveMargin) {
        a.jumped = false;
        if (!foamStrike && !a.rewarded) {
          a.rewarded = foamStrike = true;
          sound("ring", 0, 0.46);
          if (!duel) saveCheckpoint();
        }
      }
    } else {
      a.elapsed += flight;
      const tangent = trajectory(a.position, f, a.heading, spec, a.elapsed);
      const roll =
        f.id === 2
          ? 0.44 * Math.sin(a.elapsed * 22)
          : a.elapsed * (spec.curve || 1) * 6;
      // Les faces restent lisibles de côté et depuis la caméra haute.
      a.quaternion.copy(cam.quaternion);
      a.rotateZ(roll);
      a.rotateY(0.36 * Math.sin(tangent + time * 5));
      if (blocked(a.position.x, a.position.z)) a.life = 0;
      else {
        const range = dist(a.position.x, a.position.z);
        const radius = 0.48 + (spec.size || 0.26);
        hit = range < radius && P.y < 1.22;
        // Attendre que le projectile s’éloigne. Un impact ou une parade
        // de la même salve garde la priorité sur le souffle.
        if (hit) a.volley.touched = a.volley.resolved = true;
        else if (!a.volley.resolved && flight > 0) {
          if (a.approaching && range > a.range) {
            const clearance = a.range - radius;
            if (
              clearance >= 0 && clearance < 0.78 &&
              P.y < 1.45 && a.life > 0 &&
              (!flyby || clearance < flyby.clearance)
            ) flyby = { shot: a, clearance };
          }
          if (range !== a.range) a.approaching = range < a.range;
          a.range = range;
        }
      }
    }
    if (hit && f.id === 4 && shieldTime() > 0 && a.elapsed >= 0.4) {
      // Laisser les deux boucles se former avant de pouvoir les renvoyer.
      a.returning = true;
      a.reflectedAt = a.elapsed;
      a.volley.returned ??= 0;
      a.volley.reflected = (a.volley.reflected ?? 0) + 1;
      if (a.volley.reflected === 2 && !duel) saveCheckpoint();
    } else if (hit && f.id === 1 && shieldTime() > 0) {
      // Le délai de déblocage s’ajoute au cycle normal de l’aspirateur.
      a.returning = true;
      a.reflectedAt = a.elapsed;
      f.timer = jamPeriod;
      if (!duel) saveCheckpoint();
    } else if (hit || a.life <= 0) {
      scene.remove(a);
      shots.splice(i, 1);
    }
    if (!hit) continue;
    if (shieldTime() > 0) {
      // Un seul retour pour toute la salve, même à bout portant.
      if (!a.volley.parried) {
        a.volley.parried = true;
        shieldPulse = 1;
        sound("ring", stereoPan(P, f, angle), 0.58);
      }
      continue;
    }
    // Seule l’impulsion de l’esquive peut récupérer un cœur. La protection
    // après un coup et les délais restaurés au chargement ne comptent pas.
    if (
      f.id === 3 && !duel && health < 5 && !a.volley.healed &&
      dashMoved && inv > 0
    ) {
      a.volley.healed = true;
      counterNotice = "Soin +1";
      counterTime = 0.85;
      health++;
      burst(P);
      sound("ring", stereoPan(P, f, angle), 0.58);
      saveCheckpoint();
    }
    if (inv > 0) continue;
    inv = 1;
    health--;
    // Un arrêt brutal ne doit pas annuler les derniers coups échangés.
    if (health > 0) saveCheckpoint();
    vibrate();
    sound("pop");
    if (!health) {
      if (duel) return endDuel("loss");
      return loseEncounter(f);
    }
  }
  if (f.id === 2) updateSilk(f, dt, oldX, oldZ, oldY);
  if (f.id === 4) updateCrossing(f);
  if (f.id === 1 || f.id === 4) drawShotThreads(f);
  if (flyby && !flyby.shot.volley.resolved) {
    const { shot, clearance } = flyby;
    shot.volley.resolved = true;
    // Échantillonner la trajectoire autour du passage, y compris les boucles.
    // Web Audio interpole les deux positions sans dépendre du débit d’images.
    const { heading, spec, elapsed } = shot;
    trajectory(cuePoint, f, heading, spec, Math.max(0, elapsed - 0.12));
    const entry = stereoPan(P, cuePoint, angle);
    trajectory(cuePoint, f, heading, spec, elapsed + 0.09);
    sound("flyby", entry, 0.32 - 0.25 * clearance, stereoPan(P, cuePoint, angle));
  }
}
let cameraTurn = null;
function stepCamera(direction) {
  releaseRailCamera();
  // Deux pressions rapides gardent leur amplitude sans saut de caméra.
  const target = cameraTurn?.side ? cameraTurn.from + cameraTurn.delta : angle;
  cameraTurn = {
    from: angle,
    tilt: pitch,
    delta: clamp(target - angle + (direction * pi) / 4, -pi, pi),
    side: true,
    t: 0,
  };
}
function centerCamera(local = null) {
  if (mode !== "play" || drum) return;
  let yaw;
  if (riding) {
    releaseRailCamera();
    const heading = Math.atan2(riding.x - riding.u, riding.z - riding.v);
    // Garder les deux sœurs côte à côte à l’écran, du côté le plus proche.
    const side = Math.sin(angle - heading) < 0 ? -1 : 1;
    yaw = heading + (buddy.visible ? side * 0.65 : 0);
  } else {
    const target = stageBoss ? null : guideTarget();
    const point = local || stageBoss || (target && directions(target[0], target[1])[0]);
    yaw =
      point && dist(point.x, point.z) > 0.1
        ? Math.atan2(P.x - point.x, P.z - point.z)
        : hero.rotation.y + pi;
    // À portée, voir le coquillage à côté de Berte, du côté le plus proche.
    if (local || (s.beachTrip && nearBeachGoal())) {
      const side = Math.sin(angle - yaw) < 0 ? -1 : 1;
      yaw += side * 1.26;
    }
  }
  const delta = yaw - angle;
  cameraTurn = {
    from: angle,
    tilt: pitch,
    delta: Math.atan2(Math.sin(delta), Math.cos(delta)),
    t: 0,
  };
}
// La flèche garde le cap choisi, même devant un autre coquillage.
$("guide").onclick = $("boss").onclick = (event) => {
  // Après un contact, Espace doit à nouveau déclencher le saut.
  // Conserver la sélection pour une activation au clavier ou assistée.
  if (event.detail > 0) event.currentTarget.blur();
  centerCamera();
};
function railBlend() {
  return Math.sin(pi * riding.t) ** 2;
}
// Garder la progression sonore même quand le travelling est désactivé.
function railCameraBlend() {
  return reducedMotion.matches ? 0 : railBlend();
}
function railYaw() {
  return riding && !riding.manual ? angle + riding.arc * railCameraBlend() : angle;
}
function releaseRailCamera() {
  if (!riding || riding.manual) return;
  // Le premier geste part de la vue affichée, sans saut vers la vue du départ.
  angle = railYaw();
  pitch = T.MathUtils.lerp(pitch, 0.17, railCameraBlend());
  riding.manual = true;
}
function turnCamera(dt) {
  if (riding && (padAxis(2) || padAxis(3))) releaseRailCamera();
  if (padAxis(2) || padAxis(3)) cameraTurn = null;
  const turn = cameraTurn;
  if (!turn) return;
  turn.t = reducedMotion.matches ? 1 : Math.min(1, turn.t + dt / 0.36);
  const ease = turn.t * turn.t * (3 - 2 * turn.t);
  angle = turn.from + turn.delta * ease;
  if (!turn.side) pitch = turn.tilt + (0.38 - turn.tilt) * ease;
  if (turn.t === 1) cameraTurn = null;
}
// Intégrer la gravité sur toute l’image. Utiliser la vitesse de fin
// de pas seule réduisait la hauteur des sauts sur les téléphones lents.
function jumpHeight(y, dt) {
  const initial = vy;
  vy -= 21 * dt;
  return y + (initial + vy) * 0.5 * dt;
}
function advanceJump(y, floorY, dt) {
  // Au zéro du décompte, un saut anticipé a déjà sa vitesse initiale.
  if (dt === 0) return y;
  const initial = vy;
  const next = jumpHeight(y, dt);
  if (next > floorY) {
    jumpBuffer = Math.max(0, jumpBuffer - dt);
    return next;
  }
  if (!drum && vy < -3) {
    landing = 1;
    sound("land", 0, Math.min(0.62, -vy * 0.055));
  }
  const queued = jumpBuffer;
  jumps = vy = jumpBuffer = 0;
  if (queued > 0 && initial < 0) {
    // Heure du contact dans l’image pour garder la même tolérance à 20 et 120 Hz.
    const gap = Math.max(0, y - floorY);
    const contact = 2 * gap / (Math.sqrt(initial * initial + 42 * gap) - initial);
    if (contact <= queued + 1e-9) {
      act("jump");
      return jumpHeight(floorY, Math.max(0, dt - contact));
    }
  }
  return floorY;
}
const dashSpeed = 16;
const motionInput = {x:0, z:0, magnitude:0};
// Le stick indique la direction de l’esquive, même à faible pression.
// La prévision de soin doit lire exactement la même direction que la marche.
function movementDirection(evading) {
  const x = Number(!!(keys.KeyD || keys.ArrowRight)) -
    Number(!!(keys.KeyA || keys.ArrowLeft)) + axis[0] + padAxis(0);
  let z = Number(!!(keys.KeyS || keys.ArrowDown)) -
    Number(!!(keys.KeyW || keys.ArrowUp)) + axis[1] + padAxis(1);
  const magnitude = Math.hypot(x, z);
  if (evading && !magnitude) z = -1;
  const sin = Math.sin(angle), cos = Math.cos(angle);
  motionInput.x = (cos*x + sin*z)/(magnitude || 1);
  motionInput.z = (cos*z - sin*x)/(magnitude || 1);
  motionInput.magnitude = magnitude;
  return motionInput;
}
function move(dt) {
  turnCamera(dt);
  const sensitivity = (1 + cfg.speed * 0.04) / 3;
  angle -= padAxis(2) * dt * 3 * sensitivity;
  const vertical = padAxis(3) * (cfg.invertStick ? -1 : 1);
  pitch = clamp(pitch + vertical * dt * sensitivity, 0.12, 1.15);
  if (travel(dt)) return;
  const speed =
    sprinting || keys.ShiftLeft || keys.ShiftRight || pad?.buttons[10]?.pressed
      ? 9
      : walkSpeed;
  const evading = dashSlice(dt);
  const {x: dx, z: dz, magnitude} = movementDirection(evading > 0);
  const travelDistance =
    dashSpeed * evading + (dt - evading) * speed * Math.min(1, magnitude);
  const b = world.visible ? houseLimit : 23;
  let nx = clamp(P.x + dx * travelDistance, -b, b),
    nz = clamp(P.z + dz * travelDistance, -b, b);
  const pull = suction(dt);
  if (pull) {
    nx += (stageBoss.x - P.x) * pull;
    nz += (stageBoss.z - P.z) * pull;
  }
  // Sur un bord circulaire, tester X puis Z peut bloquer le pas tangent
  // avant que l’autre axe ne ramène Micheline vers le centre.
  let zFirst = false;
  if (duel) {
    const {x,z} = arena.position;
    const radius = Math.hypot(nx-x,nz-z);
    if (radius > arenaRadius) {
      const scale = (arenaRadius - 1e-8) / radius;
      nx = x + (nx-x)*scale;
      nz = z + (nz-z)*scale;
    }
    zFirst = Math.abs(nz-z) < Math.abs(P.z-z);
  }
  function free(x, z) {
    if (
      duel &&
      Math.hypot(x - arena.position.x, z - arena.position.z) > arenaRadius
    )
      return false;
    return ground(x, z) <= P.y + 0.12 && !blocked(x, z);
  }
  const beforeX = P.x, beforeZ = P.z, beforeY = P.y, beforeVy = vy;
  // Approcher le bord au lieu de perdre un pas entier en cas de collision.
  // Traiter chaque axe séparément pour conserver le glissement le long du bord.
  function slide(to, alongX) {
    let from = alongX ? P.x : P.z;
    if (from === to || (alongX ? free(to, P.z) : free(P.x, to))) return to;
    while (Math.abs(to - from) > 0.006) {
      const mid = (from + to) / 2;
      if (alongX ? free(mid, P.z) : free(P.x, mid)) from = mid;
      else to = mid;
    }
    return from;
  }
  if (zFirst) P.z = slide(nz, false);
  P.x = slide(nx, true);
  if (!zFirst) P.z = slide(nz, false);
  const h = ground(P.x, P.z);
  P.y = advanceJump(P.y, h, dt);
  const walked = Math.hypot(P.x - beforeX, P.z - beforeZ);
  if (duel) arenaFeedback(evading, dx, dz, travelDistance, walked);
  // Une distance fixe par image faisait glisser les petits pas à 120 Hz.
  // La vitesse réelle tient aussi compte des glissades contre les meubles.
  const pace = dt > 0 ? walked / dt : 0;
  const moving = pace > 0.02 && P.y === h && (!pull || magnitude > 0 || evading > 0);
  const weight = moving ? Math.min(1, pace / 1.5) : 0;
  const previousStep = Math.floor(stride / pi);
  if (moving) stride += walked * 1.78;
  gait = T.MathUtils.damp(gait, weight, 14, dt);
  const currentStep = Math.floor(stride / pi);
  if (currentStep !== previousStep && landing < 0.25 && dash <= 0.69) {
    const left = currentStep % 2 === 1;
    sound(
      left ? "left" : "right",
      left ? -0.16 : 0.16,
      (pace > 6 ? 0.15 : 0.105) * (h > 0.1 ? 0.65 : 1) * weight,
    );
  }
  if (magnitude || evading) hero.rotation.y = Math.atan2(dx, dz);
  else if (stageBoss && dist(stageBoss.x, stageBoss.z) > 0.15) {
    // À l’arrêt, suivre le gardien par le plus court chemin sans tourner la caméra.
    const delta = Math.atan2(stageBoss.x - P.x, stageBoss.z - P.z) - hero.rotation.y;
    hero.rotation.y += Math.atan2(Math.sin(delta), Math.cos(delta)) *
      (1 - Math.exp(-12 * dt));
  }
  hero.position.copy(P);
  hero.position.y += gait * 0.105 * Math.abs(Math.sin(stride));
  hero.children[0].rotation.y =
    attack > 0.12 ? ((attack - 0.12) * tau) / 0.34 : 0;
  hero.rotation.z = gait * 0.096 * Math.sin(stride);
  // L’invulnérabilité d’un élan réussi n’est pas un coup reçu.
  // Garder Micheline visible durant les 320 ms de protection.
  hero.visible = inv <= 0 || dash > .58 || reducedMotion.matches || Math.sin(time * 31) > 0;
  shadow.position.set(P.x, h + 0.019, P.z);
  const size = 1.85 + Math.min(P.y - h, 4) * 0.18;
  shadow.scale.set(size, 1, size);
  shield.visible = shieldTime() > 0;
  shield.scale.setScalar(1.38 + 0.18 * shieldPulse);
  shield.material.opacity = 0.28 + 0.2 * shieldPulse;
  shield.position.copy(P);
  shield.position.y += 1;
  const charged = foamStrike && attack <= 0.15;
  halo.visible = attack > 0.15 || charged;
  halo.material.color.setHex(charged ? 0x83efff : 0xffdd85);
  halo.scale.setScalar(charged ? 0.88 + 0.06 * Math.sin(time * 7) : 1 + (0.46 - attack) * 10);
  halo.position.copy(shield.position);
  if (charged) halo.position.y -= 0.73;
  for (let a of spark)
    if (a.visible) {
      a.position.addScaledVector(a.v, dt);
      a.v.y -= 12 * dt;
      a.life -= dt;
      a.visible = a.life > 0;
    }
  // Conserver seulement la fraction d’image où la recharge vient de finir.
  // Une frappe isolée après un arrêt garde ses 460 ms de recharge.
  const hitOffset = attack > 0 ? Math.max(0, dt - attack) : 0;
  attack -= dt;
  if (attack < 1e-9) attack = 0;
  spell -= dt;
  dash -= dt;
  inv -= dt;
  // Compter la dernière fraction de poussée même si le délai vient de
  // franchir 0,69 s. Contre un obstacle, le délai seul ne suffit pas.
  combat(dt, evading > 1e-8 && walked > 0.001, beforeX, beforeZ, beforeY, beforeVy);
  if (held.nextHit && (held.nextHit !== stageBoss || dist(stageBoss.x, stageBoss.z) >= meleeRange))
    held.nextHit = null;
  // La répétition respecte la cadence normale et ne frappe pas dans le vide.
  if (
    mode === "play" &&
    attack <= 0 &&
    stageBoss &&
    dist(stageBoss.x, stageBoss.z) < meleeRange &&
    (held.nextHit === stageBoss || held.finger != null ||
      (held.trigger && pad?.buttons[7]?.pressed) ||
      keys[cfg.keys.hit || defaults.hit])
  ) {
    // Calculer le délai avant la sauvegarde du coup, y compris à faible cadence.
    act("hit", hitOffset);
  }
  if (duel || mode !== "play") return;
  if (world.visible)
    stars.forEach((a, i) => {
      if (!a.visible) return;
      if (
        dist(a.position.x, a.position.z) < 0.9 &&
        Math.abs(P.y + 0.54 - a.position.y) < 0.98
      ) {
        s.coins.push(i);
        if (s.pin === i) delete s.pin;
        a.visible = false;
        burst(a.position);
        sound("magic", stereoPan(P, a.position, angle));
        saveCheckpoint();
      }
    });
}
// Une seule source de contenu par élément, y compris dans le tambour.
const previousLabels = new Map();
function label(id, value, format = "textContent") {
  const previous = previousLabels.get(id);
  if (previous?.value === value && previous.format === format) return;
  $(id)[format] = value;
  previousLabels.set(id, { value, format });
}
function hideControl(id, hidden) {
  const control = $(id);
  if (control.hidden !== hidden) control.hidden = hidden;
}
const radarHidden = matchMedia("(pointer: coarse), (max-width: 740px)");
import { crosses, planRoute } from "./route.mjs";
function routeMargin(core) {
  return {
    core,
    left: core.left - .12, right: core.right + .12,
    top: core.top - .12, bottom: core.bottom + .12,
  };
}
function routeObstacles() {
  const obstacles = world.visible ? twinWalls.map(routeMargin) : [...beachWalls];
  for (const f of floor)
    if (f.p.visible)
      obstacles.push(routeMargin({
        left: f.x - f.w, right: f.x + f.w,
        top: f.z - f.d, bottom: f.z + f.d,
      }));
  return obstacles;
}
let guidance;
function directions(x, z) {
  if (
    !guidance ||
    guidance.step !== s.step ||
    guidance.toX !== x ||
    guidance.toZ !== z ||
    dist(guidance.x, guidance.z) > 0.45
  ) {
    const obstacles = routeObstacles();
    guidance = {
      toX: x,
      toZ: z,
      step: s.step,
      x: P.x,
      z: P.z,
      pile: floor.find(f => f.p.visible && f.x === x && f.z === z),
      path: planRoute(P, { x, z }, obstacles, world.visible ? houseLimit : 23),
    };
  }
  const path = guidance.path;
  while (path.length > 1 && dist(path[0].x, path[0].z) < 0.18) path.shift();
  return path;
}
function pathLength(path, previous = P) {
  let length = 0;
  for (const node of path) {
    length += Math.hypot(node.x - previous.x, node.z - previous.z);
    previous = node;
  }
  return length;
}
const waveStart = 0.7, waveMargin = 0.46;
let waveCueActive = false, parryCueActive = false, healCueActive = false;
function royalDashCue() {
  if (stageBoss?.id !== 3 || duel || health >= 5 || dash > 0 ||
      shieldTime() > 0 || jumps || P.y >= 1.22 || !shots.length) return false;
  const dir = movementDirection(true);
  for (const shot of shots) {
    if (shot.volley.healed) continue;
    // Distance minimale entre le rayon et la trajectoire de l’élan.
    // Garder une marge pour l’échantillonnage à 20 images par seconde.
    const x = shot.position.x - P.x, z = shot.position.z - P.z;
    const vx = Math.sin(shot.heading)*shot.spec.speed - dir.x*dashSpeed;
    const vz = Math.cos(shot.heading)*shot.spec.speed - dir.z*dashSpeed;
    const t = Math.min(.2, shot.life, -(x*vx + z*vz)/(vx*vx + vz*vz));
    if (t < .035 || Math.hypot(x+t*vx, z+t*vz) > .54) continue;
    const px = P.x + t*dir.x*dashSpeed, pz = P.z + t*dir.z*dashSpeed;
    if (Math.hypot(px-stageBoss.x,pz-stageBoss.z) > encounterRange ||
        Math.max(Math.abs(px),Math.abs(pz)) > 28 || blocked(px,pz) ||
        ground(px,pz) > P.y+.12) continue;
    if (!shot.volley.dashHeard) {
      shot.volley.dashHeard = true;
      sound("beacon", stereoPan(P,shot.position,angle), .43);
    }
    return true;
  }
  return false;
}
function suctionParryCue() {
  const f = stageBoss;
  if (f?.id !== 1 || spell > 0 || jumps || P.y >= 1.22) return false;
  const shot = shots[0];
  if (shot?.returning) return false;
  const volley = shot?.volley ?? pendingVolley;
  if (!volley) return false;
  // Le bouton vise la position au début de l’annonce. Une esquive
  // latérale qui en sort doit retirer l’invite, même à courte distance.
  const dx = P.x - f.x, dz = P.z - f.z;
  const sin = Math.sin(volley.direction), cos = Math.cos(volley.direction);
  const spec = volley.specs[0];
  const radius = .48 + spec.size;
  let along = dx*sin + dz*cos, across = dx*cos - dz*sin;
  if (along <= 0) return false;
  if (!shot) {
    // Même intégrale que le déplacement, jusqu’au départ du projectile.
    const pull = 1 - suction(f.timer);
    along *= pull;
    across *= pull;
  }
  if (Math.abs(across) >= radius) return false;
  const contact = (along - Math.sqrt(radius*radius-across*across))/spec.speed;
  const eta = contact + (shot ? -shot.elapsed : f.timer);
  if (eta < .08 || eta > .56) return false;
  if (!volley.parryHeard) {
    volley.parryHeard = true;
    sound("beacon", stereoPan(P,f,angle), .47);
  }
  return true;
}
function waveJumpCue() {
  if (stageBoss?.id !== 0 || jumps || P.y > .56 || shieldTime() > 0) return false;
  const range = dist(stageBoss.x, stageBoss.z);
  // Une vague lointaine peut atteindre les pieds bien après la fin de l’annonce.
  // À bout portant, il faut au contraire sauter avant son émission.
  const wave = shots.find(a => a.spec.kind === "wave");
  const volley = wave?.volley ?? pendingVolley;
  const speed = wave?.spec.speed ?? volley?.specs[0].speed;
  if (!speed) return false;
  const eta = wave
    ? (range - wave.radius - waveMargin) / speed
    : stageBoss.timer + Math.max(0, range - waveStart - waveMargin) / speed;
  if (eta < .075 || eta > .415) return false;
  // L’annonce et la vague partagent la même salve. Un seul appel sonore
  // même si Micheline recule et traverse à nouveau la fenêtre de saut.
  if (!volley.jumpHeard) {
    volley.jumpHeard = true;
    sound("beacon", 0, .46);
  }
  return true;
}
// Le panneau de mission donne accès au plan sans passer par le carnet.
function mapAccess(enabled) {
  const quest = $("quest"), guide = $("guide");
  const canCenter = !drum;
  if (guide.hasAttribute("role") !== canCenter) {
    if (drum) {
      guide.removeAttribute("role");
      guide.removeAttribute("tabindex");
      guide.removeAttribute("title");
    } else {
      guide.setAttribute("role","button");
      guide.tabIndex = 0;
      guide.title = "Recentrer la caméra sur le trajet";
    }
  }
  if (quest.hasAttribute("role") === enabled) return;
  if (enabled) {
    quest.setAttribute("role", "button");
    quest.tabIndex = 0;
    quest.title = "Ouvrir le plan";
  } else {
    quest.removeAttribute("role");
    quest.removeAttribute("tabindex");
    quest.removeAttribute("title");
  }
}
$("quest").onclick = e => {
  // Les contacts physiques sont déjà traités au relâchement.
  if (!e.detail) openQuickMap();
};
function openQuickMap() {
  if (mode !== "play" || sleeping || document.hidden || !$("quest").hasAttribute("role")) return;
  audioStart();
  sound("pop");
  act("map");
}
// La vitesse verticale est enregistrée avec le saut. Elle donne le même
// signal après reprise et à toutes les fréquences, sans minuterie de plus.
function climbHint(target, distance, height) {
  if (stageBoss || (target !== missions[2] && target !== missions[9]) ||
      distance > 4.2 || jumps >= 2 || ground(P.x,P.z) >= height - .12) return "";
  if (!jumps) return P.y < height - .12 ? "Saute !" : "";
  return vy <= 5 && vy >= -4 ? "Encore !" : "";
}
function hud() {
  mapAccess(!riding && !drum && !duel && !stageBoss);
  $("guide").classList.toggle("rail", !!riding);
  if (riding) {
    focus = null;
    thread.visible = false;
    hideControl("mobile", true);
    hideControl("book", true);
    hideControl("prompt", true);
    hideControl("quest", false);
    label(
      "quest",
      "<b>Tyrolienne</b><br>" + zones[zoneIndex(riding.u, riding.v)],
      "innerHTML",
    );
    label("guide", Math.round(100 * riding.t) + " % · ↻");
    label("tip", "");
    label("boss", "");
    if (!radarHidden.matches) radar([riding.u, riding.v]);
    return;
  }
  hideControl("book", !!duel);
  const target = duel ? null : guideTarget();
  const [x, z, caption, who] = target ?? [P.x, P.z, completeTitle, ""];
  const d = dist(x, z),
    h = ground(x, z);
  const climb = climbHint(target,d,h);
  const buttonPile = who === "bouton" && d < 3 && P.y < h - 0.12;
  if (climb && jumps === 1 && !climbCuePlayed && mode === "play" && !document.hidden) {
    climbCuePlayed = true;
    sound("beacon", 0, .32);
  }
  const title =
    climb ? (lastPad ? "A / ✕ · " : touch ? "" : keyLabel("jump") + " · ") + climb
    : s.step === 9 && d < 4.5 && P.y < h - 0.12
      ? "Double saut sur les serviettes"
      : buttonPile
        ? "Saute sur la pile · " + s.coins.length + "/24"
        : s.pausedSpin && target===missions[5] ? "Essorage · "+s.pausedSpin.passed+"/12"
    : caption;
  region = world.visible ? zones[zoneIndex(P.x, P.z)] : "Tahiti";
  const path = target ? directions(x, z) : [];
  const heading = target ? Math.atan2(path[0].x - P.x, path[0].z - P.z) : 0;
  let rel = pi - heading + angle;
  const length = pathLength(path);
  label("quest", '<b><span aria-hidden="true" class="mapIcon"></span> ' + region + "</b><br>" + title, "innerHTML");
  label(
    "life",
    '<span style="color:#ff83ac">' +
      "♥".repeat(health) +
      "</span>　✦ " +
      s.coins.length,
    "innerHTML",
  );
  hideControl("quest", !!stageBoss);
  if (!stageBoss && (s.beachTrip ? !nearBeachGoal() : d > 2.3)) {
    label(
      "guide",
      '<span style="display:inline-block">➤</span> ' + Math.ceil(length) + " m",
      "innerHTML",
    );
    const arrow = $("guide").firstChild;
    const degrees = Math.round(((rel - pi / 2) * 180) / pi);
    const transform = "rotate(" + degrees + "deg)";
    if (arrow.style.transform !== transform) arrow.style.transform = transform;
  } else label("guide", "");
  // Le guidage secondaire ne doit pas déplacer une interaction principale.
  const main = missions[s.step];
  const nearMain =
    (target === timiRoute || target === labelRoute) || shortcut
      ? dist(main[0], main[1]) < 2.55 &&
        Math.abs(P.y - ground(main[0], main[1])) < 1.15
      : d < 2.55 && Math.abs(P.y - h) < 1.15;
  focus =
    world.visible && dist(0, 0) < 2 && P.y < 1.3
      ? "jose"
      : nearMain && s.step !== 4 && s.step !== 12
        ? "main"
        : null;
  if (
    (!focus || (target === timiRoute || target === labelRoute)) &&
    world.visible &&
    !stageBoss &&
    nearTimi(P.x, P.y, P.z)
  )
    focus = timi;
  if (!focus && s.step === 12 && world.visible && !stageBoss)
    focus =
      neighbours.find(nearbyVisitor) ?? null;
  const station =
    !focus && world.visible && rails.find((a) => dist(a.x, a.z) < 1.9);
  if (station) focus = "rail";

  if (s.beachTrip) {
    const i = shellSpots.findIndex((_,id) => !s.shells?.includes(id) && nearShell(id,P.x,P.y,P.z));
    focus = i >= 0 ? pickups[i] : nearSuitcase() ? beachReturn : null;
    shellCircle.visible = i >= 0;
    if (i >= 0) shellCircle.position.set(shellSpots[i][0],.09,shellSpots[i][1]);
  }
  if (duel) focus = null;
  if (!radarHidden.matches) radar(target);
  hideControl("prompt", !focus || !!stageBoss);
  label(
    "prompt",
    (lastPad
      ? "X / □　"
      : touch
        ? ""
        : keyLabel("use") + "　") +
      (focus?.label ??
        (focus === "rail"
          ? "Vers " + zones[zoneIndex(station.u, station.v)]
          : focus === "jose"
            ? "José"
            : s.step === 2 || s.step === 7
              ? "Examiner"
              : s.step === 8
                ? "Appeler"
                : s.step === 9
                  ? "Carte postale"
                  : s.step === 10
                    ? "Embarquer"
                    : (target === timiRoute || target === labelRoute) || shortcut
                      ? missions[s.step][3]
                      : who)),
  );
  const parryNow = parryCueActive = suctionParryCue() || crossingCue();
  if (touchActions.spell.hasAttribute("data-parry") !== parryNow)
    touchActions.spell.toggleAttribute("data-parry",parryNow);
  const healNow = healCueActive = royalDashCue();
  if (touchActions.dash.hasAttribute("data-heal") !== healNow) {
    touchActions.dash.toggleAttribute("data-heal", healNow);
    touchActions.dash.textContent = healNow ? "Soin +1" : "Élan";
  }
  const leapNow = waveCueActive = waveJumpCue();
  if (touchActions.jump.hasAttribute("data-wave") !== leapNow)
    touchActions.jump.toggleAttribute("data-wave", leapNow);
  if (stageBoss) {
    const { name, id, hp, timer, x, z } = stageBoss;
    const warning = timer < 0.75;
    const bonus = id === 2 && silkTrail?.visible;
    // Le décompte suit la simulation. Une pause ou une image lente ne le décale pas.
    if (warning) {
      const level = String(Math.ceil(24 * clamp(timer / 0.75, 0, 1)) / 24);
      const style = $("boss").style;
      if (style.getPropertyValue("--warning") !== level)
        style.setProperty("--warning", level);
    }
    const action = bonus
      ? silkAdvice(stageBoss)
      : dist(x, z) >= meleeRange
        ? "Approche-toi"
        : foamStrike ? "Frappe +1" : "À portée";
    label(
      "boss",
      (warning
        ? "<strong>" + warningFor(id, stageBoss.turn) + "</strong>"
        : id === 1 && timer > guardians[id].period
          ? "Tuyau bouché !"
          : bonus ? "Bobine au centre !" : name) +
        "<br><span>" +
        "♥".repeat(hp) +
        '</span> · <i id="bossAction" style="font-style:normal"></i>',
      "innerHTML",
    );
    // Le repère de temps reste en place pendant les changements de consigne.
    const instruction = healNow ? (lastPad ? "B / ○ · Soin" : "Élan · Soin") :
      leapNow ? (lastPad ? "A / ✕ · Saute !" : "Saute !") :
      parryNow ? (lastPad ? "LT · Renvoie !" : "Bouclier !") :
      id === 1 && warning && spell > 0 && !shieldTime() ? "Décale-toi !" :
      id === 4 && warning && counterTime <= 0 && !doubleReturnInFlight() && !crossing?.visible ? "Décale-toi !" :
      id === 4 && doubleReturnInFlight() ? "Double renvoi !" :
      id === 4 && crossing?.visible && spell <= 0 ? "Cercle bleu" :
      counterTime > 0 ? counterNotice : action;
    const hint = $("bossAction");
    if (hint.textContent !== instruction) hint.textContent = instruction;
  } else label("boss", "");
  hideControl("mobile", !touch || lastPad);
  if (touch && !lastPad) touchFeedback(buttonPile && !jumps ? "Saute !" : climb);
  label(
    "tip",
    (touch && !lastPad) || (focus && !stageBoss)
      ? ""
      : stageBoss
        ? (lastPad
            ? "RT • Frappe　 LT • Bouclier"
            : "Clic • Frappe　 Clic droit • Bouclier") +
          (shieldTime() > 0
            ? " actif " + Math.ceil(shieldTime()) + " s"
            : spell > 0
              ? " dans " + Math.ceil(spell) + " s"
              : "")
        : s.beachTrip
          ? (lastPad ? "LT • Plan　 RT • " : "Clic droit • Plan　 Clic • ") +
            shellAction()
        : lastPad
          ? "A / ✕ • Saut　 X / □ • Parler　 Y / △ • Carnet"
          : "ZQSD / WASD • Marcher　 " + keyLabel("jump") + " × 2 • Double saut　 Glisser • Caméra",
  );
  marker.position.set(x, h + 3 + 0.13 * Math.cos(time * 3), z);
  marker.rotation.y = angle;
  let origin = P,
    segment = 0,
    offset = 0;
  thread.visible = d > 1 && !stageBoss;
  if (!thread.visible) return;
  // Une partie des points sert à monter jusqu’au rebord, même si Micheline
  // est déjà contre la pile. Le calcul de distance de la flèche reste au sol.
  const pile = guidance.pile;
  let edge = Infinity, launch = 0, rise = 0, base = 0;
  if (pile && length < 14) {
    const from = path.length > 1 ? path[path.length - 2] : P;
    const dx = from.x - x, dz = from.z - z;
    const ratio = Math.max(Math.abs(dx) / pile.w, Math.abs(dz) / pile.d);
    if (ratio > 1) {
      const span = Math.hypot(dx, dz);
      edge = length - span / ratio;
      launch = Math.max(length - span, edge - 2.15);
      const q = (length - launch) / span;
      base = ground(x + dx*q, z + dz*q);
      rise = Math.max(0, h - base);
    }
  }
  const extent = Math.min(length + rise, 11);
  transform.scale.set(0.059, 0.055, 0.123);
  for (let i = 0; i < thread.count; i++) {
    let at = ((i + ((time * 5) % 1)) / thread.count) * extent;
    let lift = 0, slope = 0;
    if (rise && at > launch) {
      const run = edge - launch;
      if (at < edge + rise) {
        const t = (at - launch) / (run + rise);
        at = launch + t * run;
        lift = base + rise * t * (2 - t);
        slope = Math.atan2(2 * rise * (1 - t), run);
      } else at -= rise;
    }
    let target = path[segment],
      span = Math.hypot(target.x - origin.x, target.z - origin.z);
    while (segment + 1 < path.length && at > offset + span) {
      offset += span;
      origin = target;
      target = path[++segment];
      span = Math.hypot(target.x - origin.x, target.z - origin.z);
    }
    const q = (at - offset) / Math.max(span, 0.001);
    const xx = origin.x + (target.x - origin.x) * q,
      zz = origin.z + (target.z - origin.z) * q;
    transform.position.set(
      xx,
      Math.max(lift, ground(xx, zz)) + 0.135 + 0.056 * Math.sin(time * 5 + i * 0.3),
      zz,
    );
    transform.rotation.set(-slope, Math.atan2(target.x - origin.x, target.z - origin.z), 0, "YXZ");
    transform.updateMatrix();
    thread.setMatrixAt(i, transform.matrix);
  }
  transform.rotation.set(0, 0, 0, "XYZ");
  thread.instanceMatrix.needsUpdate = true;
}
const sight = new T.Ray(),
  secondSight = new T.Ray(),
  speakerSight = new T.Ray(),
  clueSight = new T.Ray(),
  markerSight = new T.Ray(),
  hitPoint = new V();
function cameraPartner() {
  return mode === "play"
    ? (stageBoss?.a ?? (buddy.visible ? buddy : null))
    : mode === "talk" && buddy.visible
      ? buddy
      : null;
}
// Garder le témoin accessible au toucher sans masquer Bernadette lorsqu’on
// s’adresse à la machine elle-même. Les deux jumelles gardent leurs rayons.
function nearbyWitness() {
  if (!focus || !world.visible || stageBoss || riding ||
      (mode !== "play" && mode !== "talk")) return null;
  if (focus === timi) return timi.actor.position;
  if (focus === "jose") return companion.position;
  const index = focus === "main" ? s.step : focus.mission;
  if ((index === 0 || index === 1 || index === 6) && actors[index]?.visible)
    return actors[index].position;
  return null;
}
function wallLimit(origin, axis) {
  return Math.abs(axis) < 1e-8
    ? Infinity
    : (Math.sign(axis) * 29.25 - origin) / axis;
}
function positionCamera(aim, yaw, distance, elevation) {
  const dx = Math.sin(yaw),
    dz = Math.cos(yaw);
  const reach = distance * Math.cos(elevation);
  let horizontal = reach;
  if (world.visible) {
    // Raccourcir le rayon sans modifier la direction du stick près d'un mur.
    horizontal = Math.min(reach, wallLimit(aim.x, dx), wallLimit(aim.z, dz));
  }
  const lift = Math.hypot(
    distance * Math.sin(elevation),
    0.75 * (reach - horizontal),
  );
  cam.position.set(
    aim.x + dx * horizontal,
    aim.y + lift,
    aim.z + dz * horizontal,
  );
  if (!world.visible) return;
  // Protéger aussi Berte pendant les entretiens à trois.
  const partner = cameraPartner();
  const speaker = nearbyWitness();
  const third = speaker ? sightLength(speakerSight, speaker) : 0;
  const primary = sightLength(sight, P);
  const secondary = partner ? sightLength(secondSight, partner.position) : 0;
  function visible(box) {
    return !(
      box.containsPoint(cam.position) ||
      cutsView(box, sight, primary) ||
      (partner && cutsView(box, secondSight, secondary)) ||
      (speaker && cutsView(box, speakerSight, third))
    );
  }
  // Écarter le linge hors du volume reliant la caméra aux personnages.
  viewBounds.makeEmpty().expandByPoint(cam.position).expandByPoint(sight.origin);
  if (partner) viewBounds.expandByPoint(secondSight.origin);
  if (speaker) viewBounds.expandByPoint(speakerSight.origin);
  // En vue oblique, le linge peut cacher la pince même quand Micheline
  // reste visible. Conserver le décor au-delà de la prochaine pile.
  const pile = mode === "play" && !stageBoss && !riding && guidance?.pile;
  const nearby = pile && pile.p.visible && marker.position.x === pile.x &&
    marker.position.z === pile.z && dist(pile.x, pile.z) < 6;
  let clueLength, markerLength;
  if (nearby) {
    const clip = s.step === 2 && pile.x === threadSpot[0] && pile.z === threadSpot[1];
    clueLength = sightLength(clueSight, marker.position, pile.h + (clip ? .65 : .54));
    markerLength = sightLength(markerSight, marker.position, marker.position.y);
    viewBounds.expandByPoint(clueSight.origin).expandByPoint(markerSight.origin);
  }
  function inView(box, protectClue) {
    if (!viewBounds.intersectsBox(box)) return true;
    return visible(box) && (!protectClue ||
      (!cutsView(box, clueSight, clueLength) && !cutsView(box, markerSight, markerLength)));
  }
  // Garder les obstacles visibles si le fil indique encore un détour.
  const direct = nearby && guidance.path.length === 1;
  for (const { object, hide, reveal } of furniture)
    object.visible = inView(object.visible ? hide : reveal, direct);
  let changed = false;
  for (const item of hanging) {
    const show = inView(item.visible ? item.hide : item.reveal, nearby);
    if (show !== item.visible) {
      item.visible = show;
      changed = true;
    }
  }
  if (changed) updateLaundry();
}
function sightLength(ray, position, height = position.y + .95) {
  ray.origin.set(position.x, height, position.z);
  ray.direction.subVectors(cam.position, ray.origin).normalize();
  return cam.position.distanceToSquared(ray.origin);
}
function cutsView(box, ray, lengthSq) {
  return (
    ray.intersectBox(box, hitPoint) &&
    hitPoint.distanceToSquared(ray.origin) <= lengthSq
  );
}
// Comparer la hauteur réelle du rayon avec le tronc, les feuilles et les valises.
function clearView() {
  const partner = cameraPartner();
  const speaker = nearbyWitness();
  function obscures(ob, subject = P) {
    const dx = cam.position.x - subject.x,
      dz = cam.position.z - subject.z;
    const lengthSq = Math.max(0.0001, dx * dx + dz * dz);
    const y = subject.y + 1;
    const x = ob.position.x - subject.x,
      z = ob.position.z - subject.z;
    const t = clamp((x * dx + z * dz) / lengthSq, 0, 1);
    if (t <= 0) return false;
    const height = y + (cam.position.y - y) * t - ob.position.y;
    const distSq = (x - dx * t) ** 2 + (z - dz * t) ** 2;
    if (ob.userData.outline) {
      const { radius, height: top } = ob.userData.outline;
      const margin = ob.children[0].visible ? 0 : 0.22;
      return height < top + margin && distSq < (radius + margin) ** 2;
    }
    // Attendre un dégagement franc avant de réafficher le palmier.
    if (ob.userData.palm) {
      const margin = ob.visible ? 0 : 0.18;
      return (
        (height < 5.2 + margin && distSq < (1.14 + margin) ** 2) ||
        (height > 4 - margin &&
          height < 6.1 + margin &&
          distSq < (3.16 + margin) ** 2)
      );
    }
    // Sur le bord du cadre, ne pas faire réapparaître un objet entre deux
    // petits mouvements du stick. Le rayon initial reste inchangé.
    const margin = ob.visible || !!ob.userData.hiddenByPartner !== (subject !== P)
      ? 0 : 0.16;
    if (ob.parent === ocean && (ob === actors[9] || ob === actors[10]))
      return height > -0.4 - margin && height < 1.92 + margin &&
        distSq < (Math.sqrt(1.9) + margin) ** 2;
    // Ne jamais masquer la serviette sur laquelle repose le personnage.
    return t > 0.1 && height < ob.userData.stackHeight + 0.18 + margin &&
      distSq < (1.9 + margin) ** 2;
  }
  // Masquer seulement le maillage. La présence du groupe commande la carte
  // et le déclenchement du combat, même quand le gardien est au premier plan.
  if (world.visible) {
    for (const foe of foes) {
      const { a } = foe;
      if (!a.visible) continue;
      a.children[0].visible = foe === stageBoss ||
        (!obscures(a) && !(partner && obscures(a, partner.position)) &&
          !(speaker && obscures(a, speaker)));
    }
  }
  for (const ob of props) {
    if (!ob.parent.visible) continue;
    const hidden = obscures(ob);
    const behindPartner = !hidden && !!((partner && obscures(ob, partner.position)) ||
      (speaker && obscures(ob, speaker)));
    ob.visible = !hidden && !behindPartner;
    // Après un duel la marge du gardien ne doit pas masquer le décor de Micheline.
    if (!ob.visible) ob.userData.hiddenByPartner = behindPartner;
  }
  if (ocean.visible) {
    // La valise ne doit pas flotter quand ses serviettes masquent Berte.
    actors[9].visible = suitcaseStand.visible && !obscures(actors[9]);
    actors[10].visible = !obscures(actors[10]);
  }
}
const combatOffset = new V();
let combatView = 0;
function updateCombatView(dt, aim) {
  const boss = mode === "play" && stageBoss;
  combatView = T.MathUtils.damp(combatView, boss ? 1 : 0, 7, dt);
  combatOffset.x = T.MathUtils.damp(
    combatOffset.x,
    boss ? (boss.x - P.x) * 0.29 : 0,
    7,
    dt,
  );
  combatOffset.z = T.MathUtils.damp(
    combatOffset.z,
    boss ? (boss.z - P.z) * 0.29 : 0,
    7,
    dt,
  );
  aim.add(combatOffset);
  return pitch + combatView * Math.max(0, 0.65 - pitch) * 0.85;
}
// Choisir une vue de trois quarts où les trois silhouettes se détachent.
// Le calcul se fait une fois par réplique, sans déplacer les personnages.
let conversationYaw;
// Le cadre vertical tient compte du texte. Vérifier aussi les côtés à
// l’ouverture de chaque plan, particulièrement sur un téléphone en portrait.
const faceInCamera = new V();
function fitConversation(x,z) {
  cam.updateMatrixWorld();
  const halfWidth = cam.aspect * Math.tan(cam.fov * pi / 360);
  let left = Infinity, right = -Infinity;
  function include(x,y,z,radius) {
    const v = faceInCamera.set(x,y,z).applyMatrix4(cam.matrixWorldInverse);
    if (v.z >= 0) return;
    const scale = -1/(v.z*halfWidth);
    left = Math.min(left, (v.x-radius)*scale);
    right = Math.max(right, (v.x+radius)*scale);
  }
  include(P.x,P.y+1.2,P.z,.67);
  const b = buddy.position;
  include(b.x,b.y+1.2,b.z,.67);
  if (x===washerSpot[0] && z===washerSpot[1]) include(x,6.83,-1.3,1.35);
  else if (focus === timi) include(x,.8,z,.62);
  else include(x,1.35,z,.82);
  if (left < right && Math.max(-left,right)*cam.zoom > .96) {
    cam.zoom = Math.min(cam.zoom, 1.92/(right-left));
    const offset = innerWidth * (left+right) * cam.zoom / 4;
    cam.setViewOffset(innerWidth,innerHeight,offset,cam.view.offsetY,innerWidth,innerHeight);
  }
}
function trioYaw(x, z, heading) {
  let best = heading,
    score = -Infinity;
  const bx = buddy.position.x - x,
    bz = buddy.position.z - z;
  for (const side of [1, -1]) {
    for (let i = 0; i <= 12; i++) {
      const offset = 0.84 + i * 0.12;
      const yaw = heading + side * offset;
      const dx = Math.cos(yaw),
        dz = -Math.sin(yaw);
      const m = (P.x - x) * dx + (P.z - z) * dz;
      const b = bx * dx + bz * dz;
      const separation = Math.min(Math.abs(m), Math.abs(b), Math.abs(b - m));
      // À écart comparable, mettre Berte au premier plan.
      const depth =
        (buddy.position.x - P.x) * Math.sin(yaw) +
        (buddy.position.z - P.z) * Math.cos(yaw);
      const quality =
        Math.min(separation, 1.45) -
        Math.abs(offset - 1.5) * 0.3 +
        0.09 * clamp(depth, -1, 1);
      if (quality > score) {
        score = quality;
        best = yaw;
      }
    }
  }
  return best;
}
// Réutiliser les vecteurs et les couleurs pendant le rendu sur mobile.
const frameAim = new V(),
  sunOffset = new V(-9, 15, 7),
  daylight = new T.Color(0xfff0db),
  lagoonFog = new T.Color(0x9fe5ff),
  homeFog = new T.Color(0xffe4cf);
function lightWorld(center) {
  sun.position.copy(center).add(sunOffset);
  sun.target.position.copy(center);
  const day = ocean.visible ? 1 : 0.5 + 0.5 * Math.cos(time * 0.029);
  sun.intensity = 0.48 + 1.67 * day;
  sky.intensity = 1.08 + 0.82 * day;
  sky.color.set(0x9898ff).lerp(daylight, day);
  scene.fog.density = ocean.visible ? 0.016 : 0.022;
  scene.fog.color
    .set(0x504877)
    .lerp(ocean.visible ? lagoonFog : homeFog, day);
}
// Réutiliser les décors de la plage sans téléporter les jumelles ni lancer
// les interactions de Tahiti pendant la consultation du carnet.
const offCamera = [];
function flightBearing() {
  return -.55 + flightOrbit * 1.02 +
    (reducedMotion.matches ? 0 : .065 * Math.sin(time * .37));
}
function drawFlight(dt) {
  animateLagoon(true);
  if (!dialogueSpace) {
    dialogueSpace = Math.max(60, $("panel").getBoundingClientRect().top);
    cam.zoom = 1;
    cam.setViewOffset(innerWidth, innerHeight, 0, (innerHeight - dialogueSpace) / 2, innerWidth, innerHeight);
  }
  const aim = frameAim;
  // Suivre l’avion dans l’espace disponible au-dessus du texte.
  // Interpolation indépendante de la cadence, réversible en plein mouvement.
  const still = reducedMotion.matches;
  flightOrbit = still ? flightView : T.MathUtils.damp(flightOrbit, flightView, 6, dt);
  const azimuth = floatplane.rotation.y + flightBearing();
  const wide = Math.abs(flightOrbit);
  const range = Math.max(10, 5.15 * innerHeight / dialogueSpace) * (1 + .28 * wide);
  aim.copy(floatplane.position);
  aim.y += 1.53;
  cam.position.set(
    aim.x - range * Math.sin(azimuth),
    aim.y + range * (.13 + .075 * wide),
    aim.z - range * Math.cos(azimuth),
  );
  cam.lookAt(aim);
  const atSea = ocean.visible;
  ocean.visible = true;
  for (const child of scene.children) {
    if (!child.visible || child === ocean || child.isLight || child === sun.target) continue;
    offCamera.push(child);
    child.visible = false;
  }
  try {
    lightWorld(aim);
    r.render(scene, cam);
  } finally {
    for (const child of offCamera) child.visible = true;
    offCamera.length = 0;
    ocean.visible = atSea;
  }
}
let tagStudio;
function tagAngle(dt) {
  // Inverser le mouvement en cours sans sauter à la face opposée.
  tagTurn = reducedMotion.matches ? Number(tagBack) : clamp(tagTurn + (tagBack ? 1 : -1) * dt / 0.36, 0, 1);
  return pi * T.MathUtils.smootherstep(tagTurn, 0, 1);
}
function draw(dt) {
  if (joseSpeaking) return drawJoseVisit(dt);
  if (cartPart) return drawCart(dt);
  if (advising) return drawAdvice(dt);
  if(photoSession)return drawPhoto(dt);
  if(alarmRound)return drawAlarm(dt);
  if (reviewingTag) {
    // Le carnet ne redessine la valise que pendant le retournement.
    if (tagTurn === Number(tagBack) && tagStudio.width === innerWidth &&
        tagStudio.height === innerHeight) return;
    frameSet(tagStudio, 1.98, 3.65, 0.86);
    tagStudio.tag.rotation.y = tagAngle(dt);
    return r.render(tagStudio.room, tagStudio.eye);
  }
  if (teddyPart) return drawTeddy(dt);
  if (washPanel) return drawWash(dt);
  if (insideWasher) return drawPorthole(dt);
  if (pairRound) return drawPairs(dt);
  if (inspectingShell) return drawShellGallery(dt);
  if (fitting) return drawFitting(dt);
  if (showingBow) return drawBow(dt);
  if (sewing) return drawStitches(dt);
  if (witnessPart) return drawWitness(dt);
  if (watchingFlight) return drawFlight(dt);
  if (viewingCard) return drawCard(dt);
  if (interviewing) return drawInterview(dt);
  if (onAir) return drawStudio(dt);
  if (reunionPart) return drawReunion(dt);
  if (watchingProof) return drawProof(dt);
  let talk = mode === "talk",
    a = angle + (talk && !reducedMotion.matches ? Math.sin(time * 0.4) * 0.21 : 0),
    distance = (talk ? 5.3 : 8.1) * (cam.aspect < 0.86 ? 1.27 : 1);
  const speaker =
    focus === "jose"
      ? [0, 0]
      : Array.isArray(focus?.at)
        ? focus.at
        : missions[focus?.mission ?? s.step];
  const aim = frameAim.copy(P);
  aim.y += talk ? 1 : 1.04;
  if (riding) {
    const fly = railCameraBlend();
    a = railYaw();
    distance *= 1 - 0.34 * fly;
    if (buddy.visible) {
      aim.x += 0.5 * (buddy.position.x - P.x) * fly;
      aim.z += 0.5 * (buddy.position.z - P.z) * fly;
    }
    aim.y += 0.22 * fly;
  }
  if (talk && s.step === 0 && P.z > 17) {
    a = pi + 0.52;
    distance = 4.5;
    hero.rotation.y = pi;
    aim.y = 0.56;
  } else if (talk && dist(...speaker) < 3) {
    let [x, z] = speaker;
    aim.x = (aim.x + x) / 2;
    aim.z = (aim.z + z) / 2;
    const heading = Math.atan2(P.x - x, P.z - z);
    if (buddy.visible && !dialogueSpace)
      conversationYaw = trioYaw(x, z, heading);
    a = buddy.visible ? conversationYaw : heading + 1.49;
    if (buddy.visible)
      buddy.rotation.y = Math.atan2(x - buddy.position.x, z - buddy.position.z);
    if (focus && dist(x, z) > 0.05)
      hero.rotation.y = Math.atan2(x - P.x, z - P.z);
  }
  if (talk && !(s.step === 0 && P.z > 17)) {
    aim.y -= buddy.visible ? 0.78 : 0.53;
    distance = buddy.visible ? 6.8 : 6.1;
  }
  const atJose = talk && focus === "jose";
  const atTimi = talk && focus === timi && buddy.visible;
  const visiting = atJose || atTimi || (talk && focus?.lines);
  const speaking = visiting ? $("panel").firstElementChild?.textContent : null;
  animateHero(dt, talk && (!visiting || speaking === "Micheline"));
  twinShadow.visible = buddy.visible;
  if (buddy.visible) {
    animateTwin(dt);
    const { x, y, z } = buddy.position;
    const h = ground(x, z);
    twinShadow.position.set(x, h + 0.019, z);
    const size = 1.6 + Math.min(4, y - h) * 0.15;
    twinShadow.scale.set(size, 1, size);
  }
  if (ocean.visible) animateLagoon();
  if (s.beachTrip) shellModels.forEach((model,i) => {
    if (!model.visible) return;
    const motion = reducedMotion.matches ? 0 : 1;
    model.rotation.set(-.22, angle + motion*.24*Math.sin(time*1.6+i), motion*.09*Math.sin(time*2+i),"YXZ");
    model.position.y = .28 + motion*.09*Math.sin(time*2.7+i);
  });
  let elevation = updateCombatView(dt, aim);
  if (riding && !riding.manual)
    elevation = T.MathUtils.lerp(elevation, 0.17, railCameraBlend());
  if (talk && buddy.visible) elevation = 0.32;
  const frameTrio = talk && buddy.visible && visiting && !dialogueSpace;
  const inspecting = talk && focus === "main" && (s.step === 2 || s.step === 7);
  if (inspecting) {
    const clue = actors[s.step];
    aim.copy(clue.position);
    aim.y += s.step === 2 ? 0.72 : 0.84;
    a = Math.atan2(P.x - aim.x, P.z - aim.z) + 0.16;
    elevation = 0.26;
  }
  // Garder le regard des témoins au-dessus des choix sans toucher au réglage du joueur.
  if (inspecting) {
    if (!dialogueSpace) {
      dialogueSpace = Math.max(60, $("panel").getBoundingClientRect().top);
      // Garder la caméra dans la clairière, même avec peu de place au-dessus du texte.
      cam.zoom = s.step === 7
        ? Math.min(1, (2.8 * dialogueSpace) / (2.05 * innerHeight))
        : 1;
      cam.setViewOffset(innerWidth, innerHeight, 0,
        (innerHeight - dialogueSpace) / 2, innerWidth, innerHeight);
    }
    if (s.step === 7) {
      elevation = 0.09;
      distance = Math.min(2.8, 2.05 * innerHeight / dialogueSpace);
    } else {
      // Centrer la boucle sur la portion de l’écran laissée par les choix.
      const close = comparingThread;
      const side = close ? 0.14 : 0.36;
      aim.x += side * Math.cos(a - 0.16);
      aim.z -= side * Math.sin(a - 0.16);
      if (close) aim.y += 0.05;
      distance = (close ? 1.15 : 1.92) * innerHeight / dialogueSpace;
    }
  } else if (talk && !inspecting && focus && dist(...speaker) < 3) {
    const washer = speaker[0] === -18 && speaker[1] === 1;
    if (!dialogueSpace) {
      dialogueSpace = Math.max(60, $("panel").getBoundingClientRect().top);
      // Pour voir Bernadette en entier, rester devant le fil à linge.
      cam.zoom = washer
        ? Math.min(1, (10.5 * dialogueSpace) / (9.8 * innerHeight))
        : 1;
      cam.setViewOffset(
        innerWidth,
        innerHeight,
        0,
        (innerHeight - dialogueSpace) / 2,
        innerWidth,
        innerHeight,
      );
    }
    const height = atJose && buddy.visible ? 3.42 : buddy.visible ? 3.9 : 3.2;
    if (atJose && buddy.visible) {
      aim.x = (P.x + buddy.position.x) / 3;
      aim.z = (P.z + buddy.position.z) / 3;
    }
    distance = washer
      ? 10.5
      : Math.max(4.6, (height * innerHeight) / dialogueSpace);
    elevation = buddy.visible ? 0.32 : 0.21;
    aim.y = P.y + 1.12;
    if (washer) {
      aim.set(-18, 3.7, -0.7);
      elevation = 0.06;
      a = 0.43;
    }
  } else if (cam.view?.enabled) {
    cam.zoom = 1;
    cam.clearViewOffset();
    dialogueSpace = 0;
  }
  positionCamera(aim, a, distance + combatView * 0.9, elevation);
  cam.lookAt(aim);
  if (frameTrio) fitConversation(speaker[0],speaker[1]);
  faceRailBadge();
  clearView();
  for (let i in actors) {
    let ob = actors[i];
    ob.rotation.y = Math.atan2(P.x - ob.position.x, P.z - ob.position.z);
  }
  if (inspecting && s.step === 7) actors[7].rotation.y += tagAngle(dt);
  timi.actor.rotation.y = Math.atan2(P.x - timi.at[0], P.z - timi.at[1]);
  if (atTimi || (talk && buddy.visible && focus?.lines && focus.mission !== 3)) {
    // Le témoin se tourne légèrement vers la caméra de Téléplacard.
    const witness = atTimi ? timi.actor : actors[focus.mission];
    const toward = Math.atan2(
      cam.position.x - witness.position.x,
      cam.position.z - witness.position.z,
    );
    const delta = toward - witness.rotation.y;
    witness.rotation.y += 0.55 * Math.atan2(Math.sin(delta), Math.cos(delta));
  }
  companion.rotation.y = Math.atan2(P.x, P.z);
  if (atJose) {
    const toward = Math.atan2(cam.position.x, cam.position.z);
    const turn = toward - companion.rotation.y;
    companion.rotation.y += 0.6 * Math.atan2(Math.sin(turn), Math.cos(turn));
  }
  if (speaking === "Berte" && buddy.visible)
    buddy.userData.arms[1].rotation.z = 1.08 + 0.2 * Math.sin(time * 5);
  companion.rotation.z = speaking === "José" ? 0.075 * Math.sin(time * 5) : 0;
  drawBubbles();
  if (inspecting) sparkleMesh.visible = false;
  else drawSparks();
  lightWorld(P);
  marker.visible =
    mode === "play" &&
    !riding &&
    !stageBoss &&
    !!objective() &&
    !(s.step === 9 && !suitcaseStand.visible) &&
    !(focus === "main" && s.step === 10);
  if (!marker.visible) thread.visible = false;
  const wasVisible = hero.visible;
  if (inspecting) hero.visible = shadow.visible = false;
  if (world.visible) drawButtons();
  r.render(scene, cam);
  if (inspecting) {
    hero.visible = wasVisible;
    shadow.visible = true;
  }
}
window.addEventListener("pagehide", () => {
  retryPendingSave();
  if (mode === "play" && P) {
    saveCheckpoint();
  }
});
let last = performance.now(),
  checkpoint = 0;
function frame(t) {
  const elapsed = (t - last) / 1000;
  const dt = Math.min(0.05, elapsed);
  last = t;
  if (sleeping || document.hidden) {
    invalidateStillScenes();
    quality.reset();
    requestAnimationFrame(frame);
    return;
  }
  gamepad();
  if (r && touch && !document.hidden && mode === "play") {
    if (quality.sample(elapsed)) resize();
  } else quality.reset();
  if (lesson) {
    // La leçon tourne au ralenti et laisse les horloges de la partie en pause.
    lesson.elapsed = (lesson.elapsed || 0) + dt;
    if (lesson.elapsed >= 1/30) {
      drawLesson(lesson.elapsed);
      lesson.elapsed = 0;
    }
  }
  else if (r && (mode === "play" || mode === "talk")) {
    time += dt;
    if (drum) {
      spinFrame(dt);
      mix();
      requestAnimationFrame(frame);
      return;
    }
    if (mode === "play") {
      move(dt);
      hud();
      if (!riding && time > checkpoint) {
        checkpoint = time + 4;
        saveCheckpoint();
      }
    }
    draw(dt);
  }
  mix();
  requestAnimationFrame(frame);
}
ui();
requestAnimationFrame(frame);
import { cables, rails, boardingEnd } from "./cables.mjs";
let riding = null,
  buddy;
const cableHeight = 2.38,
  wheelRadius = 0.23,
  cableRadius = 0.055;
// La distance parcourue le long du câble tient compte de sa courbure.
// Cet échantillonnage unique évite de cumuler une erreur à chaque image.
function cableDistances(rail) {
  const distances = new Float32Array(65);
  const run = Math.hypot(rail.u - rail.x, rail.v - rail.z) / 64;
  let prev = railHeight(rail, 0);
  for (let i = 1; i <= 64; i++) {
    const y = railHeight(rail, i / 64);
    distances[i] = distances[i - 1] + Math.hypot(run, y - prev);
    prev = y;
  }
  return distances;
}
let trolley, twinTrolley, railBadge;
const dockPoints = new Map();
function createRailBadge() {
  const badge = group(world);
  ball(badge, 0x145367, 0, 0, 0, .54, .54, .085);
  ring(badge, gold, 0, 0, .025, .5, .05);
  // Deux chevrons brodés sur le bouton du départ actif.
  for (const x of [-.16, .09])
    for (const sign of [-1, 1])
      box(badge, cream, x, sign * .092, .09, .26, .086, .045, .02)
        .rotation.z = -sign * .83;
  batch(badge);
  badge.visible = false;
  return badge;
}
function faceRailBadge() {
  railBadge.visible = false;
  if (mode !== "play" || focus !== "rail" || riding || stageBoss || duel) return;
  const dock = dockPoints.get(rails.find(a => dist(a.x, a.z) < 1.9));
  if (!dock) return;
  // Dégager le bouton du bois même quand la caméra contourne le mât.
  railBadge.quaternion.copy(cam.quaternion);
  railBadge.position.copy(dock);
  railBadge.translateZ(.23);
  const distance = cam.position.distanceTo(dock);
  railBadge.scale.setScalar(clamp(40 * distance / innerHeight, 1, 1.28));
  railBadge.visible = true;
}
function createTrolley(scale) {
  const rig = group(world);
  const height = 1.46 * scale;
  for (const side of [-1, 1]) {
    const x = side * 0.78 * scale;
    box(rig, wood, x, height + 0.14, 0, 0.11, 0.47, 0.11);
    box(rig, teal, x, height, 0, 0.33, 0.112, 0.125);
    cord(
      rig,
      gold,
      [
        [x, height + 0.33, 0],
        [x * 0.94, 2.03, 0],
        [0, 2.17, 0],
      ],
      0.057,
    );
  }
  const paint = scale === 1 ? 0xea476f : 0x148e94;
  for (const side of [-1, 1]) {
    box(rig, paint, side * 0.132, 2.405, 0, 0.05, 0.61, 0.115, 0.023);
    ball(rig, gold, side * 0.153, 2.665, 0, 0.04, 0.074, 0.074);
  }
  ball(rig, paint, 0, 2.16, 0, 0.166, 0.115, 0.09);
  batch(rig);
  const wheel = group(rig, 0, cableHeight + wheelRadius + cableRadius, 0);
  ring(wheel, ink, 0, 0, 0, wheelRadius - 0.047, 0.047).rotation.y = pi / 2;
  ring(wheel, gold, 0, 0, 0, 0.153, 0.022).rotation.y = pi / 2;
  for (let i = 0; i < 3; i++)
    box(wheel, cream, 0, 0, 0, 0.053, 0.32, 0.034, 0.012).rotation.x =
      (i * pi) / 3;
  ball(wheel, paint, 0, 0, 0, 0.13, 0.08, 0.08);
  rig.userData.wheel = batch(wheel);
  rig.visible = false;
  return rig;
}
function mountTrolley(trolley, rider, t) {
  trolley.position.copy(rider.position);
  trolley.rotation.y = rider.rotation.y;
  const travel = t * 64,
    i = Math.min(63, Math.floor(travel));
  const lengths = riding.distances;
  const distance = T.MathUtils.lerp(lengths[i], lengths[i + 1], travel - i);
  trolley.userData.wheel.rotation.x = distance / wheelRadius;
  trolley.visible = true;
}
function extras() {
  railBadge = createRailBadge();
  trolley = createTrolley(1);
  twinTrolley = createTrolley(0.85);
  let decor = group(world);
  for (const rail of cables) {
    const { x, z, u, v } = rail;
    const points = Array.from({ length: 13 }, (_, index) => {
      const t = index / 12;
      return [
        x + (u - x) * t,
        railHeight(rail, t) + cableHeight,
        z + (v - z) * t,
      ];
    });
    cord(decor, 0x904039, points, cableRadius);
    for (let [a, b] of [
      [x, z],
      [u, v],
    ]) {
      // Le mât reste sur le côté pour dégager la réception des deux chariots.
      const dock = group(decor, a, ground(a, b), b);
      dock.rotation.y =
        Math.atan2(u - x, v - z) + (a === x && b === z ? 0 : pi);
      const departure = rails.find(r => r.x === a && r.z === b);
      dockPoints.set(departure, dock.localToWorld(new V(-1.33, 2.16, 0)));
      box(dock, wood, -1.33, 1.56, 0, 0.18, 3.12, 0.18);
      box(dock, teal, -0.66, 3.09, 0, 1.62, 0.16, 0.23);
      ball(dock, gold, -1.33, 3.24, 0, 0.18);
      ring(dock, gold, 0, 0.012, 0, 1.08, 0.04).rotation.x = pi / 2;
      for (const sign of [-1, 1]) {
        box(
          dock,
          cream,
          sign * 0.215,
          0.022,
          1.46,
          0.58,
          0.038,
          0.14,
          0.01,
        ).rotation.y = sign * 0.65;
      }
    }
  }
  for (let [x, z] of [
    [-26, 3],
    [7, 7],
    [13, 21],
    [-9, -22],
    [23, -21],
    [22, -6],
    [-21, 24],
    [4, -25],
    [-15, -6],
  ]) {
    for (let j = 0; j < 2; j++) {
      let a = group(decor, x + j * 1.49, 0, z + j * 0.54);
      a.rotation.z = j * 0.23;
      for (let k = 0; k < 8; k++) {
        let b = ring(
          a,
          colors[Math.abs(x + j) % 6],
          0,
          0.43 + k * 0.153,
          0,
          0.49,
          0.11,
        );
        b.rotation.x = pi / 2;
      }
      for (let k of [0.25, 1.67]) {
        let b = mesh(
          a,
          new T.CylinderGeometry(0.76, 0.76, 0.19, 20),
          0xe9a455,
          0,
          k,
          0,
        );
      }
    }
  }
  for (let i = 0; i < 42; i++) {
    let x = 11 + ((i * 17.53) % 16),
      z = -27 + ((i * 9.39) % 16);
    const [tx, tz] = missions[7];
    // Les fleurs sont fusionnées dans le décor. Dégager le champ avant la fusion.
    if (Math.hypot(x - tx, z - tz) < 3.7) continue;
    let a = group(decor, x, 0, z);
    a.rotation.z = Math.sin(i) * 0.27;
    box(a, 0x38906a, 0, 0.48, 0, 0.061, 0.99, 0.061);
    flower(a, 0, 1, 0, 0.19);
  }
  for (let i = 0; i < 3; i++) {
    let b = group(decor, -25, 0, -1 + i * 3);
    box(b, colors[i], 0, 1.6, 0, 1.72, 3.2, 1.6, 0.38);
    box(b, cream, 0, 1.3, 0, 1.74, 1.25, 1.62, 0.24);
    flower(b, 0, 1.29, 0.82, 0.29);
    box(b, 0x643a80, 0, 3.28, 0, 1, 0.43, 1);
  }
  batch(decor);
  buddy = sock(world, "#ff88bb", true);
  buddy.scale.setScalar(0.85);
}
let twinPath,
  twinVy = 0,
  twinStride = 0,
  twinGait = 0;
// Les témoins ne bloquent pas les déplacements du joueur, mais Berte
// ne doit pas réapparaître dans leur costume à la reprise.
function witnessAt(x, z) {
  if (
    Math.hypot(x, z) < 1.25 ||
    Math.hypot(x - timi.at[0], z - timi.at[1]) < 1.1
  )
    return true;
  return neighbours.some(({ mission, at }) => {
    const [wx, wz] = at ?? missions[mission];
    return Math.hypot(x - wx, z - wz) < 1.35;
  });
}
function positionTwin() {
  twinPath = twinAside = null;
  twinVy = twinStride = twinGait = 0;
  let fallback = null;
  for (let turn = 0; turn < 8; turn++) {
    const dir = angle + (turn * pi) / 4;
    const x = P.x + 1.7 * Math.cos(dir),
      z = P.z - 1.7 * Math.sin(dir);
    if (Math.max(Math.abs(x), Math.abs(z)) <= 28 && !blocked(x, z)) {
      if (witnessAt(x, z)) {
        fallback ??= new V(x, ground(x, z), z);
        continue;
      }
      buddy.position.set(x, ground(x, z), z);
      return;
    }
  }
  buddy.position.copy(fallback ?? P);
}
// Laisser libre le couloir des tirs. Privilégier le côté où Berte se trouve déjà.
const flank = new V();
function twinSide(p) {
  return (p.x - P.x) * (stageBoss.z - P.z) - (p.z - P.z) * (stageBoss.x - P.x) < 0 ? -1 : 1;
}
function combatFlank(p, side = twinSide(p)) {
  const dx = stageBoss.x - P.x, dz = stageBoss.z - P.z;
  const length = Math.hypot(dx, dz);
  if (length < .35) return P;
  for (const sign of [side, -side]) {
    const x = P.x + sign * 1.7 * dz / length;
    const z = P.z - sign * 1.7 * dx / length;
    if (Math.max(Math.abs(x),Math.abs(z)) > 28 || blocked(x,z) ||
        witnessAt(x,z) || ground(x,z) > P.y + .2) continue;
    flank.set(x,0,z);
    if (!twinWalls.some(w => crosses(p, flank, w))) return flank;
  }
  return P;
}
// Si Berte ne peut plus reculer, suivre le bord disponible jusqu’à
// retrouver l’écart habituel. Garder le côté choisi dans les coins.
let twinAside = null;
const escapePoint = new V();
function sideSpace(p) {
  let best = Infinity, result = null;
  for (const alongX of [true,false]) {
    const offset = alongX ? p.z - P.z : p.x - P.x;
    const reach = Math.sqrt(1.7 ** 2 - offset ** 2);
    for (const sign of [-1,1]) {
      const x = alongX ? P.x + sign * reach : p.x;
      const z = alongX ? p.z : P.z + sign * reach;
      if (Math.max(Math.abs(x),Math.abs(z)) > houseLimit) continue;
      escapePoint.set(x,0,z);
      if (twinWalls.some(w => crosses(p,escapePoint,w) || crosses(P,escapePoint,w))) continue;
      const cost = Math.hypot(x-p.x,z-p.z) + (witnessAt(x,z) ? 4 : 0);
      if (cost >= best) continue;
      best = cost;
      result = {x,z, originX:P.x, originZ:P.z};
    }
  }
  return result;
}
// Le trajet est recalculé seulement si un meuble coupe la ligne entre les sœurs.
function followTwin(dt) {
  const p = buddy.position;
  const gap = dist(p.x, p.z);
  const detour = twinWalls.some((w) => crosses(p, P, w));
  let target = P;
  if (detour) {
    if (!twinPath || dist(twinPath.x, twinPath.z) > 0.45) {
      twinPath = {
        x: P.x,
        z: P.z,
        nodes: planRoute(p, { x: P.x, z: P.z }, twinWalls, 28),
      };
    }
    const nodes = twinPath.nodes;
    while (
      nodes.length > 1 &&
      Math.hypot(nodes[0].x - p.x, nodes[0].z - p.z) < 0.035
    )
      nodes.shift();
    target = nodes[0];
  } else {
    twinPath = null;
    if (stageBoss && gap < 4) target = combatFlank(p);
  }
  if (twinAside && (target !== P || gap >= 1.65 ||
      dist(twinAside.originX,twinAside.originZ) > .35)) twinAside = null;
  if (!twinAside && target === P && gap < 1.55) {
    const scale = 1.7 / (gap || 1);
    escapePoint.set(P.x + (p.x-P.x)*scale,0,P.z + (p.z-P.z)*scale);
    if (gap < .001 || Math.max(Math.abs(escapePoint.x),Math.abs(escapePoint.z)) > houseLimit ||
        twinWalls.some(w => crosses(p,escapePoint,w))) twinAside = sideSpace(p);
  }
  if (twinAside) target = twinAside;
  const dx = target.x - p.x,
    dz = target.z - p.z;
  const distance = Math.hypot(dx, dz);
  const step = target === flank || target === twinAside
    ? Math.min(distance * (1 - Math.exp(-9 * dt)), 7 * dt)
    : detour
    ? Math.min(distance, 10 * dt)
    : clamp((gap - 1.7) * (1 - Math.exp(-6 * dt)), -8 * dt, 12 * dt);
  const direction = distance > 0.001 ? Math.atan2(dx, dz) : buddy.rotation.y;
  const x = clamp(p.x + step * Math.sin(direction), -28, 28);
  const z = clamp(p.z + step * Math.cos(direction), -28, 28);
  const beforeX = p.x,
    beforeZ = p.z;
  // Anticiper une pile sur le trajet. Si le saut démarre tout près du
  // bord, attendre de l'avoir franchi en hauteur avant d'avancer.
  const level = ground(p.x, p.z);
  const next = ground(x, z);
  if (!twinVy && step && dt > 0) {
    const remaining = detour || target === twinAside || target === flank ? distance : Math.abs(gap - 1.7);
    const ahead = Math.sign(step) * Math.min(remaining, Math.abs(step) * 0.27 / dt);
    const rise = Math.max(next, ground(p.x + ahead * Math.sin(direction),
      p.z + ahead * Math.cos(direction))) - level;
    if (rise > 0.12) twinVy = Math.sqrt(42 * (rise + 0.22));
  }
  const height = p.y + dt * (twinVy - 10.5 * dt);
  if (blocked(x, z)) twinPath = null;
  else if (next <= level || next <= height) {
    p.x = x;
    p.z = z;
  }
  const surface = ground(p.x, p.z);
  if (height > surface && (twinVy || level > surface || p.y > surface + 0.14)) {
    p.y = height;
    twinVy -= 21 * dt;
  } else {
    if (twinVy < -3 && gap < 7)
      sound("land", stereoPan(P, p, angle), 0.16 * (1 - gap / 7));
    twinVy = 0;
    p.y = surface;
  }
  const moved = Math.hypot(p.x - beforeX, p.z - beforeZ);
  const beat = Math.floor(twinStride / pi);
  twinStride += moved * 1.95;
  if (!twinVy && beat !== Math.floor(twinStride / pi) && gap < 7)
    sound(
      beat % 2 ? "left" : "right",
      stereoPan(P, p, angle),
      0.055 * (1 - gap / 7),
    );
  twinGait = T.MathUtils.damp(
    twinGait,
    Math.min(1, moved / (dt * 4 || 1)),
    14,
    dt,
  );
  if (!twinVy) p.y += 0.13 * twinGait * Math.abs(Math.sin(twinStride));
  const facing = target === flank && distance < .35
    ? Math.atan2(stageBoss.x - p.x, stageBoss.z - p.z) : direction;
  const turn = facing - buddy.rotation.y;
  buddy.rotation.y +=
    Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-12 * dt));
}
function boardRail(rail, savedTime) {
  if (!rail || riding) return;
  cameraTurn = null;
  shortcut = null;
  delete s.detour;
  // Le joystick et la frappe disparaissent pendant le trajet. Les anciens
  // doigts capturés ne doivent pas déplacer Micheline à la réception.
  resetStick();
  held.finger = held.nextHit = null;
  // Une reprise au départ est déjà attachée, même à la première image.
  const starting = savedTime === undefined;
  const t = savedTime ?? 0;
  if (starting) rememberPosition();
  const heading = Math.atan2(rail.u - rail.x, rail.v - rail.z);
  const relative = Math.atan2(
    Math.sin(angle - heading),
    Math.cos(angle - heading),
  );
  riding = {
    ...rail,
    distances: cableDistances(rail),
    arc: (relative < 0 ? -1 : 1) * 1.25 - relative,
    manual: false,
    id: rails.indexOf(rail),
    t,
    start: P.clone(),
    twin: buddy.position.clone(),
  };
  jumpBuffer = 0;
  vy = jumps = attack = dash = spell = inv = gait = twinVy = twinGait = 0;
  hero.visible = true;
  hero.rotation.z = hero.children[0].rotation.y = 0;
  shield.visible = halo.visible = false;
  twinPath = twinAside = null;
  if (starting) {
    saveCheckpoint();
    // Le déclic vient du mât puis la poulie suit le sens du câble.
    const mast = dockPoints.get(rail);
    const destination = { x: rail.u, z: rail.v };
    sound("swish", mast ? stereoPan(P, mast, angle) : 0, 0.66, 0);
    sound("slide", 0, 0.74, stereoPan(P, destination, angle) * .68);
  }
}
function railHeight(rail, t) {
  // sin(π) laisse sinon une hauteur résiduelle interprétée comme un saut.
  if (t === 1) return ground(rail.u, rail.v);
  return (
    T.MathUtils.lerp(ground(rail.x, rail.z), ground(rail.u, rail.v), t) +
    3.6 * Math.sin(pi * t)
  );
}
function railPoint(out, rail, start, t) {
  const blend = T.MathUtils.smoothstep(rail.t, 0, boardingEnd);
  const x = rail.x + (rail.u - rail.x) * t,
    z = rail.z + (rail.v - rail.z) * t;
  out.set(x, railHeight(rail, t), z).lerp(start, 1 - blend);
}
function travel(dt) {
  if (riding) {
    const a = riding;
    const before = a.t;
    a.t = Math.min(1, a.t + dt * railSpeed);
    railPoint(P, a, a.start, a.t);
    hero.position.copy(P);
    hero.rotation.y = Math.atan2(a.u - a.x, a.v - a.z);
    shadow.position.set(P.x, ground(P.x, P.z) + 0.019, P.z);
    mountTrolley(trolley, hero, a.t);
    if (buddy.visible) {
      const twinT = Math.max(0, a.t - 0.07);
      railPoint(buddy.position, a, a.twin, twinT);
      buddy.rotation.y = hero.rotation.y;
      mountTrolley(twinTrolley, buddy, twinT);
    }
    // Un seul passage sonore au sommet, même après une reprise à mi-parcours.
    if (before < 0.54 && a.t >= 0.54) {
      const pan = stereoPan(P, { x: a.u, z: a.v }, railYaw());
      sound("descent", pan * 0.72, 0.42, 0);
    }
    if (a.t >= 1) {
      riding = null;
      trolley.visible = twinTrolley.visible = false;
      landing = 1;
      sound("land", 0, 0.55);
      saveCheckpoint();
    }
    return true;
  }
  if (s.step === 12 && world.visible) followTwin(dt);
  else buddy.visible = false;
  return false;
}
function radar(target) {
  let el = $("radar"),
    ctx = el.getContext("2d");
  ctx.clearRect(0, 0, 180, 180);
  ctx.save();
  ctx.translate(90, 90);
  ctx.rotate(railYaw());
  function dot(x, z, c, r) {
    ctx.beginPath();
    ctx.arc((x - P.x) * 3.3, (z - P.z) * 3.3, r, 0, tau);
    ctx.fillStyle = c;
    ctx.fill();
  }
  if (world.visible) {
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++) {
        ctx.fillStyle = "#ffefd322";
        ctx.fillRect(
          (18 * i - P.x - 7) * 3.3,
          (18 * j - P.z - 7) * 3.3,
          46,
          46,
        );
      }
    for (let a of stars)
      if (a.visible) dot(a.position.x, a.position.z, "#ffd262", 3.3);
    for (let f of foes) if (f.a.visible) dot(f.x, f.z, "#fa5379", 6);
    for (let a of rails) dot(a.x, a.z, "#68eacb", 5);
  }
  if (target) dot(target[0], target[1], "#ff94cb", 8);
  ctx.restore();
  ctx.beginPath();
  ctx.moveTo(90, 77);
  ctx.lineTo(99, 101);
  ctx.lineTo(90, 97);
  ctx.lineTo(81, 101);
  ctx.fillStyle = "#fff";
  ctx.fill();
}
let drum = null;
let spinSet = null;
const laneButtons = [...document.querySelectorAll("[data-lane]")];
for (const b of laneButtons) {
  const choose = () => {
    if (mode === "play" && drum) selectLane(Number(b.dataset.lane));
  };
  b.onpointerdown = choose;
  directActivation(b, choose);
}
function showLanes(current, next) {
  const aim = drum.target;
  if (drum.lane === current && drum.next === next && drum.aim === aim) return;
  drum.lane = current;
  drum.next = next;
  drum.aim = aim;
  for (const b of laneButtons) {
    const lane = Number(b.dataset.lane);
    const selected = String(lane === current);
    b.classList.toggle("aim", lane === aim && lane !== current);
    const label = laneNames[lane + 1] +
      (lane === next ? " · prochain anneau" : "") +
      (lane === aim && lane !== current ? " · en route" : "");
    if (b.getAttribute("aria-label") !== label) b.setAttribute("aria-label", label);
    if (b.getAttribute("aria-pressed") !== selected)
      b.setAttribute("aria-pressed", selected);
    if (b.classList.contains("next") !== (lane === next))
      b.classList.toggle("next", lane === next);
  }
}
function spinResult() {
  showProof(next);
}
function spinLoss() {
  const leave = () => {
    delete s.spin;
    save();
    play();
  };
  panel(
    "Quel essorage !",
    "<p>Aligne-toi avec les anneaux dorés ou saute par-dessus les blocs.</p>",
    [
      ["Réessayer", beginSpin],
      [
        "Mode histoire",
        () => {
          s.spin.story = true;
          save();
          spinResult();
        },
      ],
      ["Sortir du tambour", leave],
    ],
    leave,
  );
}
const laneNames = ["Gauche", "Centre", "Droite"];
function ringPreview(state) {
  const lane = ringLanes[state.passed];
  if (lane == null) return "";
  const next = state.race ? -lane : lane;
  const x = state.motion?.x ?? state.x;
  const current = Math.round(x / 2);
  const who = state.race ? "Berte" : "Micheline";
  const target = state.motion?.target ?? state.target;
  const moving = target != null && target !== current;
  const direction = moving ? laneNames[target + 1] : "";
  // Hors du tambour, les sauts actifs appartiennent à la maison.
  const used = state === drum ? jumps : state.motion?.jumps ?? 0;
  const speed = state === drum ? vy : state.motion?.vy ?? 0;
  const jumpHint = used === 2 ? "Attends le sol" : used === 1 ? "Encore 1 saut" : "2 sauts";
  const phase = used ? (speed > 0 ? "Montée" : "Descente") : "Au sol";
  const description = who + " · " + laneNames[current+1] +
    (moving ? ". Direction choisie · " + direction : "") +
    ". Prochain anneau · " + laneNames[next+1] + ". " + phase + ". " + jumpHint;
  const cells = laneNames.map((name, i) => {
    const aim = i === next + 1;
    const here = i === current + 1;
    const chosen = moving && i === target + 1;
    return '<button data-resume-lane="'+(i-1)+'" aria-pressed="'+
      (i===1+(target??current))+'" class="' + (aim ? "goldLane " : "") +
      (here ? "here" : chosen ? "chosen" : "") + '">' + name + '</button>';
  });
  return '<div class="ringPreview" role="group" aria-label="' + description +
    '"><small><i></i> ' + who + (moving ? " → " + direction : "") +
    ' · <strong>' + (used ? (speed > 0 ? "↑ " : "↓ ") : "") + jumpHint +
    '</strong></small><div>' + cells.join("") + '</div></div>';
}
// Le choix en pause ne fait avancer ni le saut ni le décompte.
function spinTime(state) {
  return state.motion?.t ?? (state.passed ? (12 + (state.passed - 1) * 10) / 7 : 0);
}
function bindPausedLanes(card) {
  const state = drum || s.spin;
  const resume = card.querySelector(":scope > button");
  const choose = lane => {
    // Les anciennes sauvegardes n’ont que le dernier passage et la piste.
    const motion = drum || (state.motion ??= {
      t: spinTime(state),
      x: state.x, y: 0, vy: 0, jumps: 0, target: null,
    });
    if (motion.target !== lane || (!state.race && !saveStatus.progress)) {
      motion.target = lane;
      if (!state.race) {
        if (drum) saveCheckpoint();
        else save();
        if (saveStatus.conflict) return saveConflict(drum ? resumeDrum : resumeSpin);
        card.querySelector("[data-save-warning]")?.remove();
        const warning = saveWarning();
        if (warning) resume.insertAdjacentHTML("beforebegin",warning);
        else card.querySelector("[data-save-retry]")?.remove();
      }
      sound("tick", lane * .6, .46);
      card.querySelector(".ringPreview").outerHTML = ringPreview(state);
      connect();
    }
    resume.focus();
  };
  function connect() {
    for (const button of card.querySelectorAll("[data-resume-lane]"))
      button.onclick = () => choose(Number(button.dataset.resumeLane));
  }
  connect();
  flipNote = dir => {
    const motion = drum || state.motion || state;
    choose(clamp((motion.target ?? Math.round(motion.x / 2)) + dir, -1, 1));
  };
}
// La position dans le tambour et celle dans la maison sont indépendantes.
// La pause a déjà mémorisé le saut, la piste visée et le temps de course.
function parkSpin(){
  s.pausedSpin=s.spin;
  delete s.spin;
  if(drum)leaveDrum();
  saveCheckpoint();
  play();
  hud();
}
function resumeSpin() {
  const state = s.spin;
  if (state.miss === 5) return state.story ? spinResult() : spinLoss();
  if (state.passed === 12) return spinResult();
  const resume = () => beginSpin(state);
  panel(
    "Le tambour infernal",
    "<p>" +
      state.passed +
      " / 12 passages franchis · " +
      (5 - state.miss) +
      (state.miss === 4 ? " cœur</p>" : " cœurs</p>") + ringPreview(state),
    [
      ["Continuer l’essorage", resume],
      ["Repartir du début", () => panel(
        "Repartir du début ?",
        "<p>Les "+state.passed+" passages franchis seront remis à zéro.</p>",
        [["Garder ma course",resumeSpin],["Recommencer",beginSpin]],
        resumeSpin,
      )],
    ],
    parkSpin,
  );
}
function createSpinSet() {
  let room = new T.Scene(),
    roller = group(room, 0, 4, 0),
    obstacles = [];
  room.background = new T.Color(0xc7b3f6);
  room.fog = new T.Fog(0x9b85dd, 8, 36);
  let light = new T.DirectionalLight(0xffefd8, 2.1);
  light.position.set(-5, 9, 3);
  room.add(light, new T.HemisphereLight(0xffe6ed, 0x8977ef, 2));
  let shell = new T.CylinderGeometry(5, 5, 45, 36, 1, true);
  mesh(
    roller,
    shell,
    new T.MeshStandardMaterial({
      color: 0x84b7c8,
      side: T.DoubleSide,
      metalness: 0.22,
    }),
    0,
    0,
    -13,
  ).rotation.x = pi / 2;
  for (let i = 0; i < 16; i++) {
    let a = (i * tau) / 16;
    box(
      roller,
      i % 4 ? 0x467c9e : 0xffe5a5,
      4.9 * Math.sin(a),
      4.9 * Math.cos(a),
      -13,
      0.26,
      0.18,
      43,
    );
  }
  for (let i = 0; i < 14; i++)
    ring(roller, 0xb6dfef, 0, 0, 6 - i * 3, 4.91, 0.094);
  const glow = new T.MeshBasicMaterial({ color: 0xffedbd });
  for (let j = 0; j < 8; j++) {
    const a = (j * pi) / 4;
    for (let k = 0; k < 6; k++)
      box(
        roller,
        glow,
        4.76 * Math.sin(a),
        4.76 * Math.cos(a),
        2 - k * 6,
        0.16,
        0.16,
        1.35,
        0.065,
      );
  }
  batch(roller);
  const track = group(room);
  for (const i of [-1, 0, 1])
    box(
      track,
      i === 0 ? 0x687bb5 : 0x556698,
      i * 2,
      -0.24,
      -13,
      1.99,
      0.43,
      44,
    );
  for (const x of [-3, -1, 1, 3])
    box(track, 0xc8f6ff, x, 0, -13, 0.061, 0.061, 44);
  for (const side of [-1, 1]) {
    box(track, 0x2a417d, side * 3.15, -0.05, -13, 0.31, 0.44, 44);
    box(track, glow, side * 3.14, 0.17, -13, 0.12, 0.047, 44);
  }
  batch(track);
  const tread = group(room);
  for (let k = 0; k < 30; k++)
    for (const x of [-2.84, 2.84])
      box(tread, 0xffdaab, x, 0.012, 7 - k * 1.5, 0.056, 0.02, 0.6, 0.01);
  batch(tread);
  const footprint = shadow.clone();
  room.add(footprint);
  let body = sock(room, hero.userData.color, true);
  body.rotation.y = pi;
  for (let i = 0; i < 12; i++) {
    let a = group(room, 0, 0, -12 - i * 10);
    const safe = ringLanes[i];
    for (let x = -1; x <= 1; x++) {
      if (x === safe) {
        ring(a, gold, x * 2, 1, 0, 0.59, 0.105);
        ring(a, glow, x * 2, 1, 0.075, 0.59, 0.026);
        for (const k of [-1, 1])
          for (let j = 0; j < 3; j++)
            box(
              a,
              glow,
              x * 2 + 0.27 * k,
              0.031,
              0.65 + j * 0.6,
              0.67,
              0.045,
              0.13,
              0.018,
            ).rotation.y = -k * 0.52;
        continue;
      }
      box(a, "#dd4581", x * 2, 0.55, 0, 1.81, 1.12, 1.2, 0.27);
      box(a, cream, x * 2, 0.59, 0, 1.83, 0.15, 1.23);
      for (const k of [-1, 1]) {
        box(a, 0xaa275e, x * 2 + k * 0.56, 0.56, 0.625, 0.15, 1, 0.044, 0.02);
        box(a, cream, x * 2 + k * 0.56, 0.56, 0.658, 0.064, 0.8, 0.02, 0.01);
      }
      ball(a, 0x931847, x * 2, 0.59, 0.64, 0.24, 0.24, 0.05);
      for (const k of [-1, 1])
        box(
          a,
          cream,
          x * 2,
          0.59,
          0.705,
          0.31,
          0.057,
          0.032,
          0.014,
        ).rotation.z = (k * pi) / 4;
    }
    obstacles.push({ a: batch(a), safe, passed: false });
  }
  const laneLight = mesh(
    room,
    new T.PlaneGeometry(1.83, 1),
    new T.MeshBasicMaterial({
      color: 0xffd468,
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
    }),
    0,
    0.007,
    0,
  );
  laneLight.rotation.x = -pi / 2;
  laneLight.castShadow = laneLight.receiveShadow = false;
  const spray = effectBatch(
    26,
    new T.OctahedronGeometry(1),
    new T.MeshBasicMaterial(),
  );
  room.add(spray);
  spray.visible = false;
  // En mode réduit, un cercle fixe remplace la gerbe de mousse.
  const halo = mesh(room, new T.RingGeometry(0.57, 0.76, 28),
    new T.MeshBasicMaterial({transparent:true, depthWrite:false}), 0, 0.047, 0);
  halo.rotation.x = -pi / 2;
  halo.visible = halo.castShadow = halo.receiveShadow = false;
  return { room, roller, obstacles, body, tread, footprint, laneLight, spray, halo };
}
// Un point avant mène de Berte à l’anneau de l’exercice. Une seule
// géométrie pour toutes les mailles, créée au premier entraînement.
function guideStitches(d, gate, gap) {
  if (!d.race?.drill || !gate || gap < 2) {
    if (spinSet.stitches) spinSet.stitches.visible = false;
    return;
  }
  const path = spinSet.stitches ??= effectBatch(20, new T.SphereGeometry(1,8,5),
    new T.MeshBasicMaterial({color:0x82fff1}), d.room);
  path.visible = true;
  const dx = 2 * gate.safe - d.x;
  const length = gap - 1.36;
  const count = Math.min(20, Math.ceil(Math.hypot(length,dx) / .58));
  path.count = count;
  for(let i=0;i<count;i++){
    const u = (i+.5)/count;
    const slope = dx * 6*u*(1-u);
    transform.position.set(d.x + dx*u*u*(3-2*u),.064,-.54-length*u);
    transform.rotation.set(0,-Math.atan2(slope,length),0);
    transform.scale.set(.064,.035,.34*Math.hypot(slope,length)/count);
    transform.updateMatrix();
    path.setMatrixAt(i,transform.matrix);
  }
  path.instanceMatrix.needsUpdate = true;
}
function spinFeedback(d, distance) {
  const gate = d.obstacles[d.passed];
  const gap = 12 + d.passed * 10 - distance;
  guideStitches(d,gate,gap);
  const strip = d.laneLight;
  strip.visible = !!gate && gap > 0.25;
  if (strip.visible) {
    strip.position.set(gate.safe * 2, 0.007, -gap / 2);
    strip.scale.y = gap;
    strip.material.opacity =
      0.28 + 0.32 * (1 - T.MathUtils.smoothstep(gap, 1, 8));
  }
  // Même horloge que les obstacles pour figer la gerbe pendant une pause.
  const t = d.t - d.burstAt;
  const spray = d.spray;
  const active = t >= 0 && t < 0.54;
  d.halo.visible = active && reducedMotion.matches;
  if (d.halo.visible) {
    d.halo.position.x = d.burstX;
    d.halo.material.color.copy(spray.material.color);
    d.halo.material.opacity = 1 - T.MathUtils.smoothstep(t, 0.24, 0.54);
  }
  spray.visible = active && !d.halo.visible;
  if (!spray.visible) return;
  for (let i = 0; i < spray.count; i++) {
    const a = i * 2.4;
    const speed = 1.35 + (i % 5) * 0.51;
    const radius = 0.43 + t * speed;
    const size = (0.055 + 0.014 * (i % 3)) * (1 - (t / 0.54) ** 2);
    transform.position.set(
      d.burstX + Math.cos(a) * radius,
      Math.max(0.09, 1 + Math.sin(a) * radius + t * (2.6 - 6.5 * t)),
      t * (1.5 + (i % 4)) - 0.2,
    );
    transform.rotation.set(a, 7 * t, a + 5 * t);
    transform.scale.set(size, size * 1.7, size);
    transform.updateMatrix();
    spray.setMatrixAt(i, transform.matrix);
  }
  spray.instanceMatrix.needsUpdate = true;
}
function raceRules() {
  panel(
    "Le sprint de Berte",
    '<p class="sprintText">« Après Tahiti, je surfe sur la mousse ! »</p><p>'+
      (lastPad ? "Croix ou L1/R1 pour changer de piste. A pour sauter." :
       touch ? "Touche la piste dorée. Glisse vers le haut pour sauter." :
       "Flèches pour changer de piste. " + keyLabel("jump") + " pour sauter.")+
      " 12 anneaux pour la couronne !</p>",
    [
      ["Lancer le sprint", startRace],
      ...(s.bestRings===12 ? [["Remise des fleurs",()=>crownShow(raceRules)]] : []),
      ...(s.bestMisses ? [["Revoir mes erreurs",()=>reviewSprint(s.bestMisses,0,raceRules)]] : []),
      ["Retour aux défis", rematches],
    ],
    rematches,
  );
}
function startRace() {
  if (s.step !== 12 || drum || duel || riding || stageBoss) return;
  saveCheckpoint();
  beginSpin(undefined, { score: 0, vy, jumps, misses: [], lastX: 0 });
}
// En fenêtre étroite, conserver les pistes latérales dans le champ.
function drumZoom() {
  return Math.min(1, cam.aspect / .8);
}
function leaveDrum() {
  const race = drum.race;
  if (spinSet.stitches) spinSet.stitches.visible = false;
  drum = null;
  if (cam.zoom !== 1) {
    cam.zoom = 1;
    cam.updateProjectionMatrix();
  }
  $("quest").style.removeProperty("--gate");
  hideControl("lanes", true);
  vy = race?.vy ?? 0;
  jumps = race?.jumps ?? 0;
  $("radar").hidden = $("book").hidden = false;
  document.querySelectorAll("[data-a]").forEach((b) => (b.hidden = false));
}
// Inverse de la distance accélérée du sprint. Le même instant sert au
// jugement du contact et au départ d’un exercice sur le passage précédent.
function sprintTime(distance) {
  return (2 * distance) / (7 + Math.sqrt(49 + distance / 2));
}
function sprintHint(gate, outcome, lane) {
  if (outcome.hit) return "Bravo, Berte ! Anneau attrapé.";
  const goal = 2 * lane;
  const from = gate.startX - goal, to = outcome.x - goal;
  const direction = to > 0 ? "à gauche" : "à droite";
  const event = outcome.jumped ? "Bloc évité !" : "Bloc touché.";
  // Les deux positions suffisent pour repérer un dépassement, mais
  // ne disent pas quand le joueur a commencé à se déplacer.
  if (Math.abs(from) <= .95) return event + " Reste sur ta piste.";
  if (from * to < 0) return event + " Arrête-toi au centre.";
  if (Math.abs(to) < 1.15) return event + " Un peu plus " + direction + ".";
  return event + " Vise plus " + direction + ".";
}
function reviewSprint(misses, index, back, result = null, slowFocus = false) {
  const gate = misses[index];
  const lane = -ringLanes[gate.i];
  const move = delta => {
    const slowSelected = document.activeElement === $("panel").querySelectorAll("button")[1];
    reviewSprint(misses, (index + delta + misses.length) % misses.length, back, null, slowSelected);
  };
  const practice = (slow=false) => {
    const again = outcome => reviewSprint(misses, index, back, outcome, slow);
    const t = gate.i ? sprintTime(ringDistance(gate.i - 1)) : 0;
    const motion = { t, x: gate.startX, y: 0, vy: 0, jumps: 0, target: null };
    beginSpin({ passed: gate.i, miss: 0, x: motion.x, motion },
      { score: 0, vy, jumps, drill: { gate, again, slow } });
  };
  const outcome = result || gate;
  const hint = sprintHint(gate, outcome, lane);
  const lanes = laneNames.map((name,i) => {
    const goal = lane === i-1;
    const here = Math.round(outcome.x/2) === i-1;
    return '<span class="'+(goal?"goldLane ":"")+(here?"here":"")+'">'+name+'</span>';
  }).join("");
  panel("Anneau "+(gate.i+1)+" sur 12",
    '<p role="status">'+hint+'</p><div class="ringPreview" role="img" aria-label="Berte à la piste '+
    laneNames[Math.round(outcome.x/2)+1]+', anneau à la piste '+laneNames[lane+1]+
    '"><small><i></i> Berte · Cercle doré à viser</small><div>'+lanes+'</div></div>',
    [["S’entraîner",practice], ["Ralenti",()=>practice(true)],
      ...(misses.length>1 ? [["Suivant",()=>move(1)]] : []),
      [back===raceRules ? "Retour" : "Bilan",back]],back);
  if (lastPad && slowFocus) $("panel").querySelectorAll("button")[1].focus();
  if (misses.length>1) {
    $("panel").classList.add("several");
    flipNote=move;
  }
  // Après un balayage rapide, Chromium peut livrer les deux événements
  // pointeur sans produire le clic. Chaque action remplace cette carte.
  for (const button of $("panel").querySelectorAll("button")) {
    button.onpointerdown = e => {
      if (e.pointerType === "touch" && e.isPrimary && !sleeping && !document.hidden)
        drillTap = { button, id: e.pointerId, x: e.clientX, y: e.clientY };
    };
    button.onpointercancel = e => {
      if (drillTap?.id === e.pointerId) drillTap = null;
    };
    button.onpointerup = e => {
      const press = drillTap;
      if (press?.button !== button || press.id !== e.pointerId) return;
      if (Math.hypot(e.clientX-press.x, e.clientY-press.y) >= 14 ||
          document.elementFromPoint(e.clientX,e.clientY) !== button) {
        drillTap = null;
        return;
      }
      // Un clic natif, un changement d’écran ou une veille annule ce rappel.
      requestAnimationFrame(() => {
        if (drillTap === press && !sleeping && !document.hidden && button.isConnected)
          button.click();
      });
    };
  }
}
function raceResult(race, finished) {
  const { score, misses } = race;
  const record = finished && score > (s.bestRings ?? 0);
  if (record) {
    s.bestRings = score;
    if (misses.length) s.bestMisses = misses;
    else delete s.bestMisses;
    dressBerte(buddy);
    save();
  } else if (finished && score > 0 && score === s.bestRings && misses.length && !s.bestMisses) {
    // Premier sprint à égalité après une mise à jour sans historique.
    s.bestMisses = misses;
    save();
  }
  const show = () => challengeResult(
    finished ? "Arrivée du sprint" : "Un peu trop de mousse !",
    '<p class="sprintText">' +
      score +
      " / 12 anneaux · " +
      (record ? "Nouveau record !" : "Record · " + (s.bestRings ?? 0) + "/12") +
      "</p><p>" +
      (score === 12
        ? record
          ? "Micheline · « Douze sur douze ! J’ai tressé ces fleurs de Tahiti pour toi, championne ! »"
          : "Bernadette · « Douze sur douze ! Qui dit que je perds les chaussettes ? »"
        : finished
          ? "Berte · « Je crois que mes fleurs ont le mal de mer. »"
          : "Berte · « Même à Tahiti, les vagues étaient plus petites ! »") +
      "</p>",
    [
      ["Réessayer", startRace],
      ...(misses.length ? [["Anneaux manqués",()=>reviewSprint(misses,0,show)]] : []),
      ...(score===12 ? [["Remise des fleurs",()=>crownShow(show)]] : []),
      ["Autres défis", rematches],
      ["Retour à la maison", play],
    ],
  );
  show();
}
function beginSpin(state = { passed: 0, x: 0, miss: 0 }, race = null) {
  play();
  // La scène de Bernadette occupe seulement le haut de l’écran.
  // Le tambour reprend toute la fenêtre avant même son premier rendu.
  cam.zoom = drumZoom();
  cam.clearViewOffset();
  spinSet ??= createSpinSet();
  if (race) spinSet.berte ??= sock(spinSet.room, "#ff88bb", true);
  spinSet.body.visible = !race;
  if (spinSet.berte) spinSet.berte.visible = !!race;
  const body = race ? spinSet.berte : spinSet.body;
  if (race) dressBerte(body);
  else dressSatchel(body);
  body.rotation.y = pi;
  for (const [i, obstacle] of spinSet.obstacles.entries()) {
    obstacle.normal ??= obstacle.safe;
    obstacle.a.scale.x = race ? -1 : 1;
    obstacle.safe = obstacle.normal * obstacle.a.scale.x;
    obstacle.passed = i < state.passed;
    obstacle.announced = obstacle.passed;
  }
  const motion = state.motion;
  const t = spinTime(state);
  if (!race) {
    delete s.program;
    delete s.startLane;
    s.spin = { ...state };
    saveCheckpoint();
  }
  drum = {
    ...spinSet,
    body,
    race,
    passed: state.passed,
    t,
    x: motion?.x ?? state.x,
    y: motion?.y ?? 0,
    miss: state.miss,
    target: motion?.target ?? null,
    ready: motion || race ? 1.5 : 0,
  };
  mapAccess(false);
  hideControl("lanes", false);
  showLanes(Math.round(drum.x / 2), drum.obstacles[state.passed]?.safe);
  vy = motion?.vy ?? 0;
  jumps = motion?.jumps ?? 0;
  $("radar").hidden = $("book").hidden = true;
  hideControl("prompt", true);
  label("boss", "");
  hideControl("quest", false);
  document
    .querySelectorAll("[data-a]:not([data-a=jump])")
    .forEach((b) => (b.hidden = true));
}
// Un seul changement de chiffre par demi-seconde, même à 1,000000000000001 s.
const startBeat = seconds => Math.ceil(seconds * 2 - 1e-9);
function spinFrame(dt) {
  hideControl("mobile", !touch || lastPad);
  let d = drum;
  // Le son avance aussi pendant les 1,5 s où la course reste immobile.
  if (d.quietFor > 0) d.quietFor = Math.max(0, d.quietFor - dt);
  // Rappeler la direction pendant le décompte si le signal a précédé la pause.
  const reminder = d.ready > 0.75 && d.ready - dt <= 0.75;
  if (d.ready > 0) {
    // L’image qui traverse zéro contient déjà un morceau de course.
    const previous = d.ready;
    const balance = dt - previous;
    d.ready = balance < -1e-9 ? -balance : 0;
    // Le rappel latéral tombe entre deux coups centraux, à 0,75 s.
    if (dt > 0 && (previous === 1.5 || startBeat(previous) !== startBeat(d.ready))) {
      if (d.ready) sound("tock", 0, 0.24);
      else sound("tick", 0, 0.36);
    }
    dt = balance > 1e-9 ? balance : 0;
    if (!d.ready && d.jumpQueued) {
      d.jumpQueued = false;
      act("jump");
    }
  }
  // Seul le temps de simulation après le décompte est ralenti. Ainsi
  // trajectoire, vitesse latérale et jugement utilisent la même horloge.
  const slow = d.race?.drill?.slow;
  if (slow) dt *= .6;
  const waiting = d.ready > 0;
  const startTime = d.t, startX = d.x, startY = d.y, startVy = vy;
  d.t += dt;
  const stable = reducedMotion.matches;
  d.roller.rotation.z = stable ? 0 : d.t * 1.35;
  // Certaines manettes envoient la croix à la fois sur HAT et sur X.
  // Un seul appui doit toujours déplacer Berte d’une seule piste.
  const stickX = pad?.axes[0] ?? 0;
  if (pad?.buttons[14]?.pressed || pad?.buttons[15]?.pressed)
    d.ignoreStick = true;
  else if (Math.abs(stickX) <= 0.2) d.ignoreStick = false;
  let steer =
    (keys.ArrowRight || keys.KeyD ? 1 : 0) -
    (keys.ArrowLeft || keys.KeyA ? 1 : 0) +
    axis[0] +
    (d.ignoreStick ? 0 : singleAxis(stickX));
  // Pendant le décompte, un axe encore incliné ne doit pas annuler la
  // piste mémorisée avant que la joueuse puisse réellement se déplacer.
  if (steer && dt > 0) d.target = null;
  if (d.target != null && dt > 0) steer = (2 * d.target - d.x) / (dt * 6.7);
  steer = clamp(steer, -1, 1);
  d.x = clamp(d.x + steer * dt * 6.7, -2.36, 2.36);
  if (!waiting) d.y = advanceJump(d.y, 0, dt);
  if (touch && !lastPad) jumpFeedback();
  d.body.position.set(d.x, stable ? d.y : d.y + 0.065 * Math.abs(Math.sin(d.t * 12)), 0);
  const stride = d.t * 12;
  const airborne = d.y > 0;
  const recoil = stable ? 0 : Math.max(0, (d.hitUntil ?? 0) - d.t) / 0.32;
  d.body.rotation.z = steer * 0.12 + recoil * 0.2 * Math.sin(recoil * tau);
  d.body.rotation.x = -0.08 + recoil * 0.33;
  d.body.userData.arms.forEach((arm, i) => {
    const side = i ? 1 : -1;
    arm.rotation.z = side * (airborne ? 1.2 : 0.1);
    arm.rotation.x = side * (airborne ? 0.13 : 0.78 * Math.sin(stride));
  });
  d.footprint.position.set(d.x, 0.036, 0);
  const size = 1.74 + Math.min(d.y, 3) * 0.3;
  d.footprint.scale.set(size, 1, size);
  const distance = d.t * 7 + (d.race ? 0.125 * d.t * d.t : 0);
  // Distance parcourue dans les 900 ms précédant le contact, accélération comprise.
  const lead = d.race ? (7 + 0.25 * d.t) * 0.9 + 0.125 * 0.9 ** 2 : 6.3;
  d.tread.position.z = distance % 1.5;
  for (let [i, o] of d.obstacles.entries()) {
    // Un seul anneau à lire et à entendre pendant un exercice.
    if (d.race?.drill && i !== d.race.drill.gate.i) {
      o.a.visible = false;
      continue;
    }
    let z = distance - 12 - i * 10;
    o.a.position.z = z;
    // Les blocs passent sous le tapis après le contact, devant la caméra.
    o.a.position.y = -2 * T.MathUtils.smoothstep(z, -0.24, 0.84);
    o.a.visible = z > -32 && z < 0.84;
    const gateDistance = ringDistance(i);
    if (!o.passed && gateDistance - distance <= lead && (reminder || (!waiting && !o.announced))) {
      o.announced = true;
      d.quietFor = 0.38;
      sound("beacon", o.safe * 0.85, 0.57);
    }
    if (!o.passed && distance >= gateDistance) {
      o.passed = true;
      // Juger au franchissement, puis sauvegarder la position en fin d’image.
      // Le sprint accélère selon distance = 7t + t²/8.
      const crossing = d.race
        ? sprintTime(gateDistance)
        : gateDistance / 7;
      const elapsed = clamp(crossing - startTime, 0, dt);
      const contactX = clamp(startX + steer * elapsed * 6.7, -2.36, 2.36);
      const contactY = startY + elapsed * (startVy - 10.5 * elapsed);
      const inLane = Math.abs(o.safe * 2 - contactX) <= 0.95;
      if (inLane || contactY < 1.07) {
        d.burstAt = crossing;
        d.burstX = inLane ? 2 * o.safe : contactX;
        d.spray.material.color.setHex(inLane ? 0xffec78 : 0xff6387);
      }
      if (!inLane && contactY < 1.07) {
        d.miss++;
        d.hitUntil = crossing + 0.32;
        vibrate();
        sound("bump", contactX * 0.29, 0.82);
      } else if (inLane) {
        sound(i === 11 ? "magic" : "ring", o.safe * 0.58, 0.75);
      } else sound("swish", contactX * 0.29, 0.47);
      d.passed = i + 1;
      if (d.race) {
        if (d.race.drill) {
          leaveDrum();
          return d.race.drill.again({ hit: inLane, jumped: contactY >= 1.07, x: contactX });
        }
        if (inLane) d.race.score++;
        else d.race.misses?.push({ i, startX: d.race.lastX, x: contactX, jumped: contactY >= 1.07 });
        d.race.lastX = contactX;
      } else {
        s.spin = { passed: d.passed, miss: d.miss, x: d.x };
        // Si Android interrompt le processus avant la pause, conserver le
        // saut ou le changement de piste du dernier anneau franchi.
        if (d.miss === 5 || d.passed === 12) save();
        else saveCheckpoint();
      }
    }
  }
  // Compte à rebours visuel du signal, également disponible sans son.
  const gate = d.obstacles[d.passed];
  const gap = ringDistance(d.passed) - distance;
  const remaining = gate?.announced
    ? Math.ceil(20 * clamp(gap / lead, 0, 1))
    : 0;
  if (remaining !== d.remaining) {
    d.remaining = remaining;
    $("quest").style.setProperty("--gate", String(remaining / 20));
  }
  spinFeedback(d, distance);
  const nextLane = d.obstacles[d.passed]?.safe;
  if (touch && !lastPad) showLanes(Math.round(d.x / 2), nextLane);
  label(
    "quest",
    (d.race?.drill ? "<b>Essai · "+(d.passed+1)+"/12</b><br>" : d.race
      ? "<b>Sprint · " + d.race.score + "/12</b><br>"
      : "<b>Le tambour infernal</b><br>") +
      (nextLane == null
        ? "Arrivée !"
        : "Anneau · " + laneNames[nextLane + 1]),
    "innerHTML",
  );
  label(
    "guide",
    waiting
      ? "Prêt · " + Math.max(1, startBeat(d.ready))
      : slow ? "60 %" : d.race?.drill ? "Essai" : Math.round(clamp(distance / 126, 0, 1) * 100) + " %",
  );
  label("life", d.race?.drill ? (slow ? "Ralenti" : "Normal") : "♥".repeat(Math.max(0, 5 - d.miss)) || "Oups !");
  label(
    "tip",
    touch && !lastPad
      ? ""
      : waiting && d.target != null && d.target !== Math.round(d.x / 2)
        ? "Direction choisie · " + laneNames[d.target + 1]
      : lastPad
        ? "Stick ou croix • Bouger　 A / ✕ • Saut"
        : "← → • Bouger　 " + keyLabel("jump") + " • Saut",
  );
  // Garder le revers de Micheline et la zone de réception dans le cadre.
  // La caméra recule jusqu'au bord ouvert du tambour, sans dépasser sa paroi.
  const lift = Math.min(5, d.y);
  if (stable) {
    // Garder les trois pistes au même endroit, sans zoom ni roulis.
    const rise = 0.4 * lift;
    cam.position.set(0, 4.05 + rise, 9.15);
    cam.lookAt(0, 1.66 + rise, -2);
  } else {
    cam.position.set(
      d.x * 0.51,
      3.55 + 0.45 * lift,
      Math.min(9.25, (cam.aspect < 0.8 ? 8 : 6) + 0.65 * lift),
    );
    cam.lookAt(d.x * 0.4, 1 + 0.58 * lift, -2);
  }
  r.render(d.room, cam);
  if (d.miss >= 5 || distance >= 126) {
    leaveDrum();
    if (d.race) return raceResult(d.race, d.miss < 5);
    if (d.miss >= 5) spinLoss();
    else spinResult();
  }
}
