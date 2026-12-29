import { airTime, validDial } from "./alarm.mjs";
import { guardians, reactionTime, jamPeriod } from "./guardians.mjs";
import { validRide, rails, boardingEnd } from "./cables.mjs";
// Coordonnées au sol partagées par les objectifs et la validation avant
// chargement de la 3D. Une réplique périmée ne doit pas masquer la progression.
export const threadNames = ["Rose", "Lagon", "Lavande", "Soleil"];
export const stitchPatterns = ["RRB", "BRBRR", "RBBRRBR"];
export const shellSpots = [
  [7, 9, "Corail", 0xf55573],
  [-12, 0, "Lavande", 0x9665ec],
  [12, -15, "Soleil", 0xff9b27],
];
export function nearShell(id, x, y, z) {
  const [sx, sz] = shellSpots[id];
  return y <= 1.2 && Math.hypot(x - sx, z - sz) < 1.75;
}
export const timiSpot = [-13.6, 2.8];
export function nearTimi(x, y, z) {
  return y < 1.3 && Math.hypot(x - timiSpot[0], z - timiSpot[1]) < 2.2;
}
export const guardianSpots = [[-18,16],[18,0],[8,-24],[24,18],[-24,-12]];
export const encounterRange = 5.8;
export const meleeRange = 4.4;
export const albertSpot = [0,14];
export const threadSpot = [-4,4];
export const albertAtHome = [-3.8, 14];
export const washerSpot = [-18, 1];
export const witnessSpot = [-18, -17];
export const callOrder = ["question", "describe", "reveal", "reaction", "albert"];
export const broadcastSpot = [0, -17];
export const tagSpot = [18, -16];
export const phoneSpot = [18, 18];
export const boardingSpot = [0, 15];
export const reunionSpot = [0, 14];
function canResumeDialogue(state, [x,z], height = .05) {
  const p = state.pos;
  return p && !state.fight && !state.ride &&
    Math.hypot(p[0]-x,p[2]-z) < 2.55 && Math.abs(p[1]-height) < 1.15;
}
// Entretiens facultatifs après le retour de Berte. Les quatre répliques
// du sprint de Téléplacard n’existent que pour un parcours parfait.
const visits = new Map([
  ["timi", [timiSpot, 5]],
  [0, [albertAtHome, 6]], [1, [witnessSpot, 2]], [3, [washerSpot, 4]],
  [6, [broadcastSpot, 3]], [8, [phoneSpot, 4]],
]);
export function visitLength(mission, bestRings) {
  const base = visits.get(mission)?.[1] ?? 0;
  return mission === 6 && bestRings === 12 ? base + 4 : base;
}
function restoreVisit(state, visit) {
  const info = visits.get(visit?.mission);
  if (!info) return;
  const {mission, line, draft} = visit;
  if (mission === "timi") {
    // Même portée que le bouton d’interaction, y compris en fin de saut.
    if (!state.timi || state.apology === "message" || state.fight || state.ride ||
        !state.pos || !nearTimi(...state.pos)) return;
  } else if (!canResumeDialogue(state, info[0])) return;
  if (!bounded(line, visitLength(mission,state.bestRings) - 1)) return;
  state.visit = {mission, line};
  if (mission === 8 && visit.timeo === true) state.visit.timeo = true;
  if (mission === 1 && line === 1 && ["choice","chaton","fleur"].includes(draft))
    state.visit.draft = draft;
}
function bounded(value, max) {
  return Number.isInteger(value) && value >= 0 && value <= max;
}
// Reprendre seulement un plateau réalisable. Une donnée facultative abîmée
// ne doit jamais faire perdre la campagne ou le meilleur score.
function restorePairs(round) {
  if (!round) return;
  const { deck, found, open, turns, column } = round;
  if (!Array.isArray(deck) || deck.length !== 6 ||
      ![0, 1, 2].every(id => deck.filter(card => card === id).length === 2) ||
      !Array.isArray(found) || ![0, 2, 4].includes(found.length) ||
      !Array.isArray(open) || open.length > 2 ||
      !bounded(column, 5) || !Number.isSafeInteger(turns) ||
      turns < found.length / 2 + Number(open.length === 2)) return;
  const indices = [...found, ...open];
  if (!indices.length || !indices.every(i => bounded(i, 5)) ||
      new Set(indices).size !== indices.length) return;
  for (let i = 0; i < found.length; i += 2)
    if (deck[found[i]] !== deck[found[i + 1]]) return;
  if (open.length === 2 && deck[open[0]] === deck[open[1]]) return;
  return { deck, found, open, turns, column };
}
// Même ordre des opérations dans le jeu et à la relecture du dernier passage.
export const ringLanes = [1, -1, 0, 1, 0, -1, 1, 1, 0, -1, 0, 1];
// Un exercice appartient à un sprint terminé. Ne jamais remplacer le
// record ou la position dans la maison par des données de répétition.
function restoreMisses(entries, score) {
  if (!(score > 0 && score < 12) || !Array.isArray(entries) ||
      entries.length !== 12 - score) return;
  const validX = x => Number.isFinite(x) && Math.abs(x) <= 2.36;
  const result = [];
  let last = -1, bumps = 0;
  for (const gate of entries) {
    if (!bounded(gate?.i, 11) || gate.i <= last) return;
    const { i, x, startX, jumped } = gate;
    if (!validX(x) || !validX(startX) || typeof jumped !== "boolean" ||
        (i === 0 && startX !== 0) || Math.abs(-2 * ringLanes[i] - x) <= .95) return;
    // Le départ est le contact précédent, soit une erreur enregistrée,
    // soit un passage réussi dans le rayon du cercle.
    if (i > 0 && (last === i - 1
      ? startX !== result[result.length - 1].x
      : Math.abs(-2 * ringLanes[i - 1] - startX) > .95)) return;
    if (!jumped && ++bumps >= 5) return;
    result.push({ i, startX, x, jumped });
    last = i;
  }
  return result;
}
export const ringDistance = index => 12 + 10 * index - 0.24;
function spinMotion(spin) {
  const m = spin.motion;
  if (!m || spin.miss === 5 || spin.passed === 12) return;
  const { t, x, y, vy, jumps, target } = m;
  if (
    ![t, x, y, vy].every(Number.isFinite) ||
    Math.abs(x) > 2.36 ||
    y < 0 ||
    y > 5 ||
    vy < -16 ||
    vy > 10 ||
    !bounded(jumps, 2) ||
    (!jumps && (vy !== 0 || y !== 0)) ||
    !(target === null || [-1, 0, 1].includes(target))
  )
    return;
  // La reprise ne peut ni franchir un anneau à l’avance, ni en rejouer un.
  const distance = 7 * t;
  if (
    distance < (spin.passed ? ringDistance(spin.passed - 1) : 0) ||
    distance >= ringDistance(spin.passed)
  )
    return;
  return { t, x, y, vy, jumps, target };
}
function restoreSpin(spin) {
  if (!bounded(spin?.passed, 12) ||
      !bounded(spin.miss, Math.min(5, spin.passed)) ||
      !Number.isFinite(spin.x) || Math.abs(spin.x) > 2.36) return;
  const result = { passed: spin.passed, miss: spin.miss, x: spin.x };
  const motion = spinMotion(spin);
  if (motion) result.motion = motion;
  if (spin.miss === 5 && spin.story === true) result.story = true;
  return result;
}
export function restoreProgress(raw) {
  const data = JSON.parse(raw);
  if (!bounded(data?.step, 12)) throw new Error("Étape invalide");
  const ids = (list, max) =>
    Array.isArray(list)
      ? [...new Set(list.filter((i) => bounded(i, max)))]
      : [];
  const coins = ids(data.coins, 23),
    won = ids(data.won, 4);
  let step = data.step;
  if (step === 4 && won.includes(0)) step = 5;
  if (step >= 5 && !won.includes(0)) won.push(0);
  const state = {
    step,
    coins,
    won,
    costume: bounded(data.costume, 3) ? data.costume : 0,
    side: data.side === true,
    power:
      bounded(data.power, 3) && data.power * 2 <= coins.length ? data.power : 0,
  };
  // Un passage est validé une seule fois, même après fermeture de la WebView.
  if (step === 5) {
    const active = restoreSpin(data.spin);
    if (active) state.spin = active;
    else {
      // Une entrée active illisible ne doit pas masquer une course suspendue.
      const parked = restoreSpin(data.pausedSpin);
      if (parked && parked.miss < 5 && parked.passed < 12) state.pausedSpin = parked;
    }
  }
  if (step === 5 && !state.spin && !state.pausedSpin && bounded(data.program, 3) && data.program > 0)
    state.program = data.program;
  if(state.program===3 && [-1,0,1].includes(data.startLane))state.startLane=data.startLane;
  if (step > 0 && validDial(data.alarm)) {
    state.alarm = data.alarm;
    if (data.alarm === airTime && data.onTime === true) {
      state.onTime = true;
      if (data.peg === true) {
        state.peg = true;
      }
    }
  }
  if (step === 12 && bounded(data.pin, 23) && !coins.includes(data.pin))
    state.pin = data.pin;
  if (step === 12 && ["chaton", "fleur"].includes(data.signature))
    state.signature = data.signature;
  const medals = ids(data.medals, 4).filter((i) => won.includes(i));
  if (step === 12 && medals.length) {
    state.medals = medals;
    if (medals.length === 5 && data.costume === 4) state.costume = 4;
  }
  if (step === 12 && state.side && Number.isSafeInteger(data.bestPairs) && data.bestPairs >= 3)
    state.bestPairs = data.bestPairs;
  if (step === 12 && bounded(data.bestRings, 12)) {
    state.bestRings = data.bestRings;
    const misses = restoreMisses(data.bestMisses, state.bestRings);
    if (misses) state.bestMisses = misses;
  }
  if (step >= 3 && bounded(data.stitches, 3) && data.stitches > 0) state.stitches = data.stitches;
  if (state.stitches === 3 && threadNames.includes(data.bowThread) &&
      data.bowThread !== threadNames[0]) state.bowThread = data.bowThread;
  if (step >= 3 && data.coldWash === true) state.coldWash = true;
  if (data.timi === true) state.timi = true;
  if (state.timi && state.coldWash && data.teddy === true) state.teddy = true;
  if (
    step >= 3 &&
    state.timi &&
    ["message", "delivered"].includes(data.apology)
  )
    state.apology = data.apology;
  if (
    (state.apology === "message" || (state.coldWash && !state.teddy)) &&
    data.followTimi === true &&
    step !== 9 &&
    step !== 10
  )
    state.followTimi = true;
  if (step === 9 && ["lunettes", "chemise"].includes(data.pendingGift))
    state.pendingGift = data.pendingGift;
  if (step >= 10 && ["lunettes", "chemise"].includes(data.gift))
    state.gift = data.gift;
  const limit = [9, 10].includes(step) ? 23 : 28;
  const p = data.pos;
  if (
    Array.isArray(p) &&
    p.length === 3 &&
    p.every(Number.isFinite) &&
    Math.abs(p[0]) <= limit &&
    Math.abs(p[2]) <= limit &&
    p[1] >= 0 &&
    p[1] <= 8
  )
    state.pos = p;
  if (step === 0 && !state.pos && ["evening", "timi", "reply", "portrait", "fly", "kitten"].includes(data.intro))
    state.intro = data.intro;
  // Les revanches de Téléplacard ne sont jamais des combats de campagne.
  const fight = data.fight;
  if (
    state.pos &&
    step !== 9 &&
    step !== 10 &&
    bounded(fight?.id, guardianSpots.length - 1) &&
    // Un ancien combat hors de portée ne doit pas écarter le dialogue
    // ou la visite à Tahiti avant même la création du monde 3D.
    Math.hypot(state.pos[0] - guardianSpots[fight.id][0],
      state.pos[2] - guardianSpots[fight.id][1]) <= encounterRange &&
    (fight.id !== 0 || step === 4) &&
    !won.includes(fight.id) &&
    bounded(fight.hp, 5 + fight.id) &&
    fight.hp > 0 &&
    bounded(fight.hearts, 5) &&
    fight.hearts > 0
  )
    state.fight = { id: fight.id, hp: fight.hp, hearts: fight.hearts };
  if (state.fight?.id >= 2 && fight.phase === 1) state.fight.phase = 1;
  if (state.fight) {
    // Mémoriser le côté, jamais des coordonnées potentiellement dans un meuble.
    if (step === 12 && (fight.flank === -1 || fight.flank === 1))
      state.fight.flank = fight.flank;
    // La durée dépend du pouvoir au lancement du bouclier, pas à la reprise.
    if (fight.id === 0 && fight.foam === true) state.fight.foam = true;
    if (
      fight.id === 1 &&
      Number.isFinite(fight.jammed) &&
      fight.jammed > guardians[1].period &&
      fight.jammed <= jamPeriod
    ) state.fight.jammed = fight.jammed;
    else if (
      Number.isFinite(fight.cooldown) &&
      fight.cooldown > reactionTime &&
      fight.cooldown <= guardians[fight.id].period
    ) state.fight.cooldown = fight.cooldown;
    const { spell, recharge, inv, attack, dash } = fight;
    if (
      [2, 3].includes(recharge) &&
      Number.isFinite(spell) &&
      spell > 0 &&
      spell <= recharge + 2
    ) {
      state.fight.spell = spell;
      state.fight.recharge = recharge;
    }
    if (Number.isFinite(attack) && attack > 0 && attack <= 0.46)
      state.fight.attack = attack;
    if (Number.isFinite(dash) && dash > 0 && dash <= 0.9)
      state.fight.dash = dash;
    if (Number.isFinite(inv) && inv > 0 && inv <= 1) state.fight.inv = inv;
  }
  restoreMotion(data, state);
  if (validRide(data.ride, state)) {
    state.ride = { id: data.ride.id, t: data.ride.t };
    if (data.ride.t === 0) state.ride.attached = true;
    if (data.ride.manual === true) state.ride.manual = true;
    const twin = data.ride.twin;
    if (
      step === 12 &&
      data.ride.t < boardingEnd &&
      Array.isArray(twin) &&
      twin.length === 3 &&
      twin.every(Number.isFinite) &&
      Math.max(Math.abs(twin[0]), Math.abs(twin[2])) <= 28 &&
      twin[1] >= 0 &&
      twin[1] <= 8 &&
      Math.hypot(twin[0] - p[0], twin[2] - p[2]) <= 6
    )
      state.ride.twin = twin;
    delete state.flight;
  }
  if (
    step === 1 && canResumeDialogue(state, witnessSpot) &&
    ["intro", "tease", "albert", "reply", "thread", "again", "match", "clue"].includes(data.witness)
  ) state.witness = data.witness;
  if (step === 3 && canResumeDialogue(state, washerSpot) && bounded(data.pocket,2)) {
    state.pocket = data.pocket;
    if (data.examinedPocket === true && (data.pocket !== 2 || state.coldWash))
      state.examinedPocket = true;
  }
  if (
    step === 6 && canResumeDialogue(state, broadcastSpot) &&
    ["question", "lavender", "kitten", "suitcase"].includes(data.broadcast)
  ) state.broadcast = data.broadcast;
  if (
    step === 7 && canResumeDialogue(state, tagSpot) &&
    ["code", "drawing"].includes(data.tag)
  ) state.tag = data.tag;
  if (
    step === 8 && canResumeDialogue(state, phoneSpot) &&
    callOrder.includes(data.call)
  )
    state.call = data.call;
  if (step === 10 && data.boarding === true && canResumeDialogue(state, boardingSpot))
    state.boarding = true;
  if (
    step === 11 && canResumeDialogue(state, reunionSpot) &&
    ["micheline", "berte"].includes(data.reunion)
  ) state.reunion = data.reunion;
  if (step === 12 && state.side && !state.fight && !state.ride &&
      state.pos && Math.hypot(state.pos[0], state.pos[2]) < 2 && state.pos[1] < 1.3) {
    const pairs = restorePairs(data.pairs);
    if (pairs) state.pairs = pairs;
  }
  // Un programme en pause reste acquis pendant un détour dans la maison.
  if(step===5 && !state.spin && !state.pausedSpin){
    if(state.program && (data.washMode==="away" ||
        (state.program<3 && state.pos && !canResumeDialogue(state,washerSpot)))) state.washMode="away";
    if(!state.program && data.washMode==="start" && canResumeDialogue(state,washerSpot))
      state.washMode="start";
  }
  const washingNow=state.washMode==="start" || (state.program && state.washMode!=="away");
  // Accepter également une conversation ouverte pendant la descente d’un saut.
  if (step !== 9 && step !== 10 && state.pos && nearTimi(...state.pos) &&
      !state.fight && !state.ride && !state.spin && !washingNow && state.pocket == null) {
    const part = data.teddyPart;
    const washing = state.coldWash && !state.teddy &&
      ["question", "hot", "dry", "cold", "thanks"].includes(part);
    if (washing || (part === "forgive" && state.apology === "message") ||
        (part === "little" && !state.timi))
      state.teddyPart = part;
  }
  // Une maille en cours ne doit pas remplacer un autre point de reprise.
  const model = stitchPatterns[state.stitches || 0];
  const draft = data.stitchDraft;
  if (step >= 3 && model && typeof draft === "string" && draft.length > 0 &&
      draft.length < model.length && model.startsWith(draft) &&
      !state.fight && !state.spin && !washingNow && !state.ride &&
      !state.teddyPart && state.pocket == null && !state.broadcast && !state.tag && !state.call && !state.pendingGift &&
      !state.boarding && !state.reunion && !state.pairs)
    state.stitchDraft = draft;
  if (!state.stitchDraft && !state.teddyPart && state.pocket == null) {
    const q = data.enquiry;
    if ((step === 0 && canResumeDialogue(state,albertSpot) &&
          ["albert","suspicion","cart","belt","witness"].includes(q)) ||
        (step === 2 && canResumeDialogue(state,threadSpot,3*.53) &&
          ["thread","stitches","deduction"].includes(q)) ||
        (step === 3 && canResumeDialogue(state,washerSpot) &&
          ["washer","timi","explanation","kraken","defence","signoff","retort"].includes(q)))
      state.enquiry = q;
  }
  const route = data.detour;
  if (
    state.pos &&
    !state.ride &&
    !state.spin &&
    !state.fight &&
    ![9, 10].includes(step) &&
    route?.step === step &&
    bounded(route.id, rails.length - 1) &&
    [route.x, route.z].every((n) => Number.isFinite(n) && Math.abs(n) <= 28)
  )
    state.detour = { id: route.id, step, x: route.x, z: route.z };
  // La promenade garde le point de retour dans la maison intact.
  if (step === 12) {
    const shells = ids(data.shells, 2);
    if (shells.length) state.shells = shells;
    if (shells.length === 3 && data.shellHeard === true) state.shellHeard = true;
    if (state.peg && bounded(data.photo, state.shellHeard ? 3 : 2))
      state.photo = data.photo;
    const point = data.beachTrip?.pos;
    if (state.pos && !state.fight && !state.ride && !state.pairs && !state.stitchDraft && !state.teddyPart &&
        Array.isArray(point) && point.length === 3 && point.every(Number.isFinite) &&
        Math.max(Math.abs(point[0]),Math.abs(point[2])) <= 23 && point[1] >= 0 && point[1] <= 8) {
      state.beachTrip = {pos:point};
      const pin = data.beachTrip.pin;
      if (bounded(pin, 2) && !shells.includes(pin)) state.beachTrip.pin = pin;
      const found = data.beachTrip.found;
      if (bounded(found, 2) && shells[shells.length - 1] === found && nearShell(found, ...point))
        state.beachTrip.found = found;
      restoreMotion(data.beachTrip, state.beachTrip);
    }
    if (shells.length === 3 && state.pos && !state.shellHeard && !state.beachTrip &&
        !state.fight && !state.ride && !state.pairs && !state.stitchDraft && !state.teddyPart &&
        bounded(data.shellLine, 3)) state.shellLine = data.shellLine;
    if ((state.shellLine != null || state.shellHeard) && bounded(data.shellGift, 2))
      state.shellGift = data.shellGift;
    if (!state.beachTrip && state.shellLine == null && !state.pairs &&
        !state.stitchDraft && !state.teddyPart) restoreVisit(state, data.visit);
  }
  if(step===12 && state.side && state.pos && bounded(data.joseLine,6) &&
      !state.beachTrip && state.shellLine==null && !state.visit && !state.pairs &&
      !state.stitchDraft && !state.fight && !state.ride && !state.teddyPart &&
      Math.hypot(state.pos[0],state.pos[2])<2 && state.pos[1]<1.3)
    state.joseLine=data.joseLine;
  // Une victoire de l’ancienne version laissait le Kraken vaincu à l’étape 4
  // jusqu’à la fermeture du dialogue de Bernadette.
  const win = data.step===4 && won.includes(0) && data.victory===undefined ? 0 : data.victory;
  if (bounded(win,guardianSpots.length-1) && won.includes(win) && state.pos &&
      step!==9 && step!==10 && (win!==0 || step===5) &&
      !state.fight && !state.ride && !state.spin && !washingNow && !state.beachTrip &&
      !state.stitchDraft && !state.teddyPart && !state.visit && !state.enquiry &&
      !state.pairs && state.shellLine==null && !state.witness && !state.broadcast &&
      !state.call && !state.tag && !state.reunion && state.pocket==null) {
    const [x,z]=guardianSpots[win];
    if(Math.hypot(state.pos[0]-x,state.pos[2]-z)<meleeRange) state.victory=win;
  }
  return state;
}
function restoreMotion(data, state) {
  const { view, flight } = data;
  if (
    state.pos &&
    Number.isFinite(view?.yaw) &&
    Math.abs(view.yaw) <= 2 * Math.PI &&
    Number.isFinite(view.pitch) &&
    view.pitch >= 0.12 &&
    view.pitch <= 1.15
  )
    state.view = { yaw: view.yaw, pitch: view.pitch };
  if (
    state.pos &&
    Number.isFinite(flight?.vy) &&
    flight.vy >= -21 &&
    flight.vy <= 10 &&
    bounded(flight.jumps, 2) &&
    (flight.vy <= 0 || flight.jumps > 0)
  )
    state.flight = { vy: flight.vy, jumps: flight.jumps };
}
