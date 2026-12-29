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
        if (key === "berteSave" && this.failPrimary === "yes") {
          delete this.failPrimary;
          throw Error("Stockage en cours de démarrage");
        }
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
    await page.evaluate(() => berteBack());
    const badge = page.locator("#pause");
    assert.equal(await badge.getAttribute("data-save"), "partial");
    assert.match(await badge.getAttribute("aria-label"), /secours/);
    assert.equal(await badge.evaluate(el => getComputedStyle(el,"::after").content), '"!"');
    await badge.tap();
    const primary = await page.evaluate(() => localStorage.berteSave);
    await page.evaluate(() => releaseQuota());
    await page.getByText("Réessayer la sauvegarde", { exact: true }).tap();
    assert.equal(await page.locator("[role=alert]").count(), 0);
    assert.equal(await page.evaluate(() => localStorage.berteSave), primary);
    assert.equal(await badge.getAttribute("data-save"), null);
    assert.equal(await page.textContent("#saveNotice"), "");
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
    // Laisser la réparation de secours en attente en entrant dans le menu
    // d’effacement. pagehide ne doit pas ressusciter la partie supprimée.
    await page.evaluate(() => {
      enableErase();
      berteBack();
      berteAxes([-1, 0, 0, 0, 0, 0, 0, 0, 0, 0], 4);
    });
    await page.evaluate(() => new Promise(done =>
      requestAnimationFrame(() => requestAnimationFrame(() => done()))));
    await page.evaluate(() => {
      berteAxes([0, 0, 0, 0, 0, 0, 0, 0, 0, 0], 4);
      const write = Storage.prototype.setItem;
      Storage.prototype.setItem = function (k, v) {
        if (k === "berteBackup") throw Error("quota");
        return write.call(this, k, v);
      };
      berteBack();
      Storage.prototype.setItem = write;
    });
    assert.match(await page.innerText("[role=alert]"), /Copie de secours/);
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
    // Une copie affichée n’est plus forcément celle qui existe au clic.
    await page.evaluate(() => {
      localStorage.berteBackup = JSON.stringify({ step: 1, coins: [0] });
    });
    await page.reload();
    await page.tap("#start");
    await page.evaluate(() => {
      localStorage.berteBackup = JSON.stringify({ step: 3, coins: [0, 1, 2] });
    });
    await tap("Reprendre la copie");
    assert.match(await page.innerText("#panel"), /3 boutons/);
    await page.evaluate(() => localStorage.removeItem("berteBackup"));
    await tap("Reprendre la copie");
    assert.match(await page.innerText("h2"), /effacée/);
    assert.equal(await page.evaluate(() => localStorage.getItem("berteSave")), null);
    // Une panne passagère de la principale ne doit pas ramener à l’étape 1.
    await page.evaluate(() => {
      localStorage.berteSave = JSON.stringify({ step: 12, gift: "chemise" });
      localStorage.berteBackup = JSON.stringify({ step: 1 });
      localStorage.failPrimary = "yes";
    });
    await page.reload();
    await page.tap("#start");
    await tap("Reprendre la copie");
    await page.tap("#pause");
    assert.match(await page.innerText("h2"), /Pause/);
    assert.equal(await page.locator("[role=alert]").count(), 0);
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.berteSave).gift), "chemise");
    // La carte postale suspend les sauvegardes périodiques dès le lancement.
    // Vérifier les deux emplacements avant toute réponse au dialogue.
    await page.reload();
    const backup = await page.evaluate(() => {
      localStorage.berteSave = "{";
      return localStorage.berteBackup = JSON.stringify({
        step: 9, pendingGift: "lunettes", pos: [-3, 1.59, -12],
      });
    });
    await page.reload();
    await page.tap("#start");
    assert.equal(await page.evaluate(() => localStorage.berteSave), "{");
    await tap("Reprendre la copie");
    assert.match(await page.innerText("h2"), /lunettes/);
    assert.equal(await page.evaluate(() => localStorage.berteBackup), backup);
    const fixed = await page.evaluate(() => JSON.parse(localStorage.berteSave));
    assert.equal(fixed.step, 9);
    assert.equal(fixed.pendingGift, "lunettes");
    assert.deepEqual(fixed.pos, [-3, 1.59, -12]);
    // L’accès à l’objet lui-même peut échouer avant le premier getItem.
    await page.addInitScript(() => {
      const saved = window.localStorage;
      Object.defineProperty(window, "localStorage", {
        configurable: true,
        get() {
          delete window.localStorage;
          Object.defineProperty(window, "localStorage", { value: saved });
          throw Error("Stockage encore verrouillé");
        },
      });
    });
    await page.reload();
    await page.tap("#start");
    await tap("Commencer quand même");
    assert.match(await page.innerText("h2"), /lunettes/);
    await page.evaluate(() => localStorage.removeItem("berteSave"));
    await page.reload();
    await page.tap("#start");
    await tap("Commencer quand même");
    await page.evaluate(() => localStorage.failOnce = "yes");
    await tap("Reprendre la copie");
    assert.match(await page.innerText("h2"), /Copie inaccessible/);
    assert.equal(await page.evaluate(() => localStorage.getItem("berteSave")), null);
    assert.equal(await page.evaluate(() => localStorage.berteBackup), backup);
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
