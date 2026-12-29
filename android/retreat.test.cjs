const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({
    executablePath: "/usr/bin/chromium",
    args: [
      "--no-sandbox",
      "--enable-unsafe-swiftshader",
      "--use-angle=swiftshader",
    ],
  });
  try {
    const page = await browser.newPage({
      viewport: { width: 533, height: 300 },
      isMobile: true,
      hasTouch: true,
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const url = "https://appassets.androidplatform.net/index.html",
      body = require("fs").readFileSync(process.argv[2]);
    // Seule la page locale de la WebView est disponible pendant la reprise du combat.
    await page.route("**/*", (route) => {
      if (route.request().url() === url)
        return route.fulfill({ contentType: "text/html", body });
      errors.push("Requête externe inattendue");
      return route.abort();
    });
    await page.goto(url);
    await page.evaluate(
      () =>
        (localStorage.berteSave = JSON.stringify({
          step: 4,
          pos: [-18, 0.05, 19],
          coins: [0, 1],
          timi: true,
        })),
    );
    const start = async () => {
      await page.reload();
      await page.tap("#start");
    };
    const tap = (name) => page.getByRole("button", { name, exact: true }).tap();
    const read = () => page.evaluate(() => JSON.parse(localStorage.berteSave));
    await start();
    await page.waitForFunction(() =>
      document.getElementById("boss").textContent.includes("Kraken"),
    );
    const key = (i) =>
      page.evaluate((i) => {
        berteKey(i, true, 4);
        berteKey(i, false, 4);
      }, i);
    await key(6);
    await key(7);
    await key(9);
    const before = await read();
    assert.equal(before.fight.hp, 4);
    await tap("Se replier au placard");
    await page.evaluate(() => berteBack());
    assert.match(await page.innerText("h2"), /Pause/);
    assert.deepEqual(await read(), before);
    await tap("Se replier au placard");
    await tap("Annuler");
    assert.deepEqual(await read(), before);
    await tap("Se replier au placard");
    if (process.argv.includes("--galerie"))
      await page.screenshot({ path: "/tmp/berte-repli.jpg", quality: 95 });
    await page.evaluate(() => {
      const set = Storage.prototype.setItem;
      Storage.prototype.setItem = function (k, v) {
        if (k === "berteSave") throw Error("Quota");
        set.call(this, k, v);
      };
      window.repair = () => {
        Storage.prototype.setItem = set;
      };
    });
    await tap("Confirmer le repli");
    assert.match(await page.innerText("#panel"), /non enregistrée/);
    assert.deepEqual(await read(), before);
    await page.evaluate(() => {
      repair();
      berteSleep();
      berteWake();
    });
    assert.doesNotMatch(await page.innerText("#panel"), /non enregistrée/);
    const saved = await read();
    assert.equal(saved.fight, undefined);
    assert.deepEqual(saved.pos, [0, 0.05, 19]);
    assert.equal(saved.step, 4);
    assert.equal(saved.timi, true);
    assert.deepEqual(saved.coins, [0, 1]);
    await tap("Continuer");
    assert.equal(await page.isVisible("#hud"), true);
    await start();
    assert.equal(await page.isVisible("#hud"), true);
    assert.equal(await page.innerText("#boss"), "");
    // Laisser le Kraken enlever le dernier cœur. La démo ne doit ni
    // lancer une revanche ni écraser la sauvegarde de retour au placard.
    await page.evaluate(() => {
      berteSleep();
      localStorage.berteSave = JSON.stringify({
        step: 4,
        pos: [-18, 0.05, 19],
        coins: [0, 1],
        timi: true,
        fight: { id: 0, hp: 2, hearts: 1 },
      });
    });
    await start();
    // Refuser seulement le retour au placard, après le dernier cœur.
    await page.evaluate(() => {
      const set = Storage.prototype.setItem;
      Storage.prototype.setItem = function (key, value) {
        if (key === "berteSave" && !JSON.parse(value).fight)
          throw Error("Quota");
        set.call(this, key, value);
      };
      window.repair = () => { Storage.prototype.setItem = set; };
    });
    await tap("Reprendre le combat");
    const retry = "Réessayer la sauvegarde";
    await page.getByRole("button", { name: retry, exact: true })
      .waitFor({ timeout: 90000 });
    assert.match(await page.innerText("#panel"), /non enregistrée/);
    const oldFight = await read();
    assert.equal(oldFight.fight.hearts, 1);
    await tap(retry);
    assert.deepEqual(await read(), oldFight);
    await page.evaluate(() => repair());
    await tap(retry);
    await page
      .getByRole("button", { name: "Retenter", exact: true })
      .waitFor({ timeout: 90000 });
    const home = await read();
    assert.deepEqual(home.pos, [0, 0.05, 19]);
    assert.equal(home.fight, undefined);
    if (process.argv.includes("--galerie"))
      await page.screenshot({ path: "/tmp/berte-retenter.jpg", quality: 95 });
    await tap("Conseil de Timi");
    await page.evaluate(() => {
      berteSleep();
      berteWake();
    });
    assert.deepEqual(await read(), home);
    await tap("Retour");
    await tap("Conseil de Timi");
    await tap("Retenter");
    const fresh = await read();
    assert.deepEqual(fresh.pos, [-18, 0.05, 21]);
    assert.equal(fresh.fight.hearts, 5);
    assert.equal(fresh.fight.hp, 5);
    assert.deepEqual(fresh.coins, [0, 1]);
    await key(9);
    await start();
    assert.match(await page.innerText("#panel"), /5 \/ 5/);
    assert.deepEqual(errors, []);
    console.log("Repli depuis la pause, annulation, quota et reprise validés");
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
