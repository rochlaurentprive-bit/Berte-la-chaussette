// Android peut transmettre une gâchette ou la croix à la fois comme touche et comme axe.
let nativePad = null;
function controller(id) {
  if (nativePad?.id !== id) {
    // Une autre manette ne doit pas attendre le recentrage de la précédente.
    waitForRelease = false;
    menuDirection = null;
    old = [];
    nativePad = {
      id,
      axes: [0, 0, 0, 0],
      buttons: Array.from({ length: 18 }, () => ({
        digital: false,
        analog: false,
        pressed: false,
      })),
    };
  }
  return nativePad;
}
function updateButton(button, source, down) {
  button[source] = down;
  button.pressed = button.digital || button.analog;
}
function trigger(button, pressure) {
  updateButton(button, "analog", pressure > (button.analog ? 0.2 : 0.35));
}
window.berteKey = (i, pressed, id = 0) => {
  if (sleeping || document.hidden) return;
  updateButton(controller(id).buttons[i], "digital", pressed);
  gamepad();
};
window.berteAxes = (values, id = 0) => {
  if (sleeping || document.hidden) return;
  const device = controller(id);
  device.axes = values.slice(0, 4);
  const [x, y, l, r, gas, brake] = values.slice(4);
  const directions = [y < -0.5, y > 0.5, x < -0.5, x > 0.5];
  directions.forEach((pressed, i) =>
    updateButton(device.buttons[i + 12], "analog", pressed),
  );
  // Deux seuils évitent les doubles pressions lorsque la gâchette tremble.
  trigger(device.buttons[6], Math.max(l, brake));
  trigger(device.buttons[7], Math.max(r, gas));
  gamepad();
};
window.berteReset = (id) => {
  if (id !== undefined && nativePad?.id !== id) return;
  const pauseOnDisconnect = id !== undefined && lastPad && mode === "play";
  menuDirection = null;
  waitForRelease = false;
  nativePad = null;
  pad = null;
  old = [];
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
  window.berteReset();
  if (mode === "play") pause();
  narrator.sleep();
  ac?.suspend().catch(() => {});
};
window.berteWake = () => {
  sleeping = false;
  if (!document.hidden) narrator.wake();
  ac?.resume().catch(() => {});
};
