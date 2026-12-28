// Les distances sont mesurées dans les mêmes unités que la caméra du jeu.
export function levels({
  step,
  position,
  yaw,
  combat,
  spin,
  talk,
  hidden,
  settings,
}) {
  const beach = step === 9 || step === 10;
  const action = combat || spin;
  const music = action ? "battle" : beach || step === 11 ? "island" : "theme";
  const gain = hidden ? 0 : talk ? 0.46 : 1;
  const volume = settings.ambient * gain;
  const x = -18 - (position?.x ?? 0),
    z = -3.3 - (position?.z ?? 0);
  const distance = Math.hypot(x, z);
  const proximity = spin
    ? 1
    : position && !beach
      ? Math.max(0, 1 - distance / 21)
      : 0;
  const washPan = spin
    ? 0
    : (0.78 * (x * Math.cos(yaw) - z * Math.sin(yaw))) / Math.max(distance, 3);
  const shore = position
    ? Math.min(1, Math.max(Math.abs(position.x), Math.abs(position.z)) / 23)
    : 0;
  const targets = {
    theme: 0,
    battle: 0,
    island: 0,
    wash: (volume * proximity) / (spin ? 95 : 70),
    wave: beach ? (volume * (0.55 + 0.45 * shore)) / 48 : 0,
  };
  targets[music] = (gain * settings.theme) / (action ? 180 : 125);
  return { targets, washPan, wet: spin ? 0.34 : beach ? 0.065 : 0.145 };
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
