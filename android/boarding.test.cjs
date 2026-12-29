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
    // Seule la page locale de la WebView est disponible pendant le vol.
    await page.route("**/*", (route) => {
      if (route.request().url() === url)
        return route.fulfill({ contentType: "text/html", body });
      errors.push("Requête externe inattendue");
      return route.abort();
    });
    await page.goto(url);
    await page.evaluate(() => {
      localStorage.berteSave = JSON.stringify({
        step: 10,
        gift: "chemise",
        pos: [0, 0.05, 13.55],
      });
    });
    await page.reload();
    await page.tap("#start");
    await page.tap("#prompt");
    assert.match(await page.innerText("#panel"), /Gérard/);
    for (const [width, height] of [
      [360, 203],
      [432, 243],
      [533, 300],
      [640, 360],
      [800, 380],
    ]) {
      await page.setViewportSize({ width, height });
      await page.evaluate(
        () =>
          new Promise((done) =>
            requestAnimationFrame(() =>
              requestAnimationFrame(() => done(true)),
            ),
          ),
      );
      const panel = await page.locator("#panel").boundingBox();
      assert.ok(
        panel.y >= height * 0.35 && panel.y + panel.height <= height,
        "Zone réservée à la scène " + width,
      );
      const back = await page.locator("#panel button").boundingBox();
      assert.ok(
        back.height >= 48 && back.y + back.height <= height,
        "Retour accessible " + width,
      );
      if (process.argv.includes("--galerie"))
        await page.screenshot({
          path: "/tmp/Berte-Vol-" + width + ".jpg",
          quality: 95,
        });
    }
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.berteSave).boarding), true);
    await page.reload();
    assert.equal(await page.innerText("#start small"),"Vol de retour");
    await page.tap("#start");
    assert.match(await page.innerText("#panel"), /Gérard/);
    await page.evaluate(() => {
      berteKey(0,true,6);
      berteKey(0,false,6);
    });
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.berteSave).boarding), undefined);
    assert.equal(
      await page.evaluate(() => JSON.parse(localStorage.berteSave).step),
      11,
    );
    await page.reload();
    await page.tap("#start");
    await page.waitForFunction(() =>
      document
        .getElementById("quest")
        .textContent.includes("Retrouve ta jumelle"),
    );
    assert.equal(
      await page.evaluate(() => JSON.parse(localStorage.berteSave).gift),
      "chemise",
    );
    await page.tap("#book");
    const tap = name => page.getByRole("button",{name,exact:true}).tap();
    await tap("Mes indices · 11");
    const snapshot = () => page.evaluate(() => [localStorage.berteSave,localStorage.berteBackup]);
    const before = await snapshot();
    await tap("Revoir le vol");
    assert.match(await page.innerText("#panel"), /Papeete/);
    await page.setViewportSize({width:360,height:203});
    const back = await page.locator("#panel button").boundingBox();
    assert.ok(back.height>=48 && back.y+back.height<=203);
    if(process.argv.includes("--galerie"))
      await page.screenshot({path:"/tmp/vol-replay.jpg",quality:95});
    await tap("Retour aux indices");
    assert.equal(await page.innerText("h2"),"Le billet retour");
    assert.deepEqual(await snapshot(),before);
    await page.evaluate(() => berteBack());
    assert.match(await page.innerText("h2"),/Carnet/);
    assert.deepEqual(errors, []);
    console.log("Retour depuis la page Android validé");
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
