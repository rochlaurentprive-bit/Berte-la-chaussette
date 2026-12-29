// Vérification locale du code courant sans générer de clé ni modifier un APK.
const { execFileSync } = require("node:child_process");
const { mkdtempSync } = require("node:fs");
const { tmpdir } = require("node:os");
const { join } = require("node:path");
const html = join(mkdtempSync(join(tmpdir(), "berte-")), "index.html");
const run = (file, ...args) => {
  console.log("→", file);
  execFileSync(process.execPath, [file, ...args], {
    cwd: __dirname,
    stdio: "inherit",
  });
};
// Refaire le parcours complet de l’atelier sur une page nouvellement compilée.
if (process.argv[2] === "--atelier") {
  for (const test of ["progress.test.mjs", "storage.test.mjs", "audio-mix.test.mjs", "android/bridge.test.cjs"])
    run(test);
  run("build.cjs");
  run("android/package.cjs", html);
  run("android/stitches.test.cjs", html);
  run("input.test.cjs");
  run("animation.test.cjs");
  console.log("Atelier vérifié sur", html);
  return;
}
for (const test of [
  "progress.test.mjs",
  "storage.test.mjs",
  "route.test.mjs",
  "resolution.test.mjs",
  "audio-mix.test.mjs",
  "narration.test.mjs",
  "android/bridge.test.cjs",
])
  run(test);
run("build.cjs");
run("android/package.cjs", html);
run("android/assets.test.cjs", html);
for (const test of [
  "camera.test.cjs",
  "animation.test.cjs",
  "combat.test.cjs",
  "counter.test.cjs",
  "lesson.test.cjs",
  "duel.test.cjs",
  "android/guardians.test.cjs",
  "android/spin.test.cjs",
  "android/race.test.cjs",
  "hud.test.cjs",
  "input.test.cjs",
  "collection.test.cjs",
  "beach.test.cjs",
  "twins.test.cjs",
  "rendering.test.cjs",
  "path-test.cjs",
  "audio-browser.test.cjs",
])
  run(test);
run("android/layout.test.cjs", html);
run("android/menus.test.cjs", html);
run("android/test.cjs", html);
// Contrôler la migration avec une vraie partie de la page publiée.
run("android/test.cjs", "--upgrade", html);
run("android/recovery.test.cjs", html);
run("android/home-save.test.cjs", html);
run("android/hands.test.cjs", html);
run("android/lanes.test.cjs", html);
run("android/climb.test.cjs", html);
run("android/call.test.cjs", html);
run("android/call.test.cjs", html, "--panne");
run("android/notes.test.cjs", html);
run("android/alarm.test.cjs", html);
run("android/photo.test.cjs", html);
run("android/broadcast.test.cjs", html);
run("android/broadcast.test.cjs", html, "--preuves");
run("android/cart.test.cjs", html);
run("android/clue.test.cjs", html);
run("android/clue.test.cjs", html, "--valise");
run("android/reunion.test.cjs", html);
run("android/reunion.test.cjs", html, "--panne");
run("android/beach.test.cjs", html);
run("android/shells.test.cjs", html);
run("android/witness.test.cjs", html);
run("android/witness.test.cjs", html, "--panne");
run("android/signature.test.cjs", html);
run("android/stitches.test.cjs", html);
run("android/boarding.test.cjs", html);
run("android/boarding.test.cjs", html, "--camera");
run("android/proof.test.cjs", html);
run("android/studio.test.cjs", html);
run("android/jump.test.cjs", html);
run("android/wash.test.cjs", html);
run("android/opening.test.cjs", html);
run("android/opening.test.cjs", html, "--motifs");
run("android/opening.test.cjs", html, "--panne");
run("android/map.test.cjs", html);
run("android/map.test.cjs", html, "--repere");
run("android/gift.test.cjs", html);
run("android/jose.test.cjs", html);
run("android/pairs.test.cjs", html);
run("android/fitting.test.cjs", html);
run("android/timi.test.cjs", html);
run("android/flash.test.cjs", html);
run("android/porthole.test.cjs", html);
run("android/teddy.test.cjs", html);
run("android/encounter.test.cjs", html);
run("android/retreat.test.cjs", html);
run("android/advice.test.cjs");
run("android/medals.test.cjs", html);
run("android/lesson.test.cjs", html);
run("android/rail.test.cjs", html);
console.log("Vérifications terminées. Page Android préparée dans", html);
