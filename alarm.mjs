// Une graduation du réveil représente cinq minutes, entre 5 h et 7 h 55.
export const airTime = 78;
export const startTime = 72;
export const validDial = n => Number.isInteger(n) && n >= 60 && n <= 95;
export const turnDial = (n, delta) => Math.min(95, Math.max(60, n + delta));
export function dialTime(n) {
  return "0" + Math.floor(n / 12) + " h " + String(n % 12 * 5).padStart(2, "0");
}
// Sur un cadran vu de face, midi est en haut et les minutes augmentent
// vers la droite. Intégrer les déplacements successifs au passage de midi.
export function dialStep(from, to) {
  const delta = to - from;
  return Math.atan2(Math.sin(delta), Math.cos(delta)) * 6 / Math.PI;
}
