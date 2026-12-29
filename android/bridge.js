// Android peut transmettre une gâchette ou la croix à la fois comme touche et comme axe.

// Une manette peut rester inclinée pendant plusieurs veilles, même si une
// autre a pris la main. Garder les groupes à recentrer par appareil.
const suspendedAxes = new Map();
// Les gâchettes peuvent arriver sur deux axes différents pour le même geste.
// Seuls les groupes déjà sollicités avant la veille ou le changement attendent leur relâchement.
const axisGroups = [[0,1], [2,3], [4,5], [6,9], [7,8]];
function heldGroups(device) {
  return [
    Math.max(Math.abs(device.axes[0]), Math.abs(device.axes[1])) > .2,
    Math.max(Math.abs(device.axes[2]), Math.abs(device.axes[3])) > .2,
    device.buttons.slice(12,16).some(b => b.analog),
    device.buttons[6].analog, device.buttons[7].analog,
  ];
}
function suspendHeldAxes() {
  if (nativePad) {
    const groups = heldGroups(nativePad);
    const blocked = suspendedAxes.get(nativePad.id);
    if (blocked) groups.forEach((held, i) => { blocked[i] ||= held; });
    else if (groups.some(Boolean)) suspendedAxes.set(nativePad.id, groups);
  }
}
function controller(id) {
  if (nativePad?.id !== id) {
    // L’ancien stick peut continuer à émettre des MOVE après le changement.
    suspendHeldAxes();
    waitForRelease = false;
    menuDirection = null;
    old = [];
    nativePad = {
      id,
      axes: [0, 0, 0, 0],
      buttons: Array.from({ length: 18 }, () => ({
        digital: false,
        diagonals: 0,
        analog: false,
        pressed: false,
      })),
    };
  }
  return nativePad;
}
function updateButton(button, source, down) {
  button[source] = down;
  button.pressed = button.digital || button.analog || !!button.diagonals;
}
function trigger(button, pressure) {
  updateButton(button, "analog", pressure > (button.analog ? 0.2 : 0.35));
}
const diagonals = [
  [12, 14],
  [13, 14],
  [12, 15],
  [13, 15],
];
window.berteKey = (i, pressed, id = 0) => {
  if (sleeping || document.hidden) return;
  if (!Number.isInteger(i) || i < 0 || i >= 18 + diagonals.length) return;
  if (!pressed && nativePad?.id !== id) return;
  const { buttons } = controller(id);
  if (i < 18) updateButton(buttons[i], "digital", pressed);
  else {
    // Deux diagonales voisines peuvent partager un axe pendant le changement.
    const mask = 1 << (i - 18);
    for (const index of diagonals[i - 18]) {
      const button = buttons[index];
      updateButton(
        button,
        "diagonals",
        pressed ? button.diagonals | mask : button.diagonals & ~mask,
      );
    }
  }
  gamepad();
};
// Android peut regrouper une impulsion du stick et son retour au centre.
// Les menus suivent ces transitions, la marche utilise la dernière position.
window.berteMenuAxes = (values, id) => {
  if (mode !== "play") return window.berteAxes(values, id);
  if (sleeping || document.hidden) return;
  // Lever le verrou de veille sans rejouer la marche ni tourner la caméra.
  const blocked = suspendedAxes.get(id);
  if (!blocked) return;
  for (let group = 0; group < 2; group++) {
    const axis = group * 2;
    if (Math.max(Math.abs(values[axis]), Math.abs(values[axis+1])) <= .2)
      blocked[group] = false;
  }
  if (!blocked.some(Boolean)) suspendedAxes.delete(id);
};
window.berteAxes = (values, id = 0) => {
  if (sleeping || document.hidden) return;
  const blocked = suspendedAxes.get(id);
  if (blocked) {
    values = values.slice();
    axisGroups.forEach((indices, group) => {
      if (!blocked[group]) return;
      const threshold = group === 2 ? .3 : .2;
      blocked[group] = indices.some(i => Math.abs(values[i]) > threshold);
      for (const i of indices) values[i] = 0;
    });
    if (!blocked.some(Boolean)) suspendedAxes.delete(id);
  }
  // Un axe au repos ou une fin de geste sur une autre manette ne prend pas la main.
  if (
    nativePad &&
    nativePad.id !== id &&
    !values.some((v, i) =>
      i < 4 ? Math.abs(v) > 0.2 : i < 6 ? Math.abs(v) > 0.5 : v > 0.35,
    )
  )
    return;
  const device = controller(id);
  for (let i = 0; i < 4; i++) device.axes[i] = values[i];
  const x = values[4], y = values[5];
  // Comme pour les gâchettes, conserver la direction pendant les petites oscillations.
  for (let i = 0; i < 4; i++) {
    const value = i === 0 ? -y : i === 1 ? y : i === 2 ? -x : x;
    const button = device.buttons[i + 12];
    updateButton(button, "analog", value > (button.analog ? 0.3 : 0.5));
  }
  // Deux seuils évitent les doubles pressions lorsque la gâchette tremble.
  trigger(device.buttons[6], Math.max(values[6], values[9]));
  trigger(device.buttons[7], Math.max(values[7], values[8]));
  gamepad();
};
window.berteReset = (id) => {
  if (id !== undefined) suspendedAxes.delete(id);
  if (id !== undefined && nativePad?.id !== id) return;
  const pauseOnDisconnect = id !== undefined && lastPad && mode === "play";
  menuDirection = null;
  // Le prochain échantillon Web peut encore contenir l’appui précédent.
  // Une nouvelle manette native prend la main directement via controller().
  waitForRelease = id !== undefined;
  nativePad = null;
  pad = null;
  old = [];
  document.documentElement?.classList.remove("padFocus");
  lastPad = false;
  if (pauseOnDisconnect) pause();
};
window.berteBack = () => {
  if (sleeping || document.hidden) return true;
  if (mode === "home") return false;
  if (mode === "play") pause();
  else menuBack?.();
  return true;
};
window.berteSleep = () => {
  if (sleeping) return;
  sleeping = true;
  // La WebView peut suspendre les images avant le prochain rendu.
  invalidateStillScenes();
  suspendHeldAxes();
  window.berteReset();
  if (mode === "play") pause();
  else retryPendingSave();
  narrator.sleep();
  ac?.suspend().catch(() => {});
};
window.berteWake = () => {
  if (!sleeping) return;
  sleeping = false;
  // Le joueur a pu libérer de la place pendant la veille.
  if (!document.hidden) retryPendingSave();
  // Une manette Web peut encore signaler un bouton maintenu avant la veille.
  waitForRelease = true;
  if (!document.hidden) narrator.wake();
  ac?.resume().catch(() => {});
};
