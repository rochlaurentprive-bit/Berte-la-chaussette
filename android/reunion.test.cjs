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
    // Seule la page locale de la WebView est disponible pendant le choix du souvenir.
    await page.route("**/*", (route) => {
      if (route.request().url() === url)
        return route.fulfill({ contentType: "text/html", body });
      errors.push("Requête externe inattendue");
      return route.abort();
    });
    await page.goto(url);
    const tap = (name) => page.getByRole("button", { name, exact: true }).tap();
    const key = (i) =>
      page.evaluate((i) => {
        berteKey(i, true, 6);
        berteKey(i, false, 6);
      }, i);
    const read = () => page.evaluate(() => JSON.parse(localStorage.berteSave));
    await page.evaluate(() => {
      localStorage.berteSave = JSON.stringify({
        step:11, gift:"lunettes", coins:[0,1], pos:[0,.05,15.6], bestRings:12
      });
    });
    const start = async (resume=false) => {
      await page.reload();
      if (resume) assert.equal(await page.innerText("#start small"),"Retrouvailles");
      await page.tap("#start");
    };
    await start();
    await page.tap("#prompt");
    for (const [part, title] of [["micheline","Micheline"],["berte","Berte"]]) {
      assert.equal(await page.innerText("h2"), title);
      const saved = await read();
      assert.equal(saved.reunion, part);
      await start(true);
      assert.equal(await page.innerText("h2"), title);
      assert.deepEqual(await read(), saved);
      if (part === "berte") assert.match(await page.innerText("#panel"), /lunettes/);
      if (process.argv.includes("--galerie"))
        await page.screenshot({path:"/tmp/berte-reunion-"+part+".png"});
      await key(0);
    }
    assert.match(await page.innerText("h2"), /Affaire classée/);
    assert.match(await page.innerText("#panel"), /six paires/);
    for (const [width,height] of [[360,203],[432,243],[480,271],[533,300],[800,380]]) {
      await page.setViewportSize({width,height});
      await page.evaluate(() => document.fonts.ready);
      assert.ok(await page.locator("#panel").evaluate(panel =>
        panel.scrollHeight <= panel.clientHeight + 1 &&
        [...panel.querySelectorAll("button")].every(button => {
          const box = button.getBoundingClientRect();
          return box.height >= 48 && box.x >= 0 && box.right <= innerWidth && box.bottom <= innerHeight;
        })), "Fin visible sans défilement "+width);
      if (width===360 && process.argv.includes("--galerie"))
        await page.screenshot({path:"/tmp/berte-fin-360.png"});
    }
    await key(15);
    assert.equal(await page.evaluate(() => document.activeElement.textContent), "En direct sur Téléplacard");
    await key(15);
    assert.equal(await page.evaluate(() => document.activeElement.textContent), "Carnet");
    const final = await read();
    assert.equal(final.step,12);
    assert.equal(final.reunion,undefined);
    assert.equal(final.gift,"lunettes");
    assert.deepEqual(final.coins,[0,1]);
    await key(0);
    await tap("Mes indices · 12");
    const before = await read();
    await tap("Revoir les retrouvailles");
    await key(0);
    await tap("Retour aux indices");
    assert.match(await page.innerText("h2"), /Une paire réunie/);
    assert.deepEqual(await read(), before);
    assert.deepEqual(errors, []);
    console.log("Reprise des deux jumelles, fin et relecture hors ligne validées");
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
