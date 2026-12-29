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
    // Seule la page locale de la WebView est disponible pendant la programmation du lavage.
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
          step: 5,
          pos: [-18, 0.05, 1],
          timi: true,
        })),
    );
    const start = async () => {
      await page.reload();
      await page.tap("#start");
    };
    const tap = (name) => page.getByRole("button", { name, exact: true }).tap();
    const read = () => page.evaluate(() => JSON.parse(localStorage.berteSave));
    const key = (i) =>
      page.evaluate((i) => {
        berteKey(i, true, 8);
        berteKey(i, false, 8);
      }, i);
    await start();
    await page.tap("#prompt");
    await page.evaluate(() => {
      const write = Storage.prototype.setItem;
      window.allowSave = () => { Storage.prototype.setItem = write; };
      Storage.prototype.setItem = function (key, value) {
        if (key === "berteSave") throw Error("Quota");
        write.call(this, key, value);
      };
    });
    await tap("Lavage");
    assert.match(await page.innerText("[role=alert]"), /non enregistré/);
    await page.evaluate(() => {
      berteSleep();
      allowSave();
      berteWake();
    });
    assert.equal(await page.locator("[role=alert]").count(), 0);
    assert.equal((await read()).program, 1);
    await tap("Essorage");
    await key(0);
    assert.equal(await page.locator(".washSteps .done").count(), 1);
    await tap("Retour");
    await page.tap("#prompt");
    await start();
    assert.equal(await page.locator(".washSteps .done").count(), 1);
    await tap("Rinçage");
    await start();
    assert.equal(await page.locator(".washSteps .done").count(), 2);
    assert.equal((await read()).program, 2);
    if (process.argv.includes("--galerie"))
      await page.screenshot({ path: "/tmp/berte-lavage.jpg", quality: 95 });
    await key(0);
    assert.equal((await read()).program, 3);
    await start();
    await tap("Entrer dans le tambour");
    const saved = await read();
    assert.equal(saved.program, undefined);
    assert.equal(saved.spin.passed, 0);
    assert.equal(saved.timi, true);
    assert.deepEqual(errors, []);
    console.log(
      "Trois programmes, erreur, retour, reprises et entrée dans le tambour validés",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
