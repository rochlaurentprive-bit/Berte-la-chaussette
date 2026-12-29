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
    // Seule la page locale de la WebView est disponible pendant la visite des coquillages.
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
    const seed = async (shells, home) => {
      await page.evaluate(
        ({ shells, home }) => {
          berteSleep();
          localStorage.berteOptions = JSON.stringify({ reduceMotion: true });
          localStorage.berteSave = JSON.stringify({
            step: 12,
            gift: "chemise",
            won: [0, 1, 2, 3, 4],
            coins: [1],
            pos: [0, 0.05, 20],
            shells,
            ...(home
              ? { shellHeard: true }
              : { beachTrip: { pos: [0, 0.05, 18] } }),
          });
        },
        { shells, home },
      );
      await page.reload();
      await page.tap("#start");
      await page.tap("#book");
      if (home) {
        await tap("Épilogue");
        await tap("Tahiti");
      }
      for (const [width, height] of [
        [320, 200],
        [360, 203],
        [533, 300],
        [360, 640],
      ]) {
        await page.setViewportSize({ width, height });
        assert.ok(
          await page
            .locator("#panel")
            .evaluate(
              (panel) =>
                panel.scrollHeight <= panel.clientHeight + 1 &&
                panel.scrollWidth <= panel.clientWidth + 1 &&
                [...panel.querySelectorAll("button")].every(
                  (b) =>
                    b.offsetHeight >= 48 && b.scrollWidth <= b.clientWidth + 1,
                ),
            ),
          "Carnet du lagon " + [home, width, height],
        );
        if (width === 360 && height === 203)
          await picture(home ? "maison" : "plage");
      }
      await page.setViewportSize({ width: 533, height: 300 });
      await page.locator("#panel button").first().focus();
      await key(15);
      await key(13);
      assert.equal(
        await page.evaluate(() => document.activeElement.textContent),
        home ? "Retour" : "Rentrer à la maison",
      );
      await tap("Mes coquillages");
    };
    const picture = async (name) => {
      if (process.argv.includes("--galerie"))
        await page.screenshot({
          path: "/tmp/berte-coquillage-" + name + ".jpg",
          quality: 95,
        });
    };
    await seed([0, 1, 2], true);
    const before = await read();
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
    for (const name of ["Corail", "Lavande", "Soleil"]) {
      assert.match(await page.innerText("h2"), new RegExp(name));
      await picture(name);
      await key(5);
    }
    await key(4);
    assert.match(await page.innerText("h2"), /Soleil/);
    await tap("Suivant");
    const pose = async () => {
      await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
      return page.screenshot({ clip: { x: 342, y: 68, width: 216, height: 235 } });
    };
    const initial = await pose();
    await tap("Tourner");
    const other = await pose();
    assert.ok(!other.equals(initial), "demi-tour");
    await page.evaluate(() => {
      berteSleep();
      berteWake();
    });
    assert.ok(other.equals(await pose()), "veille");
    const screen = await page.context().newCDPSession(page);
    const touch = (type, touchPoints) =>
      screen.send("Input.dispatchTouchEvent", { type, touchPoints });
    await touch("touchStart", [{ x: 410, y: 150 }]);
    await touch("touchMove", [{ x: 532, y: 150 }]);
    await touch("touchEnd", []);
    assert.ok(!other.equals(await pose()), "rotation tactile");
    await key(5);
    const lavender = await pose();
    await key(4);
    await touch("touchStart", [{ x: 410, y: 150 }]);
    await touch("touchMove", [{ x: 532, y: 150 }]);
    await key(5);
    await touch("touchEnd", []);
    assert.ok(lavender.equals(await pose()), "rotation transmise au coquillage suivant");
    await touch("touchStart", [{ x: 410, y: 150 }]);
    await touch("touchMove", [{ x: 532, y: 150 }]);
    await touch("touchCancel", []);
    assert.ok(lavender.equals(await pose()), "rotation annulée");
    await key(1);
    assert.match(await page.innerText("h2"), /trésors/);
    assert.deepEqual(await read(), before);
    await seed([1], false);
    await page.setViewportSize({ width: 360, height: 300 });
    await layout();
    await key(5);
    assert.match(await page.innerText("h2"), /Lavande.*1\/1/);
    assert.equal(await page.locator("#panel button").count(), 2);
    await tap("Retour");
    await tap("Continuer");
    assert.ok(await page.isVisible("#hud"));
    assert.deepEqual((await read()).shells, [1]);
    assert.deepEqual(errors, []);
    console.log(
      "Trois coquillages, sélection partielle, rotation et retour validés",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
