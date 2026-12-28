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
    const stopAfterHit = (openBook = false) =>
      page.waitForFunction((openBook) => {
        if (!document.querySelector("#boss").textContent.includes("portée"))
          return false;
        if (openBook) {
          berteKey(6, true, 14);
          berteKey(6, false, 14);
          const defense = JSON.parse(localStorage.berteSave).fight;
          if (defense?.spell !== 5 || defense.recharge !== 3)
            throw Error("Bouclier non enregistré");
        }
        berteKey(7, true, 14);
        berteKey(7, false, 14);
        // Contrôler l’écriture avant toute autre cause de sauvegarde.
        const hit = JSON.parse(localStorage.berteSave).fight;
        if (!openBook && hit?.hp === 4) return false;
        if (hit?.attack !== 0.46) throw Error("Recharge de frappe absente");
        if (hit?.hp !== (openBook ? 4 : 3))
          throw Error("Dernière frappe absente avant la pause");
        if (openBook) {
          berteKey(3, true, 14);
          berteKey(3, false, 14);
        }
        berteSleep();
        return true;
      }, openBook);
    await stopAfterHit(true);
    assert.match(await page.innerText("h2"), /Carnet/);
    const battle = (await read()).fight;
    assert.equal(battle.id, 0);
    assert.equal(battle.hp, 4);
    await start();
    assert.match(await page.innerText("h2"), /Kraken/);
    assert.match(await page.innerText("#panel"), /4 \/ 5/);
    assert.match(await page.innerText("#panel"), /Bouclier actif · 2 s/);
    await tap("Reprendre le combat");
    await stopAfterHit();
    assert.equal((await read()).fight.hp, 3);
    assert.ok((await read()).fight.spell > 3);
    await start();
    await tap("Se replier au placard");
    const saved = await read();
    assert.equal(saved.step, 4);
    assert.equal(saved.fight, undefined);
    assert.equal(saved.timi, true);
    assert.deepEqual(saved.coins, [0, 1]);
    assert.equal(saved.pos[2], 19);
    assert.equal(saved.pos[0], 0);
    await start();
    await page.locator("#hud").waitFor({ state: "visible" });
    assert.deepEqual(errors, []);
    console.log(
      "Combat du Kraken repris deux fois et retour au placard vérifiés",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
