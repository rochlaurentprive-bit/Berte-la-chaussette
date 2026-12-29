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
    // Seule la page locale de la WebView est disponible pendant la traversée.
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
          step: 12,
          pos: [-14, 0.05, -13],
          won: [0, 1, 2, 3, 4],
          gift: "lunettes",
          timi: true,
        })),
    );
    const initial = await page.evaluate(() => localStorage.berteSave);
    const start = async () => {
      await page.reload();
      await page.tap("#start");
    };
    const read = () => page.evaluate(() => JSON.parse(localStorage.berteSave));
    await start();
    const prompt = page.locator("#prompt");
    assert.match(await prompt.innerText(), /Vers Placard royal/);
    const bounds = await prompt.boundingBox();
    assert.ok(
      bounds.x > 0 && bounds.x + bounds.width < 533 && bounds.height >= 40,
    );
    await prompt.tap();
    await page.tap("#guide");
    await page.waitForFunction(() => {
      const percent = document.getElementById("guide").textContent;
      if (!percent.includes("%") || parseInt(percent) < 30) return false;
      berteSleep();
      return true;
    });
    const saved = await read();
    assert.equal(saved.ride.id, 2);
    assert.equal(saved.ride.manual, true);
    assert.ok(saved.ride.t >= 0.295 && saved.ride.t < 0.5);
    assert.deepEqual(saved.pos, [-14, 0.05, -13]);
    await start();
    const resumed = await page.evaluate(
      () => document.getElementById("guide").textContent,
    );
    assert.ok(resumed.includes("%") && parseInt(resumed) >= 30, resumed);
    await page.waitForFunction(
      () => !document.getElementById("book").hidden,
      null,
      { timeout: 90000 },
    );
    const landed = await read();
    assert.equal(landed.ride, undefined);
    assert.equal(landed.flight, undefined);
    assert.deepEqual(landed.pos, [-8, 0.05, 12]);
    assert.equal(landed.gift, "lunettes");
    assert.equal(landed.timi, true);
    await page.evaluate(() => {
      berteKey(2, true, 4);
      berteKey(2, false, 4);
      berteSleep();
    });
    const attached = await read();
    assert.equal(attached.ride.id, 0);
    assert.equal(attached.ride.t, 0);
    assert.equal(attached.ride.attached, true);
    assert.equal(attached.flight, undefined);
    await start();
    await page.waitForFunction(() => document.getElementById("guide").textContent.includes("%"));
    await page.evaluate(() => berteSleep());
    assert.equal((await read()).ride.id, 0);
    // Au format 533 × 300, toucher le médaillon du mât sans utiliser
    // le bouton d’embarquement ni la manette.
    await page.evaluate(raw => localStorage.berteSave = raw, initial);
    await start();
    await prompt.waitFor({state:"visible"});
    await page.touchscreen.tap(213,112);
    await page.waitForFunction(() => document.getElementById("guide").textContent.includes("%"));
    await page.evaluate(() => berteSleep());
    assert.equal((await read()).ride.id,2);
    assert.deepEqual(errors, []);
    console.log(
      "Tyrolienne aller-retour, veille et reprise du trajet des jumelles validées",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
