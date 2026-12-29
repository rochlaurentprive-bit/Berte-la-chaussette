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
    // Seule la page locale de la WebView est disponible pendant le direct.
    await page.route("**/*", (route) => {
      if (route.request().url() === url)
        return route.fulfill({ contentType: "text/html", body });
      errors.push("Requête externe inattendue");
      return route.abort();
    });
    await page.goto(url);
    await page.evaluate(() => {
      localStorage.berteSave = JSON.stringify({
        step: 3,
        pos: [0, 0.05, 15],
        coins: [2, 4],
      });
    });
    const tap = (name) => page.getByRole("button", { name, exact: true }).tap();
    const key = (i) =>
      page.evaluate((i) => {
        berteKey(i, true, 6);
        berteKey(i, false, 6);
      }, i);
    const read = () => page.evaluate(() => JSON.parse(localStorage.berteSave));
    const play = async () => {
      await page.reload();
      await page.tap("#start");
      await page.tap("#book");
      await tap("Mes indices · 3");
      await page.locator("#panel button").filter({ hasText: "Atelier" }).tap();
    };
    const check = async () => {
      assert.ok(
        await page.locator("#panel").evaluate(
          (panel) =>
            panel.getBoundingClientRect().top >= 60 &&
            panel.scrollHeight <= panel.clientHeight + 1 &&
            [...panel.querySelectorAll("button")].every((button) => {
              const b = button.getBoundingClientRect();
              return (
                b.height >= 48 &&
                b.left >= 0 &&
                b.right <= innerWidth &&
                b.bottom <= innerHeight
              );
            }),
        ),
        await page.innerText("#panel"),
      );
    };
    await play();
    await page.setViewportSize({ width: 360, height: 203 });
    await check();
    await tap("Cacher le modèle");
    await tap("Rose");
    assert.equal((await read()).stitchDraft, "R");
    await tap("Revoir");
    assert.equal((await read()).stitchDraft, undefined);
    await tap("Cacher le modèle");
    await tap("Rose");
    await tap("Blanc");
    assert.equal((await read()).stitchDraft, undefined);
    assert.match(await page.innerText("#panel"), /Recommence/);
    assert.equal((await read()).stitches, undefined);
    await tap("Réessayer");
    for (const [i, pattern] of ["RRB", "BRBRR", "RBBRRBR"].entries()) {
      await check();
      if (process.argv.includes("--galerie"))
        await page.screenshot({
          path: "/tmp/berte-mailles-" + i + ".jpg",
          quality: 96,
        });
      await tap("Cacher le modèle");
      await check();
      await page.evaluate((i) => {
        const write = Storage.prototype.setItem;
        const blocked = ["berteSave", "berteBackup"][i];
        Storage.prototype.setItem = function (key, value) {
          if (key === blocked) throw Error("Quota");
          write.call(this, key, value);
        };
        window.restoreWrites = () => { Storage.prototype.setItem = write; };
      }, i);
      assert.equal(await page.locator("#panel button svg").count(), 2);
      if (i === 2) {
        await page.evaluate(() => {
          berteKey(4, true, 6);
          berteKey(4, true, 6);
          berteKey(4, false, 6);
        });
        assert.match(await page.innerText("#panel"), /Maille 2 sur 7/);
        await check();
        await key(5);
        assert.equal((await read()).stitchDraft, "RB");
        await page.reload();
        await page.tap("#start");
        assert.match(await page.innerText("#panel"), /Maille 3 sur 7/);
        await check();
        if (process.argv.includes("--galerie")) {
          await page.setViewportSize({width:800,height:420});
          await page.screenshot({path:"/tmp/berte-couture.jpg",quality:95});
          await page.setViewportSize({width:360,height:203});
        }
        for (const letter of pattern.slice(2))
          await key(letter === "R" ? 4 : 5);
        await key(4);
        await key(5);
        assert.match(await page.innerText("#panel"), /Bravo/);
      } else if (i === 0) {
        await key(0);
        assert.match(await page.innerText("#panel"), /Non enregistré/);
        await key(0);
        await key(13);
        await key(0);
      } else
        for (const letter of pattern)
          await tap(letter === "R" ? "Rose" : "Blanc");
      await check();
      if (i < 2) {
        const retry = "Réessayer la sauvegarde";
        const warning = i ? /Copie de secours en attente/ : /Sauvegarde indisponible/;
        assert.match(await page.innerText("#panel"), warning);
        await tap(retry);
        assert.match(await page.innerText("#panel"), warning);
        if (i) {
          await page.getByRole("button", {name:retry}).focus();
          await page.evaluate(() => {
            berteSleep();
            restoreWrites();
            berteWake();
          });
          assert.equal(await page.evaluate(() => document.activeElement.innerText), "Modèle suivant");
          assert.equal(await page.locator("[data-save-retry]").count(), 0);
        } else {
          await page.evaluate(() => restoreWrites());
          await key(0);
        }
        assert.match(await page.innerText("#panel"), /Bravo/);
        await check();
        if (i) assert.equal(await page.evaluate(() =>
          JSON.parse(localStorage.berteBackup).stitches), 1);
      }
      const saved = await read();
      assert.equal(saved.stitches, i + 1);
      assert.equal(saved.stitchDraft, undefined);
      assert.equal(saved.step, 3);
      assert.deepEqual(saved.coins, [2, 4]);
      if (i === 0) await play();
      else if (i === 1) await tap("Modèle suivant");
    }
    assert.match(await page.innerText("#panel"), /nœud fleuri/);
    await tap("Voir le nœud");
    await check();
    assert.match(await page.innerText("#panel"), /on fait la paire/);
    await tap("Changer de fil");
    assert.equal((await read()).bowThread, "Lagon");
    await check();
    await key(5);
    assert.equal((await read()).bowThread, "Lavande");
    await key(4);
    assert.equal((await read()).bowThread, "Lagon");
    await page.setViewportSize({ width: 800, height: 420 });
    await check();
    if (process.argv.includes("--galerie"))
      await page.screenshot({path:"/tmp/berte-noeud.jpg", quality:95});
    await tap("Retour aux indices");
    assert.match(await page.innerText("#panel"), /3 ?\/ ?3/);
    const completed = await read();
    await page.setViewportSize({width:360,height:203});
    await play();
    assert.ok(await page.locator("#panel").evaluate(p =>
      p.scrollHeight<=p.clientHeight+1 && [...p.querySelectorAll("button")].every(b =>
        b.getBoundingClientRect().height>=48 && b.getBoundingClientRect().bottom<=innerHeight)));
    await tap("7 mailles");
    assert.match(await page.innerText("h2"), /3.3/);
    await key(1);
    await tap("Atelier · 3/3");
    await tap("Voir le nœud");
    await check();
    assert.match(await page.innerText("#panel"), /Fil · Lagon/);
    await key(4);
    assert.equal((await read()).bowThread, undefined);
    await key(4);
    assert.equal((await read()).bowThread, "Soleil");
    await tap("Changer de fil");
    await tap("Changer de fil");
    await key(1);
    assert.deepEqual(await read(), completed);
    assert.deepEqual(errors, []);
    console.log("Atelier tactile, manette, erreur et reprise validés");
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
