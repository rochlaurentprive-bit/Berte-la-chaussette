const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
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
      viewport: { width: 568, height: 320 },
      isMobile: true,
      hasTouch: true,
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const url = "https://appassets.androidplatform.net/index.html";
    const body = fs.readFileSync(process.argv[2]);
    await page.route(url, (r) => r.fulfill({ contentType: "text/html", body }));
    await page.goto(url);
    await page.evaluate(() => {
      localStorage.berteSave = "!";
      localStorage.berteBackup = "?";
    });
    await page.reload();
    await page.tap("#start");
    assert.match(await page.innerText("h2"), /inaccessible/);
    await page.evaluate(() => berteBack());
    await page.tap("#options");
    await page.evaluate(() => {
      const el = document.getElementById("theme");
      el.value = 40;
      el.oninput();
    });
    assert.equal(await page.evaluate(() => localStorage.berteSave), "!");
    await page.evaluate(() => {
      localStorage.berteBackup = JSON.stringify({
        step: 12,
        won: [0, 1, 2, 3, 4],
        coins: [0, 1, 2],
        timi: true,
        medals: [0, 3],
        gift: "lunettes",
        pos: [0, 0.05, 19],
      });
    });
    await page.addInitScript(() => {
      const get = Storage.prototype.getItem;
      Storage.prototype.getItem = function (key) {
        if (key === "berteBackup" && this.failOnce === "yes") {
          delete this.failOnce;
          throw Error("Lecture indisponible");
        }
        return get.call(this, key);
      };
    });
    await page.evaluate(() => (localStorage.failOnce = "yes"));
    await page.reload();
    await page.tap("#start");
    assert.match(await page.innerText("h2"), /inaccessible/);
    await page.getByText("Commencer quand même", { exact: true }).tap();
    assert.equal(await page.evaluate(() => localStorage.berteSave), "!");
    assert.match(await page.innerText("h2"), /secours/);
    await page.getByText("Reprendre la copie", { exact: true }).tap();
    // Une deuxième fenêtre a réglé le volume pendant la partie.
    await page.evaluate(() => {
      localStorage.berteOptions = JSON.stringify({ theme: 17, fx: 29 });
    });
    await page.tap("#pause");
    assert.deepEqual(await page.evaluate(() => JSON.parse(localStorage.berteOptions)), {
      theme: 17,
      fx: 29,
    });
    const state = await page.evaluate(() => JSON.parse(localStorage.berteSave));
    assert.equal(state.step, 12);
    assert.equal(state.gift, "lunettes");
    assert.deepEqual(state.medals, [0, 3]);
    assert.equal(state.timi, true);
    assert.deepEqual(state.coins, [0, 1, 2]);
    await page.reload();
    await page.tap("#start");
    await page.locator("#hud").waitFor({ state: "visible" });
    // Panne de quota limitée à la copie secondaire.
    await page.evaluate(() => {
      const write = Storage.prototype.setItem;
      window.releaseQuota = () => (Storage.prototype.setItem = write);
      Storage.prototype.setItem = function (k, v) {
        if (k === "berteBackup") throw Error("quota");
        return write.call(this, k, v);
      };
      berteAxes([1, 0, 0, 0, 0, 0, 0, 0, 0, 0], 4);
    });
    await page.evaluate(
      () =>
        new Promise((done) =>
          requestAnimationFrame(() => requestAnimationFrame(() => done())),
        ),
    );
    await page.evaluate(() => {
      berteAxes([0, 0, 0, 0, 0, 0, 0, 0, 0, 0], 4);
      berteBack();
    });
    assert.match(await page.innerText("[role=alert]"), /Copie de secours/);
    const primary = await page.evaluate(() => localStorage.berteSave);
    await page.evaluate(() => releaseQuota());
    await page.getByText("Réessayer la sauvegarde", { exact: true }).tap();
    assert.equal(await page.locator("[role=alert]").count(), 0);
    assert.equal(await page.evaluate(() => localStorage.berteSave), primary);
    // Simuler le stockage qui ignore la suppression de la seconde copie.
    await page.evaluate(() => {
      const remove = Storage.prototype.removeItem;
      window.enableErase = () => (Storage.prototype.removeItem = remove);
      Storage.prototype.removeItem = function (k) {
        if (k !== "berteBackup") return remove.call(this, k);
      };
    });
    const tap = (name) => page.getByRole("button", { name, exact: true }).tap();
    await tap("Recommencer");
    await tap("Effacer");
    assert.match(await page.innerText("h2"), /Effacement impossible/);
    assert.equal(await page.evaluate(() => localStorage.berteSave), primary);
    await tap("Retour");
    await page.evaluate(() => enableErase());
    await tap("Recommencer");
    await tap("Effacer");
    await page.getByRole("button", { name: /Jouer/ }).waitFor();
    assert.ok(
      await page.evaluate(
        () =>
          !localStorage.berteSave &&
          !localStorage.berteBackup &&
          !!localStorage.berteOptions,
      ),
    );
    assert.deepEqual(errors, []);
    console.log(
      "Reprise Android après corruption et restauration des souvenirs validées",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
