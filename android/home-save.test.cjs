const { chromium } = require("playwright");
const fs = require("node:fs");
const assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({
    executablePath: "/usr/bin/chromium",
    args: [
      "--no-sandbox",
      "--use-angle=swiftshader",
      "--enable-unsafe-swiftshader",
    ],
  });
  try {
    const page = await b.newPage({
      isMobile: true,
      reducedMotion: "reduce",
      hasTouch: true,
      viewport: { width: 568, height: 320 },
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const url = "https://appassets.androidplatform.net/index.html";
    const body = fs.readFileSync(process.argv[2]);
    await page.route("**/*", (route) =>
      route.request().url() === url
        ? route.fulfill({ contentType: "text/html", body })
        : route.abort(),
    );
    await page.goto(url);
    const tap = (name) => page.getByRole("button", { name, exact: true }).tap();
    const read = () => page.evaluate(() => JSON.parse(localStorage.berteSave));
    const key = (i) =>
      page.evaluate((i) => {
        berteKey(i, true, 18);
        berteKey(i, false, 18);
      }, i);
    await page.evaluate(() => {
      localStorage.berteSave = JSON.stringify({
        step: 12,
        won: [0, 1],
        coins: [3],
        pos: [0, 0.05, 14],
      });
    });
    await page.reload();
    await page.evaluate(() => {
      const write = Storage.prototype.setItem;
      window.blockedKey = "berteBackup";
      Storage.prototype.setItem = function (k, v) {
        if (k === window.blockedKey) throw Error("Quota");
        write.call(this, k, v);
      };
    });
    await page.tap("#start");
    await page.tap("#pause");
    await tap("Accueil");
    const heading = () => page.innerText("#panel h2");
    assert.equal(await heading(), "Copie de secours en attente");
    assert.deepEqual((await read()).coins, [3]);
    assert.equal(
      await page.evaluate(() => localStorage.getItem("berteBackup")),
      null,
    );
    await tap("Réessayer");
    assert.equal(await heading(), "Copie de secours en attente");
    if (process.argv.includes("--galerie"))
      await page.screenshot({ path: "/tmp/berte-secours.jpg", quality: 94 });
    await page.evaluate(() => {
      berteSleep();
      window.blockedKey = "";
      berteWake();
    });
    assert.equal(await heading(), "Partie enregistrée");
    assert.deepEqual(
      await page.evaluate(() => JSON.parse(localStorage.berteBackup).coins),
      [3],
    );
    await key(1);
    await page.waitForSelector("#hud", { state: "visible" });
    await page.evaluate(() => {
      window.blockedKey = "berteSave";
      berteKey(0, true, 18);
      berteKey(0, false, 18);
      berteKey(9, true, 18);
      berteKey(9, false, 18);
    });
    await tap("Accueil");
    assert.equal(await heading(), "Sauvegarde impossible");
    await page.evaluate(() => {
      window.blockedKey = "";
      localStorage.berteSave = JSON.stringify({ step: 12, coins: [5, 6] });
      berteSleep();
      berteWake();
    });
    assert.equal(await heading(), "Partie modifiée");
    assert.deepEqual((await read()).coins, [5, 6]);
    assert.deepEqual(errors, []);
    console.log("Retour à l’accueil, secours, veille et conflit validés");
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
