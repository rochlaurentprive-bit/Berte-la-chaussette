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
    // Seule la page locale de la WebView est disponible pour la relecture.
    await page.route("**/*", (route) => {
      if (route.request().url() === url)
        return route.fulfill({ contentType: "text/html", body });
      errors.push("Requête externe inattendue");
      return route.abort();
    });
    await page.goto(url);
    // Une autre fenêtre remplace la partie alors que le retour de Tahiti est actif.
    await page.evaluate(() => {
      localStorage.berteSave = JSON.stringify({ step: 11, gift: "chemise" });
    });
    await page.reload();
    await page.tap("#start");
    await page.locator("#hud").waitFor({ state: "visible" });
    await page.evaluate(() => {
      localStorage.berteSave = JSON.stringify({
        step: 5,
        spin: { passed: 12, x: 2, miss: 0 },
        timi: true,
      });
    });
    await page.evaluate(() => window.dispatchEvent(new Event("pagehide")));
    assert.equal(
      await page.evaluate(() => JSON.parse(localStorage.berteSave).step),
      5,
    );
    await page.tap("#pause");
    assert.match(await page.innerText("#panel"), /autre fenêtre/);
    await page.reload();
    await page.tap("#start");
    assert.equal(await page.innerText("h2"), "Bernadette");
    await page.tap("#panel button");
    const read = () => page.evaluate(() => JSON.parse(localStorage.berteSave));
    const after = await read();
    assert.equal(after.step, 6);
    assert.equal(after.spin, undefined);
    await page.tap("#book");
    for (const name of [
      "Mes indices · 6",
      "Revoir le chaton",
      "Retour aux indices",
    ])
      await page.getByRole("button", { name, exact: true }).tap();
    assert.match(await page.innerText("h2"), /La preuve/);
    assert.deepEqual(await read(), after);
    assert.deepEqual(errors, []);
    console.log("Relecture hors ligne OK");
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
