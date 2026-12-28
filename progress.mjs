function bounded(value, max) {
  return Number.isInteger(value) && value >= 0 && value <= max;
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
  const spin = data.spin;
  if (
    step === 5 &&
    bounded(spin?.passed, 12) &&
    bounded(spin.miss, Math.min(5, spin.passed)) &&
    Number.isFinite(spin.x) &&
    Math.abs(spin.x) <= 2.36
  )
    state.spin = { passed: spin.passed, miss: spin.miss, x: spin.x };
  if (state.spin?.miss === 5 && spin.story === true) state.spin.story = true;
  const medals = ids(data.medals, 4).filter((i) => won.includes(i));
  if (step === 12 && medals.length) {
    state.medals = medals;
    if (medals.length === 5 && data.costume === 4) state.costume = 4;
  }
  if (data.timi === true) state.timi = true;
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
  return state;
}
