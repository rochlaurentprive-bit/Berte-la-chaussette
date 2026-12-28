import { restoreProgress } from "./progress.mjs";

export const defaults = {
  jump: "Space",
  use: "KeyE",
  hit: "KeyF",
  spell: "KeyR",
  dash: "ControlLeft",
  book: "KeyI",
  center: "KeyC",
};
const fixedKeys = new Set([
  "Escape",
  "KeyW",
  "KeyS",
  "KeyA",
  "KeyD",
  "KeyM",
  "ShiftLeft",
  "ShiftRight",
  "ArrowUp",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
]);
export const assignable = (code) =>
  typeof code === "string" &&
  /^[A-Za-z][A-Za-z0-9]{0,31}$/.test(code) &&
  !fixedKeys.has(code) &&
  code !== "Unidentified";

export function readOptions(storage) {
  const cfg = { theme: 62, fx: 85, ambient: 65, voice: 0, speed: 50, keys: {} };
  let saved;
  try {
    saved = JSON.parse(storage.getItem("berteOptions"));
  } catch {
    return cfg;
  }
  for (const field of ["theme", "fx", "ambient", "voice", "speed"]) {
    const value = saved?.[field];
    if (Number.isFinite(value))
      cfg[field] = Math.max(0, Math.min(100, Math.round(value)));
  }
  // Un échange de touches est valide si la répartition finale reste unique.
  const codes = new Set();
  for (const [name, base] of Object.entries(defaults)) {
    const code = saved?.keys?.[name];
    let key = assignable(code) ? code : base;
    // Une ancienne partie peut avoir déjà attribué C à une autre action.
    if (name === "center" && code === undefined && codes.has(base))
      key = Object.values(defaults).find((candidate) => !codes.has(candidate));
    if (codes.has(key)) {
      cfg.keys = {};
      break;
    }
    codes.add(key);
    if (key !== base) cfg.keys[name] = key;
  }
  return cfg;
}

export function loadGame(storage, report = {}) {
  report.source = "empty";
  for (const key of ["berteSave", "berteBackup"]) {
    try {
      const raw = storage.getItem(key);
      if (raw == null) continue;
      const state = restoreProgress(raw);
      report.source = key === "berteBackup" ? "backup" : "primary";
      return state;
    } catch {
      report.source = "unreadable";
    }
  }
  return restoreProgress('{"step":0}');
}

export function storeGame(storage, state, options) {
  let progress = false,
    settings = false;
  try {
    const previous = storage.getItem("berteSave");
    const updated = JSON.stringify(state);
    restoreProgress(updated);
    if (previous !== updated) {
      // Priorité à la partie courante si l'espace manque pour une seconde copie.
      storage.setItem("berteSave", updated);
      progress = true;
      if (previous) {
        restoreProgress(previous);
        storage.setItem("berteBackup", previous);
      } else if (!storage.getItem("berteBackup"))
        storage.setItem("berteBackup", updated);
    } else progress = true;
  } catch {}
  settings = storeOptions(storage, options);
  return { progress, settings };
}

export function storeOptions(storage, options) {
  try {
    const serialized = JSON.stringify(options);
    if (storage.getItem("berteOptions") !== serialized)
      storage.setItem("berteOptions", serialized);
    return true;
  } catch {
    return false;
  }
}
