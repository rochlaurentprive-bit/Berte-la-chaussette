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
    // Seule la page locale de la WebView est disponible pendant la visite chez José.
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
    const layout = async () => {
      const box = await page.locator("#panel").boundingBox();
      const { width, height } = page.viewportSize();
      assert.ok(box.y >= Math.min(100, height * 0.32), JSON.stringify(box));
      assert.ok(
        await page
          .locator("#panel")
          .evaluate(
            (el) =>
              el.scrollWidth <= el.clientWidth + 1 &&
              el.scrollHeight <= el.clientHeight + 1,
          ),
      );
      for (const button of await page.locator("#panel button").all()) {
        const b = await button.boundingBox();
        assert.ok(
          b.height >= 48 &&
            b.x >= 0 &&
            b.x + b.width <= width &&
            b.y + b.height <= height,
          JSON.stringify(b),
        );
      }
    };

    await page.evaluate(
      () =>
        (localStorage.berteSave = JSON.stringify({
          step: 12,
          side: true,
          stitches: 3,
          bowThread: "Lagon",
          gift: "lunettes",
          coins: [0, 1, 2, 3, 4, 5],
          pos: [0, 0.05, 1.65],
        })),
    );
    await page.evaluate(() => localStorage.berteOptions = JSON.stringify({reduceMotion:true}));
    await page.reload();
    await page.tap("#start");
    await page.tap("#prompt");
    const before = await read();

    await tap("Essayage");
    await layout();
    await key(4);
    assert.match(await page.innerText("h2"), /Abricot/);
    await key(5);
    await tap("Autre tenue");
    assert.match(await page.innerText("h2"), /Turquoise/);
    const screen = await page.context().newCDPSession(page);
    const touch = (type, touchPoints) =>
      screen.send("Input.dispatchTouchEvent", { type, touchPoints });
    await touch("touchStart", [{ x: 166, y: 72 }]);
    await touch("touchMove", [{ x: 379, y: 72 }]);
    await touch("touchEnd", []);
    if (process.argv.includes("--galerie"))
      await page.screenshot({ path: "/tmp/Berte-noeud.jpg", quality: 95 });
    assert.deepEqual(await read(), before);
    const pose = async () => {
      await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
      return page.screenshot({clip:{x:185,y:10,width:120,height:108}});
    };
    const side = await pose();
    await touch("touchStart", [{ x: 166, y: 72 }]);
    await touch("touchMove", [{ x: 296, y: 72 }]);
    await key(5);
    await touch("touchEnd", []);
    await key(4);
    assert.ok(side.equals(await pose()),"Un geste sur la tenue précédente a tourné la suivante");
    await tap("Tourner");
    const other = await pose();
    assert.ok(!side.equals(other),"La rotation reste disponible");
    await page.evaluate(()=>{berteSleep();berteWake()});
    assert.ok(other.equals(await pose()),"Pose perdue après veille");
    await tap("Tourner");
    assert.ok(side.equals(await pose()),"Le modèle doit revenir à sa pose initiale");
    await key(1);
    assert.deepEqual(await read(), before);
    await tap("Essayage");
    assert.match(await page.innerText("h2"), /Rose/);
    await key(5);
    await key(5);
    assert.match(await page.innerText("h2"), /Lavande/);
    for (const [width, height] of [
      [320, 200],
      [360, 640],
      [480, 270],
      [533, 300],
      [900, 506],
    ]) {
      await page.setViewportSize({ width, height });
      await layout();
    }
    if (process.argv.includes("--galerie"))
      await page.screenshot({ path: "/tmp/Berte-essayage.jpg", quality: 95 });
    await tap("Porter");
    assert.equal((await read()).costume, 2);
    await key(4);
    await page.evaluate(() => berteSleep());
    await page.reload();
    await page.tap("#start");
    await page.tap("#prompt");
    await tap("Essayage");
    assert.match(await page.innerText("h2"), /Tenue portée · Lavande/);
    assert.equal((await read()).bowThread, "Lagon");
    assert.deepEqual(errors, []);
    console.log(
      "Essayage hors ligne, retour, rotation, choix et reprise validés",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
