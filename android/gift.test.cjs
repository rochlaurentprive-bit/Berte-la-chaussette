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
    const reboot = async () => {
      await page.reload();
      await page.tap("#start");
    };
    await page.evaluate(
      () =>
        (localStorage.berteSave = JSON.stringify({
          step: 9,
          pos: [-3, 1.59, -10.95],
          timi: true,
        })),
    );
    await reboot();
    await page.tap("#prompt");
    await tap("Une chemise à fleurs");
    assert.equal((await read()).pendingGift, "chemise");
    await reboot();
    assert.match(await page.innerText("h2"), /chemise/);
    await key(1);
    assert.equal((await read()).pendingGift, undefined);
    await key(13);
    await key(0);
    assert.equal((await read()).pendingGift, "lunettes");
    await reboot();
    assert.match(await page.innerText("h2"), /lunettes/);
    await tap("Glisser la carte dans la valise");
    const saved = await read();
    assert.equal(saved.step, 10);
    assert.equal(saved.gift, "lunettes");
    assert.equal(saved.pendingGift, undefined);
    assert.equal(saved.timi, true);
    assert.deepEqual(errors, []);
    console.log(
      "Cadeau de Tahiti, rechargements, correction et confirmation validés",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
