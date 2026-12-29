const { chromium } = require("playwright");
const { execFileSync } = require("node:child_process");
const assert = require("node:assert");
(async () => {
  const upgrade = process.argv[2] === "--upgrade" ? process.argv[3] : null;
  if (process.argv[2] === "--upgrade" && !upgrade)
    throw new Error("Page HTML de développement manquante");
  const prepared = upgrade ? null : process.argv[2];
  const archive = require("node:path").join(
    __dirname,
    "../downloads/Berte-1.0.apk",
  );
  let body = prepared
    ? require("fs").readFileSync(prepared)
    : execFileSync("unzip", ["-p", archive, "assets/index.html"], {
        maxBuffer: 24e6,
      });
  const browser = await chromium.launch({
    executablePath: "/usr/bin/chromium",
    args: [
      "--no-sandbox",
      "--enable-unsafe-swiftshader",
      "--use-angle=swiftshader",
    ],
  });
  const p = await browser.newPage({
    viewport: { width: 800, height: 360 },
    hasTouch: true,
    isMobile: true,
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.route("https://appassets.androidplatform.net/index.html", (route) =>
    route.fulfill({ contentType: "text/html", body }),
  );
  await p.goto("https://appassets.androidplatform.net/index.html");
  await p.tap("#start");
  await p.tap("#panel button");
  await p.tap("#panel button");
  if (upgrade) {
    await p.evaluate(() => berteAxes([1, 0, 0, 0, 0, 0, 0, 0, 0, 0]));
    await p.evaluate(
      () =>
        new Promise((resolve) => {
          let count = 0;
          function walk() {
            if (++count < 9) requestAnimationFrame(walk);
            else resolve(true);
          }
          requestAnimationFrame(walk);
        }),
    );
    await p.evaluate(() => berteReset());
  }
  await p.tap("[data-a=jump]");
  if (prepared) {
    await p.evaluate(() => {
      berteAxes([0.6, 0, 0, 0, 0, 0, 0, 0, 0, 0], 12);
      berteReset(42);
    });
    assert.equal(await p.isVisible("#hud"), true);
    await p.evaluate(() => berteReset(12));
    assert.equal(await p.innerText("h2"), "Pause");
    await p.tap("#panel button");
    await p.tap("[data-a=jump]");
    await p.evaluate(() => {
      berteKey(9, true, 15);
      berteKey(9, false, 15);
    });
    assert.equal(await p.innerText("h2"), "Pause");
    await p.evaluate(() => berteBack());
  }
  await p.screenshot({ path: "/tmp/android.jpg" });
  await p.evaluate(() => {
    berteAxes([0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
    berteKey(9, true);
    berteKey(9, false);
  });
  assert.equal(await p.innerText("h2"), "Pause");
  await p.evaluate(() => {
    berteBack();
    berteSleep();
    berteWake();
  });
  assert.equal(await p.innerText("h2"), "Pause");
  await p.reload();
  assert.match(await p.innerText("#start"), /Continuer/);
  if (upgrade) {
    const read = () => p.evaluate(() => JSON.parse(localStorage.berteSave));
    const before = await read();
    assert.ok(Array.isArray(before.pos) && before.pos[0] > 0);
    body = require("fs").readFileSync(upgrade);
    await p.reload();
    assert.match(await p.innerText("#start"), /Continuer/);
    await p.tap("#start");
    await p.evaluate(() => berteSleep());
    assert.equal(await p.innerText("h2"), "Pause");
    const after = await read();
    assert.equal(after.step, before.step);
    assert.deepEqual(after.coins, before.coins);
    assert.deepEqual(after.won, before.won);
    assert.equal(after.pos[0], before.pos[0]);
    assert.equal(after.pos[2], before.pos[2]);
    assert.ok(after.view);
    const backup = await p.evaluate(() => localStorage.berteBackup);
    assert.ok(backup);
    const copy = JSON.parse(backup);
    for (const key of ["step","coins","won"]) assert.deepEqual(copy[key], before[key]);
    assert.equal(copy.pos[0], before.pos[0]);
    assert.equal(copy.pos[2], before.pos[2]);
    // Interrompre la première lecture après migration dans ce profil isolé.
    await p.evaluate(() => { localStorage.berteSave = '{"step":'; });
    await p.reload();
    await p.tap("#start");
    assert.equal(await p.innerText("h2"), "Copie de secours retrouvée");
    assert.equal(await p.evaluate(() => localStorage.berteBackup), backup);
    await p.getByRole("button",{name:"Reprendre la copie",exact:true}).tap();
    await p.evaluate(() => berteSleep());
    assert.equal(await p.innerText("h2"), "Pause");
    const repaired = await read();
    for (const key of ["step","coins","won"]) assert.deepEqual(repaired[key], before[key]);
    assert.equal(repaired.pos[0], before.pos[0]);
    assert.equal(repaired.pos[2], before.pos[2]);
    await p.reload();
    assert.match(await p.innerText("#start"), /Continuer/);
    console.log("Copie après migration et réparation de la partie validées");
    console.log(
      "Sauvegarde créée par la page 1.0 relue et enregistrée par la page de développement",
    );
  }
  assert.deepEqual(errors, []);
  console.log(
    prepared ? "Android HTML" : "Page extraite de l’APK 1.0",
    "OK: touch, controller, pause, resume, local save",
  );
  await browser.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
