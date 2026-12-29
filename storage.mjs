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
  const cfg = { theme: 62, fx: 85, ambient: 65, voice: 0, speed: 50, invertTouch: false, invertStick: false, stickRight: false, reduceMotion: false, keys: {} };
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
  for (const field of ["invertTouch", "invertStick", "stickRight", "reduceMotion"])
    cfg[field] = saved?.[field] === true;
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
  delete report.unverified;
  delete report.unverifiedBackup;
  delete report.removal;
  delete report.pendingBackup;
  report.primary = null;
  report.conflict = false;
  delete report.backup;
  for (const key of ["berteSave", "berteBackup"]) {
    try {
      // Si getItem échoue, ne jamais considérer une copie réapparue
      // comme un emplacement libre lors du premier enregistrement.
      if (key === "berteBackup") report.backup = null;
      const raw = storage.getItem(key);
      if (key === "berteSave") report.primary = raw ?? null;
      else report.backup = raw ?? null;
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

// Si une autre fenêtre a remplacé ou effacé la partie, ne pas la réécrire
// avec un ancien point de contrôle au moment où la WebView se ferme.
export function currentSave(
  storage,
  report,
  previous = storage.getItem("berteSave"),
) {
  if (!report) return true;
  // La relecture immédiate peut avoir échoué après une écriture réussie.
  if (report.unverified && previous === report.unverified) {
    if (validSave(report.primary)) report.pendingBackup = report.primary;
    report.primary = previous;
    delete report.backup;
  }
  delete report.unverified;
  // En mode récupération, les deux lectures ne sont pas atomiques.
  // Vérifier la principale une dernière fois après lecture du secours.
  let changed = (previous ?? null) !== report.primary;
  if (!changed && "backup" in report) {
    const copy = storage.getItem("berteBackup") ?? null;
    // La vérification a pu être interrompue après l’écriture de la copie.
    if (copy === report.unverifiedBackup) report.backup = copy;
    delete report.unverifiedBackup;
    changed = copy !== report.backup ||
      (storage.getItem("berteSave") ?? null) !== report.primary;
  }
  report.conflict = changed;
  return !changed;
}

function validSave(raw) {
  try {
    restoreProgress(raw);
    return true;
  } catch {
    return false;
  }
}

export function storeGame(storage, state, options, report) {
  let progress = false;
  try {
    const previous = storage.getItem("berteSave") ?? null;
    if (!currentSave(storage, report, previous))
      return { progress: false, settings: options === undefined, conflict: true };
    const conflict = () => {
      if (report) {
        report.conflict = true;
        delete report.unverified;
        delete report.pendingBackup;
      }
      return { progress: false, settings: options === undefined, conflict: true };
    };
    const updated = JSON.stringify(state);
    restoreProgress(updated);
    if (previous !== updated) {
      storage.setItem("berteSave", updated);
      if (report) report.unverified = updated;
      const confirmed = storage.getItem("berteSave") ?? null;
      // Une écriture ignorée laisse la valeur précédente en place. Une
      // troisième valeur indique une modification concurrente dès ce point.
      if (confirmed !== updated && confirmed !== previous) return conflict();
      if (confirmed !== updated) throw new Error("Écriture non confirmée");
    }
    progress = true;
    if (report) {
      delete report.unverified;
      report.primary = updated;
      delete report.backup;
    }
    // En cas de quota temporaire, réessayer même si la partie n’a pas changé.
    const rotating = previous !== updated && validSave(previous);
    if (report && rotating) report.pendingBackup = previous;
    const backup = storage.getItem("berteBackup");
    // Une copie en attente identique à la principale signale une vérification
    // interrompue. Ne la recréer que si la copie est absente ou illisible.
    const pending = report?.pendingBackup;
    const target = rotating
      ? previous
      : !validSave(backup)
        ? updated
        : pending === updated ? undefined : pending;
    // Une autre fenêtre peut remplacer la principale pendant la lecture
    // de la copie, même quand celle-ci contient déjà le bon point de reprise.
    if (storage.getItem("berteSave") !== updated) return conflict();
    if (target && backup !== target) {
      // Conserver le contenu attendu si la rotation échoue. Une autre
      // fenêtre peut modifier la copie sans changer la principale.
      if (report) report.backup = backup ?? null;
      // La principale peut rester identique pendant qu’une autre fenêtre
      // répare ou remplace uniquement la copie. Vérifier avant de la toucher.
      const latest = storage.getItem("berteBackup") ?? null;
      if (latest !== (backup ?? null) && latest !== target) return conflict();
      if (latest !== target) {
        // Un effacement pendant la relecture du secours peut laisser deux
        // emplacements vides. Ne pas recréer la partie depuis notre mémoire.
        if (storage.getItem("berteSave") !== updated) return conflict();
        storage.setItem("berteBackup", target);
      }
      if (report) report.unverifiedBackup = target;
      const confirmed = storage.getItem("berteBackup") ?? null;
      if (report) delete report.unverifiedBackup;
      if (confirmed !== target && confirmed !== (backup ?? null)) return conflict();
      if (report && confirmed === target) delete report.backup;
      if (storage.getItem("berteSave") !== updated) return conflict();
      if (confirmed !== target)
        throw new Error("Copie non confirmée");
    }
    if (report) delete report.pendingBackup;
  } catch {
    if (progress && report && !report.pendingBackup)
      report.pendingBackup = report.primary;
  }
  return {
    progress,
    settings: options === undefined || storeOptions(storage, options),
  };
}

// Effacer la copie lisible en dernier, même après une récupération partielle.
// Le rapport suit chaque suppression vérifiée pour permettre un nouvel essai.
export function eraseGame(storage, report) {
  // Une suppression peut réussir juste avant une panne de lecture. Seul un
  // nouvel effacement explicite peut acquitter cette absence. Ne jamais
  // accepter une valeur de remplacement écrite entre les deux essais.
  if (report.removal) {
    const key = report.removal;
    if (storage.getItem(key) == null) {
      if (key === "berteSave") report.primary = null;
      else report.backup = null;
    }
    delete report.removal;
  }
  if (!currentSave(storage, report)) return false;
  const keys = validSave(report.primary)
    ? ["berteBackup", "berteSave"]
    : ["berteSave", "berteBackup"];
  for (const key of keys) {
    if (!currentSave(storage, report)) return false;
    if (key === "berteBackup" && !("backup" in report)) {
      report.backup = storage.getItem(key) ?? null;
      if (!currentSave(storage, report)) return false;
    }
    storage.removeItem(key);
    report.removal = key;
    if (storage.getItem(key) != null)
      throw new Error("Effacement non confirmé");
    delete report.removal;
    if (key === "berteSave") report.primary = null;
    else report.backup = null;
  }
  delete report.pendingBackup;
  return currentSave(storage, report);
}

function mergeOptions(raw, options, changed) {
  if (!changed || raw == null) return options;
  let saved;
  try {
    saved = JSON.parse(raw);
  } catch {}
  if (!saved || typeof saved !== "object" || Array.isArray(saved)) return options;
  // Les raccourcis constituent une seule répartition de touches.
  for (const field of changed) saved[field] = options[field];
  return saved;
}

export function storeOptions(storage, options, changed) {
  try {
    let raw = storage.getItem("berteOptions");
    // Une seule nouvelle fusion en cas de changement. Au-delà, laisser le
    // réglage en attente et rendre la main au jeu, sans écraser l’autre fenêtre.
    for (let attempt = 0; attempt < 2; attempt++) {
      const serialized = JSON.stringify(mergeOptions(raw, options, changed));
      if (raw === serialized) return true;
      const latest = storage.getItem("berteOptions");
      if (latest === serialized) return true;
      if (latest !== raw) {
        if (latest == null || !changed) return false;
        raw = latest;
        continue;
      }
      storage.setItem("berteOptions", serialized);
      return storage.getItem("berteOptions") === serialized;
    }
  } catch {}
  return false;
}
