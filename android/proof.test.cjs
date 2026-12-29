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
    const tap = (name) => page.getByRole("button", { name, exact: true }).tap();
    const key = (i) =>
      page.evaluate((i) => {
        berteKey(i, true, 6);
        berteKey(i, false, 6);
      }, i);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await tap("Mes indices · 6");
    await tap("Revoir le chaton");
    for (const [width, height] of [
      [320, 200],
      [360, 720],
      [640, 360],
      [900, 506],
    ]) {
      await page.setViewportSize({ width, height });
      for (const [name, line] of [
        ["chaton", /chaton/],
        ["fleur", /rose bonbon/],
        ["fil", /fil rose/],
        ["lavande", /lavande/],
        ["berte", /linge propre/],
      ]) {
        assert.match(await page.innerText("#panel p"), line);
        const layout = await page.locator("#panel").evaluate((p) => ({
          space: p.getBoundingClientRect().top,
          fits:
            p.scrollHeight <= p.clientHeight + 1 &&
            [...p.querySelectorAll("button")].every(
              (b) => b.offsetHeight >= 48 && b.scrollWidth <= b.clientWidth + 1,
            ),
        }));
        assert.ok(
          layout.fits && layout.space >= 54,
          JSON.stringify({ width, height, name, layout }),
        );
        if (process.argv.includes("--galerie"))
          await page.screenshot({
            path: "/tmp/preuve-" + name + "-" + width + ".jpg",
            quality: 94,
          });
        if (name === "chaton") await tap("Autre détail");
        else await key(5);
      }
    }
    await key(4);
    assert.match(await page.innerText("#panel p"), /linge propre/);
    const touch = await page.context().newCDPSession(page);
    const swipe = async (end, type = "touchEnd") => {
      for (const [action, points] of [
        ["touchStart", [{ x: 320, y: 70 }]],
        ["touchMove", [{ x: end, y: 70 }]],
        [type, []],
      ])
        await touch.send("Input.dispatchTouchEvent", {
          type: action,
          touchPoints: points,
        });
    };
    await touch.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ x: 320, y: 70 }],
    });
    await page.setViewportSize({ width: 840, height: 420 });
    await page.evaluate(
      () => new Promise((resolve) => requestAnimationFrame(resolve)),
    );
    await touch.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [{ x: 470, y: 70 }],
    });
    await touch.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
    assert.match(await page.innerText("#panel p"), /linge propre/);
    await swipe(470, "touchCancel");
    await swipe(340);
    assert.match(await page.innerText("#panel p"), /linge propre/);
    await swipe(470);
    assert.match(await page.innerText("#panel p"), /lavande/);
    await page.evaluate(() => {
      berteSleep();
      berteWake();
    });
    assert.match(await page.innerText("#panel p"), /lavande/);
    await swipe(170);
    assert.match(await page.innerText("#panel p"), /linge propre/);
    await tap("Retour aux indices");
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
