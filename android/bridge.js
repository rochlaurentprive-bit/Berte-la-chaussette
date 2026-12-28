// Android peut transmettre une gâchette ou la croix à la fois comme touche et comme axe.
let nativePad = null;
function controller(id) {
  if (nativePad?.id !== id) {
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
window.berteKey = (i, pressed, id = 0) => {
  updateButton(controller(id).buttons[i], "digital", pressed);
  gamepad();
};
window.berteAxes = (values, id = 0) => {
  const device = controller(id);
  device.axes = values.slice(0, 4);
  const [x, y, l, r, gas, brake] = values.slice(4);
  const directions = [y < -0.5, y > 0.5, x < -0.5, x > 0.5];
  directions.forEach((pressed, i) =>
    updateButton(device.buttons[i + 12], "analog", pressed),
  );
  updateButton(device.buttons[6], "analog", Math.max(l, brake) > 0.35);
  updateButton(device.buttons[7], "analog", Math.max(r, gas) > 0.35);
  gamepad();
};
window.berteReset = (id) => {
  if (id !== undefined && nativePad?.id !== id) return;
  const pauseOnDisconnect = id !== undefined && lastPad && mode === "play";
  nativePad = null;
  pad = null;
  old = [];
  lastPad = false;
  if (pauseOnDisconnect) pause();
};
window.berteBack = () => {
  if (mode === "home") return false;
  if (mode === "play") pause();
  else menuBack?.();
  return true;
};
window.berteSleep = () => {
  window.berteReset();
  if (mode === "play") pause();
  ac?.suspend();
};
window.berteWake = () => ac?.resume();
