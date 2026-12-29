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
        // La première frappe est immédiate. La suivante peut partir en
        // cours d’image pendant la recharge, avec 50 ms de simulation au plus.
        const remaining = hit?.attack;
        if (!Number.isFinite(remaining) || remaining > .46 ||
            remaining < (openBook ? .46 : .41 - 1e-9))
          throw Error("Recharge de frappe incorrecte " + remaining);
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
    const snapshot = await read();
    for (const [width,height] of [[320,200],[360,203],[360,640],[533,300]]) {
      await page.setViewportSize({width,height});
      const fits=await page.locator("#panel").evaluate(p=>
        p.scrollHeight<=p.clientHeight+1 && p.scrollWidth<=p.clientWidth+1 &&
        [...p.querySelectorAll("button")].every(b=>b.offsetHeight>=48));
      assert.ok(fits,"reprise "+width+"×"+height);
      if (process.argv.includes("--galerie") && width===320)
        await page.screenshot({path:"/tmp/berte-reprise-kraken.jpg",quality:95});
    }
    await tap("Conseil de Timi");
    await page.evaluate(()=>{berteSleep();berteWake()});
    await tap("Retour");
    assert.deepEqual(await read(),snapshot);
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
    // Nouvelle approche, cette fois sans bouclier. Déclencher le saut à
    // l’invite de saut puis fermer avant de dépenser la riposte.
    await page.evaluate(() => {
      berteSleep();
      localStorage.berteSave = JSON.stringify({
        step: 4, pos: [-18, 0.05, 19], view: {yaw: 0, pitch: 0.38},
      });
    });
    await start();
    await page.waitForFunction(() => {
      const boss = document.getElementById("boss");
      if (boss.querySelector("strong")) window.sawWarning = true;
      if (window.sawWarning && boss.textContent.includes("Saute !")) {
        const jump = document.querySelector("#mobile [data-a=jump]");
        if (!jump.hasAttribute("data-wave") || getComputedStyle(jump).backgroundColor !== "rgb(255, 221, 126)")
          throw Error("Signal tactile absent");
        berteKey(0, true, 14);
        berteKey(0, false, 14);
        return true;
      }
    }, null, {timeout: 90000});
    await page.waitForFunction(() =>
      document.getElementById("boss").textContent.includes("Frappe +1"),
      null, {timeout: 90000});
    if (process.argv.includes("--galerie"))
      await page.screenshot({ path: "/tmp/berte-riposte.jpg", quality: 95 });
    await page.evaluate(() => berteSleep());
    assert.equal((await read()).fight.foam, true);
    await start();
    assert.match(await page.innerText("#panel"), /Frappe \+1/);
    await tap("Conseil de Timi");
    await tap("Reprendre");
    await page.tap("[data-a=hit]");
    const counter = (await read()).fight;
    assert.equal(counter.hp, 3);
    assert.equal(counter.foam, undefined);
    assert.deepEqual(errors, []);
    console.log(
      "Combat du Kraken, repli, saut à la manette et riposte tactile après reprise vérifiés",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
