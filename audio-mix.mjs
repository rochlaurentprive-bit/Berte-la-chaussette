// Les distances sont mesurées dans les mêmes unités que la caméra du jeu.
export function levels({
  step,
  position,
  yaw,
  combat,
  spin,
  roll = 0,
  flight = 0,
  airborne = 0,
  wakeAngle = null,
  cue = false,
  incoming = false,
  studio = false,
  lesson = false,
  sunsetPhoto = false,
  laundryReport = null,
  bedtime = false,
  speaking = false,
  closeUp = false,
  proofZoom = null,
  voicemail = false,
  phoneScene = null,
  readingCard = false,
  reunion = null,
  shellPan = null,
  shellYaw = null,
  drumPan = null,
  talk,
  menu,
  hidden,
  settings,
}) {
  // Raccord avec le vol de retour, même en relecture près de Bernadette.
  const twins = talk && !studio && !combat && !spin && !!reunion;
  if (twins) {
    step = 11;
    position = null;
  }
  // Le décor du lagon rappelle la musique et les vagues de la carte
  // postale. Ignorer la position réelle du joueur dans la buanderie.
  const inspecting = studio && talk && Number.isFinite(shellYaw);
  const sunset = inspecting || (sunsetPhoto && studio && talk);
  if (sunset) {
    step = 9;
    position = null;
  }
  // Le souvenir de Bernadette se joue dans la buanderie, y compris
  // lorsqu’on le consulte depuis Tahiti ou pendant une pause de combat.
  const proof = talk && !studio && Number.isFinite(proofZoom);
  const focus = proof ? Math.max(0, Math.min(1, proofZoom)) : 0;
  if (proof) {
    step = 6;
    position = null;
    combat = spin = false;
  }
  // Le plateau de Timi est détaché du décor, même si le gardien
  // n’est pas encore réinstallé après le chargement de la partie.
  const demo = lesson && menu;
  if (demo) {
    position = null;
    combat = true;
  }
  // Le carnet peut rejouer l’appel depuis Tahiti ou un combat en pause.
  // Seul le plan de Gérard ouvre sur le lagon.
  const calling = talk && !menu && !!phoneScene;
  if (calling) {
    studio = phoneScene !== "lagoon";
    step = studio ? 8 : 9;
    position = null;
    combat = spin = false;
  }
  const beach = step === 9 || step === 10;
  const action = !studio && (combat || spin);
  const music = action ? "battle" : beach || step === 11 ? "island" : "theme";
  const gain = hidden ? 0 : speaking ? 0.25 : talk ? 0.46 : menu ? 0.65 : 1;
  // Conserver la dynamique de la musique si les bruitages sont coupés.
  const audible = !studio && !talk && !menu && !hidden && settings.fx > 0;
  const drumCue = spin && cue && audible;
  const alert = !!(drumCue || (combat && incoming && !spin && audible));
  const volume = studio && !sunset
    ? 0
    : settings.ambient * gain * (alert && !drumCue ? 0.5 : 1);
  const x = -18 - (position?.x ?? 0),
    z = -3.3 - (position?.z ?? 0);
  const distance = Math.hypot(x, z);
  const proximity = spin
    ? 1
    : position && !beach
      ? Math.max(0, 1 - distance / 21)
      : 0;
  // En hauteur, le son de la machine reste au sol sous le bruit des roues.
  const altitude =
    !action && !beach && !studio ? Math.max(0, Math.min(1, flight)) : 0;
  // Pendant un examen, la machine recule derrière le dialogue. La musique
  // et la voix ne passent jamais par le filtre de la buanderie.
  const detail = closeUp && talk && !studio && !action && !beach;
  const washPan = spin
    ? 0.15 * Math.sin(roll)
    : (0.78 * (x * Math.cos(yaw) - z * Math.sin(yaw))) / Math.max(distance, 3);
  // Même panoramique au centre devant et derrière. Adoucir les aigus
  // dans le dos de Micheline, sans toucher aux voix ni à la musique.
  const rear = proximity && !spin && !studio
    ? Math.max(0, (x * Math.sin(yaw) + z * Math.cos(yaw)) / Math.max(3, distance))
    : 0;
  const shade = Math.max(8 * altitude, 6 * rear * rear);
  const shore = position
    ? Math.min(1, Math.max(Math.abs(position.x), Math.abs(position.z)) / 23)
    : 0;
  // Le ressac reste large et se rapproche du côté de la plage le
  // plus proche. La projection continue évite les sauts dans les coins.
  let wavePan =
    beach && position && !talk
      ? (0.42 *
          shore *
          (position.x * Math.cos(yaw) - position.z * Math.sin(yaw))) /
        Math.max(23, Math.hypot(position.x, position.z))
      : 0;
  // Le jardin commence à x = 9, z = -9. Sur quatre mètres, les réflexions
  // intérieures s’effacent progressivement, y compris en approche diagonale.
  const garden = position
    ? Math.max(0, Math.min(1, (Math.min(position.x, -position.z) - 7) / 4))
    : 0;
  const targets = {
    theme: 0,
    battle: 0,
    island: 0,
    wash:
      (volume * proximity * (1 - 0.58 * altitude)) /
      (spin ? (drumCue ? 152 : 95) : 70),
    wave: beach ? (volume * (0.55 + 0.45 * shore)) / 48 : 0,
  };
  // Le ressac s’éloigne avec les flotteurs. Garder le thème au même niveau.
  if (step === 10 && talk) targets.wave *= 1 - 0.92 * airborne;
  // Le répondeur restitue le ressac de Tahiti tout en gardant le thème du placard.
  const recorded = voicemail && talk && !beach && !studio && !action;
  if (recorded) targets.wave = volume / 135;
  // Le filtre agit sur la mer, indépendamment du thème du lagon.
  let waveTreble = recorded ? -12 : 0;
  if (step === 10 && talk && Number.isFinite(wakeAngle)) {
    // Le sillage est derrière les flotteurs. La vue de face le centre.
    wavePan = .34 * Math.cos(wakeAngle) * (1 - airborne);
    waveTreble = -8 * airborne;
  }
  // Le combiné est à gauche de Micheline. Le ressac se rapproche
  // lorsque la caméra rejoint Gérard et se referme au retour au placard.
  if (calling && (phoneScene === "receiver" || phoneScene === "reply")) {
    targets.wave = settings.ambient * gain / (phoneScene === "reply" ? 142 : 206);
    wavePan = -.34;
    waveTreble = -12;
  }
  // Au verso, rapprocher le papier et laisser le lagon en retrait.
  // La piste musicale continue sans changer de niveau.
  if (readingCard && beach && talk && !action && !sunset) {
    targets.wave *= .62;
    waveTreble = -6;
  }
  // Le souvenir de Tahiti revient doucement avec la voix de Berte.
  if (twins && reunion === "berte") targets.wave = volume / 160;
  // Le ressac accompagne le coquillage quand Berte le tend à sa sœur.
  const listening = twins && reunion === "shell" && Number.isFinite(shellPan);
  if (listening) targets.wave = volume / 84;
  // Quand on tourne la coquille, le ressac suit son ouverture. Le dos
  // l’atténue sans couper la boucle ni déplacer la musique du lagon.
  if (inspecting) {
    wavePan = .32 * Math.sin(shellYaw);
    const facing = Math.cos(shellYaw);
    targets.wave *= .8 + .2 * facing;
    waveTreble = 4 * (facing - 1);
  }
  // Le micro est encore dans la buanderie. Garder la boucle en cours,
  // puis la repousser à gauche quand Micheline répond à droite du cadre.
  const reply = laundryReport === "retort";
  const liveWash = studio && step === 3 && talk && !menu && !combat && !spin &&
    (reply || laundryReport === "signoff");
  if (liveWash) targets.wash = settings.ambient * gain / (reply ? 275 : 190);
  if (detail) targets.wash *= 0.32;
  if (proof) targets.wash = (volume / 145) * (1 - 0.65 * focus);
  targets[music] = (gain * settings.theme) / (action ? 180 : 125);
  // Le dernier murmure de Nounours laisse la piste en cours se poursuivre.
  if (studio && talk && bedtime) targets[music] *= 0.68;
  if (demo) targets.battle *= .62;
  if (alert) targets.battle *= drumCue ? 0.68 : 0.74;
  return {
    alert,
    targets,
    washPan: liveWash ? (reply ? -.28 : -.14) : proof ? -0.16 * (1 - focus) : detail && Number.isFinite(drumPan) ? Math.min(.55,Math.max(-.55,drumPan)) : washPan,
    washTreble: liveWash ? (reply ? -12 : -8) : proof ? -5 - 9 * focus : detail ? -14 : shade ? -shade : 0,
    waveTreble,
    wavePan: listening ? Math.max(-.55, Math.min(.55, shellPan)) : wavePan,
    wet: liveWash ? .095 : studio || demo ? 0.045 : spin ? 0.34 : beach ? 0.065 : 0.145 - 0.075 * garden,
  };
}
// Fondre la fin des ambiances dans leur début, sans créer de nouveau son.
export function blendSeam(buffer, seconds = 0.45) {
  const size = Math.min(
    Math.floor(buffer.sampleRate * seconds),
    Math.floor(buffer.length / 4),
  );
  if (size < 2) return 0;
  for (let c = 0; c < buffer.numberOfChannels; c++) {
    const channel = buffer.getChannelData(c);
    for (let i = 0; i < size; i++) {
      const a = ((i / (size - 1)) * Math.PI) / 2;
      const index = buffer.length - size + i;
      channel[index] = Math.max(
        -1,
        Math.min(1, channel[index] * Math.cos(a) + channel[i] * Math.sin(a)),
      );
    }
  }
  return size / buffer.sampleRate;
}

// Repères en secondes dans les bruitages livrés avec le jeu.
// Les deux impulsions du tissu sont séparées pour suivre la foulée.
export const cues = {
  left: ["foley", 0.137, 0.31, 1],
  right: ["foley", 0.492, 0.39, 1],
  leap: ["foley", 0.137, 0.31, 1.15],
  land: ["foley", 0.492, 0.57, 0.84],
  slide: ["foley", 6.46, 1.18, 0.8],
  descent: ["foley", 6.46, 1.18, 1.08],
  swish: ["swish", 0.024, 0.32, 1],
  flyby: ["swish", 0.024, 0.24, 1.18],
  pop: ["pop", 0, 0.36, 1],
  magic: ["magic", 0, 1.25, 1],
  // Des extraits courts des effets existants laissent entendre la piste suivante.
  beacon: ["pop", 0, 0.21, 1.22],
  ring: ["magic", 0, 0.47, 1.05],
  // La dernière trouvaille laisse le tintement s’éteindre plus longtemps.
  treasure: ["magic", 0, .92, 1],
  bump: ["foley", 0.492, 0.48, 0.7],
  // Un seul départ sonore par salve, même pour huit rayons simultanés.
  foam: ["pop", 0, 0.36, 0.74],
  tick: ["foley", 0.492, 0.106, 1.42],
  tock: ["foley", 0.492, 0.115, 1.1],
  shutter: ["foley", 0.492, 0.235, 1.28],
  button: ["foley", 0.492, 0.28, 1.18],
  clog: ["foley", 0.492, 0.45, 0.62],
  turnTag: ["swish", 0.024, 0.18, 1.24],
  loop: ["swish", 0.024, 0.2, 1.16],
  petal: ["pop", 0, 0.22, 1.36],
  unravel: ["foley", 0.492, 0.34, 0.78],
  wings: ["swish", 0.024, 0.28, 1.32],
  spokes: ["magic", 0, 0.34, 0.8],
  // Deux hauteurs et deux amorces pour éviter de doubler le même souffle.
  curlLow: ["swish", 0.024, 0.26, 0.91],
  curlHigh: ["swish", 0.044, 0.25, 1.09],
  curl: ["swish", 0.024, 0.32, 0.68],
};
// Timéo se rapproche du combiné, de la gauche vers le centre.
// Laisser de la place à la narration même sur le haut-parleur mono.
export function hopCue(index, speaking) {
  const pan = (index - 2) * .18;
  const gain = (.21 + .05 * index) * (speaking ? .5 : 1);
  return ["right", pan, gain, pan];
}
// Le pantalon revient de la droite, puis se pose dans le panier.
// Les pas du moteur sont bornés à 50 ms, bien en dessous de l’écart entre les deux sons.
export function cartCue(before,after) {
  if(before<.36 && after>=.36) return ["swish",.48,.28,.08];
  if(before<1.02 && after>=1.02) return ["bump",.14,.21,.14];
  return null;
}
// Suivre la broderie à l’écran, indépendamment de la caméra du placard.
export function stitchCue(pattern, index, choice) {
  const pan = (index - (pattern.length - 1) / 2) * 0.18;
  if (pattern[index] !== choice) return ["unravel", pan, 0.33, 0];
  return [choice === "R" ? "loop" : "petal", pan, 0.32, pan];
}
// Une signature par motif, puis le tintement relie les deux cartes trouvées.
export function pairCue(deck, open) {
  const first = open[0], last = open[open.length - 1];
  const pan = i => (i - 2.5) * 0.29;
  if (open.length === 2 && deck[first] === deck[last])
    return ["ring", pan(first), 0.55, pan(last)];
  const id = deck[last];
  return [["petal", "wings", "beacon"][id], pan(last), 0.44, pan(last)];
}
// Un frottement contre le bord est plus discret qu’un arrêt net.
// La direction est celle de la poussée à l’écran, après rotation de caméra.
export function arenaImpact(dx, dz, yaw, fraction) {
  const side = dx * Math.cos(yaw) - dz * Math.sin(yaw);
  const stopped = 1 - Math.min(1, Math.max(0, fraction));
  return ["bump", 0.68 * side, 0.14 + 0.18 * stopped];
}
export function stereoPan(from, to, yaw) {
  const dx = to.x - from.x,
    dz = to.z - from.z;
  return (
    (0.8 * (dx * Math.cos(yaw) - dz * Math.sin(yaw))) /
    Math.max(1.6, Math.hypot(dx, dz))
  );
}
// Au ramassage, ramener le son du coquillage vers le centre de l’écran.
// Laisser le temps au ressac de réapparaître entre les trois trouvailles.
export function shellCue(player, shell, yaw, complete) {
  const side = stereoPan(player, shell, yaw);
  return [complete ? "treasure" : "ring", side, complete ? .57 : .48, 0];
}
export function playCue(
  context,
  buffers,
  output,
  reverb,
  name,
  pan,
  level,
  variation = 1,
  endPan = pan,
) {
  const [track, start, length, speed] = cues[name];
  const buffer = buffers[track];
  if (!buffer || level <= 0 || start >= buffer.duration) return;
  const source = context.createBufferSource(),
    gain = context.createGain(),
    stereo = context.createStereoPanner();
  const now = context.currentTime,
    rate = speed * variation;
  const span = Math.min(length, buffer.duration - start);
  const end = now + span / rate;
  source.buffer = buffer;
  source.playbackRate.value = rate;
  // Le tintement est déjà asymétrique dans le fichier stéréo. Pour un trajet
  // entre cartes, le centrer avant de le déplacer dans le champ sonore.
  if ((name === "ring" || name === "treasure") && endPan !== pan) {
    stereo.channelCountMode = "explicit";
    stereo.channelCount = 1;
  }
  stereo.pan.setValueAtTime(Math.max(-1, Math.min(1, pan)), now);
  if (endPan !== pan)
    stereo.pan.linearRampToValueAtTime(Math.max(-1, Math.min(1, endPan)), end);
  gain.gain.setValueAtTime(0, now);
  gain.gain.linearRampToValueAtTime(level, now + 0.002);
  gain.gain.setValueAtTime(level, end - 0.026);
  gain.gain.linearRampToValueAtTime(0, end);
  source.connect(stereo).connect(gain).connect(output);
  if (reverb) gain.connect(reverb);
  source.start(now, start);
  source.stop(end);
  return source;
}
