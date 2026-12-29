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
          gift: "lunettes",
          coins: [0, 1, 2, 3, 4, 5],
          pos: [0, 0.05, 1.65],
        })),
    );
    await page.reload();
    await page.tap("#start");
    await page.tap("#prompt");
    const before = await read();

    await tap("Les paires");
    for (const [width, height] of [
      [320, 200],
      [360, 203],
      [432, 243],
      [640, 360],
      [800, 420],
    ]) {
      await page.setViewportSize({ width, height });
      await layout();
    }
    await key(15);
    await key(15);
    await key(12);
    assert.equal(
      await page.evaluate(() => document.activeElement.innerText),
      "Retour",
    );
    await key(13);
    assert.equal(
      await page.evaluate(() => document.activeElement.innerText),
      "2",
    );
    await key(0);
    await key(1);
    assert.equal(await page.innerText("h2"), "José");
    assert.deepEqual(await read(), before);
    // Garder les paires dans leur ordre initial sur les essais suivants.
    await page.evaluate(() => {
      Math.random = () => 0.999;
    });
    await tap("Les paires");
    const pick = (n) =>
      page
        .locator("#panel button")
        .nth(n - 1)
        .tap();
    async function resume(expected) {
      const saved = await read();
      assert.deepEqual(saved.pairs, expected);
      await page.evaluate(() => berteSleep());
      await page.reload();
      assert.match(await page.innerText("#start small"), /paires de José/);
      await page.tap("#start");
      assert.deepEqual(await read(), saved);
      assert.equal(
        await page.innerText("h2 small"),
        expected.turns + (expected.turns === 1 ? " coup" : " coups"),
      );
      await layout();
      assert.equal(
        await page.locator('[data-face="found"]').count(),
        expected.found.length,
      );
      assert.equal(
        await page.locator('[data-face="open"]').count(),
        expected.open.length,
      );
    }
    const deck = [0, 0, 1, 1, 2, 2];
    const tile = async (x) => {
      const top = (await page.locator("#panel").boundingBox()).y;
      await page.touchscreen.tap(x, top / 2);
    };
    await tile(2);
    assert.equal((await read()).pairs, undefined);
    await page.mouse.move(120,140);
    await page.mouse.down();
    await page.mouse.move(220,140);
    await page.mouse.move(120,140);
    await page.mouse.up();
    assert.equal((await read()).pairs, undefined);
    await tile(120);
    await resume({ deck, found: [], open: [0], turns: 0, column: 0 });
    await key(15);
    await key(15);
    assert.equal((await read()).pairs.column, 0);
    await page.evaluate(() => berteSleep());
    await resume({ deck, found: [], open: [0], turns: 0, column: 2 });
    assert.equal(await page.evaluate(() => document.activeElement.innerText), "3");
    await pick(1);
    assert.match(await page.innerText("h2"), /Fleur/);
    await page.evaluate(() => {
      const write = Storage.prototype.setItem;
      window.unblock = () => {
        Storage.prototype.setItem = write;
      };
      Storage.prototype.setItem = function (k, v) {
        if (k === "berteSave") throw Error("Quota");
        return write.call(this, k, v);
      };
    });
    await pick(3);
    assert.match(await page.innerText("h2 small"), /Non enregistré/);
    await page.evaluate(() => {
      unblock();
      berteSleep();
      berteWake();
    });
    assert.equal(await page.innerText("h2 small"), "1 coup");
    await resume({ deck, found: [], open: [0, 2], turns: 1, column: 2 });
    assert.match(await page.innerText("h2"), /Essaie encore/);
    await pick(1);
    await pick(2);
    await pick(2);
    assert.equal(await page.locator('[data-face="found"]').count(), 2);
    await pick(3);
    await pick(4);
    await pick(5);
    await resume({ deck, found: [0, 1, 2, 3], open: [4], turns: 3, column: 4 });
    if (process.argv.includes("--galerie")) {
      await page.evaluate(
        () =>
          new Promise((resolve) => {
            let frames = 0;
            const next = () =>
              ++frames > 8 ? resolve() : requestAnimationFrame(next);
            requestAnimationFrame(next);
          }),
      );
      await page.screenshot({ path: "/tmp/berte-paires.jpg", quality: 96 });
    }
    await tile(680);
    assert.match(await page.innerText("#panel"), /4 coups/);
    assert.deepEqual(await read(), { ...before, bestPairs: 4 });
    await page.evaluate(() => {
      Math.random = () => 0.999;
    });
    await tap("Rejouer");
    for (let i = 1; i <= 6; i++) {
      if (i > 1) await key(15);
      if (i === 3) {
        await key(14);
        assert.equal(
          await page.evaluate(() => document.activeElement.innerText),
          "6",
        );
        await key(15);
        assert.equal(
          await page.evaluate(() => document.activeElement.innerText),
          "3",
        );
      }
      await key(0);
    }
    assert.equal((await read()).bestPairs, 3);
    await tap("Rejouer");
    for (const n of [1, 3, 1, 2, 3, 4, 5, 6]) await pick(n);
    assert.equal((await read()).bestPairs, 3);
    await page.reload();
    await page.tap("#start");
    await page.tap("#prompt");
    await tap("Les paires");
    assert.match(await page.innerText("h2"), /Record 3/);
    assert.deepEqual(errors, []);
    console.log("Paires, erreur, abandon, record et reprise validés");
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
