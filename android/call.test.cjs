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
    // Seule la page locale de la WebView est disponible pendant l’appel.
    await page.route("**/*", (route) => {
      if (route.request().url() === url)
        return route.fulfill({ contentType: "text/html", body });
      errors.push("Requête externe inattendue");
      return route.abort();
    });
    await page.goto(url);

    await page.evaluate(() => {
      localStorage.berteSave = JSON.stringify({
        step: 8,
        pos: [18, 0.05, 19.6],
        coins: [0, 1],
        won: [0],
        timi: true,
      });
    });
    const read = () => page.evaluate(() => JSON.parse(localStorage.berteSave));
    const tap = (name) => page.getByRole("button", { name, exact: true }).tap();
    const resume = async (part, title) => {
      await page.evaluate(() => berteSleep());
      const saved = await read();
      assert.equal(saved.step, 8);
      assert.equal(saved.call, part);
      await page.reload();
      await page.tap("#start");
      assert.equal(await page.innerText("h2"), title);
      assert.equal((await read()).call, part);
    };
    await page.reload();
    await page.tap("#start");
    await page.tap("#prompt");
    await page.setViewportSize({ width: 432, height: 243 });
    await tap("Préciser le motif");
    await resume("describe", "Marie-Jeanne-Marguerite");
    assert.match(await page.innerText("#panel"), /chatons/);
    await tap("Écouter Gérard");
    await resume("reveal", "Gérard");
    assert.match(await page.innerText("#panel"), /Tahiti/);
    const press = () =>
      page.evaluate(() => {
        berteKey(0, true, 3);
        berteKey(0, false, 3);
      });
    await press();
    await resume("reaction", "Micheline");
    await press();
    const end = await read();
    assert.equal(end.call, undefined);
    assert.equal(end.step, 9);
    assert.equal(end.timi, true);
    assert.deepEqual(end.coins, [0, 1]);
    assert.deepEqual(end.pos, [0, 0.05, 20]);
    await page.tap("#book");
    await tap("Mes indices · 9");
    const before = await read();
    await tap("Revoir l’appel");
    await tap("Préciser le motif");
    await tap("Écouter Gérard");
    await tap("Retour au placard");
    await tap("Retour aux indices");
    assert.equal(await page.innerText("h2"), "Le coup de téléphone");
    assert.deepEqual(await read(), before);
    assert.deepEqual(errors, []);
    console.log(
      "Appel hors ligne, 3 reprises, arrivée à Tahiti et relecture sans modification validés",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
