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
    const clock = () => page.innerText("#alarmTime");
    const enter = async () => {
      await page.reload();
      await page.tap("#start");
      await page.tap("#book");
      await tap("Mes indices · 1");
      await tap("Le réveil du Bac");
      await page.waitForSelector("#alarmTime");
    };
    const shot = async (name) => {
      if (process.argv.includes("--galerie"))
        await page.screenshot({
          path: "/tmp/Berte-reveil-" + name + ".jpg",
          quality: 94,
        });
    };
    await page.evaluate(
      () =>
        (localStorage.berteSave = JSON.stringify({
          step: 1,
          pos: [0, 0.05, 14],
          coins: [1],
        })),
    );
    await enter();
    assert.equal(await clock(), "06 h 00");
    await shot(568);
    // Vrai geste circulaire dans le navigateur mobile, puis retour au départ.
    const cdp = await page.context().newCDPSession(page);
    const touch = async (type, minute) =>
      cdp.send("Input.dispatchTouchEvent", {
        type,
        touchPoints:
          minute == null
            ? []
            : [
                {
                  id: 2,
                  x: 147 + 74 * Math.sin((minute * Math.PI) / 30),
                  y: 171 - 74 * Math.cos((minute * Math.PI) / 30),
                },
              ],
      });
    // Une commande de manette pendant une prise ne doit pas être annulée au lâcher.
    await touch("touchStart", 15);
    await key(5);
    await touch("touchEnd");
    assert.equal(await clock(), "06 h 05");
    await key(4);
    await touch("touchStart", 30);
    await touch("touchCancel");
    assert.equal(await clock(), "06 h 00");
    for (const [minute, expected] of [[30,"06 h 30"],[55,"06 h 55"],[0,"06 h 00"]]) {
      await touch("touchStart",minute);
      await touch("touchEnd");
      assert.equal(await clock(), expected);
    }
    await page.evaluate(()=>{berteSleep();berteWake()});
    assert.equal((await read()).alarm,undefined);
    await touch("touchStart", 0);
    for (const minute of [5, 10, 15, 20, 25, 30, 35])
      await touch("touchMove", minute);
    await touch("touchEnd");
    assert.equal(await clock(), "06 h 35");
    await touch("touchStart", 35);
    for (const minute of [30, 25, 20, 15, 10, 5, 0])
      await touch("touchMove", minute);
    await touch("touchEnd");
    assert.equal(await clock(), "06 h 00");
    await tap("Sonner");
    assert.match(await page.innerText("#alarmHint"), /Trop tôt/);
    await tap("+ 5 min");
    await key(5);
    assert.equal(await clock(), "06 h 10");
    assert.equal((await read()).alarm, undefined);
    await page.evaluate(() => berteSleep());
    assert.equal((await read()).alarm, 74);
    await page.evaluate(() => berteWake());
    await enter();
    assert.equal(await clock(), "06 h 10");
    for (const [width, height] of [
      [320, 200],
      [360, 203],
      [533, 300],
      [360, 720],
      [900, 506],
    ]) {
      await page.setViewportSize({ width, height });
      await page.evaluate(() => document.fonts.ready);
      await shot(width + "x" + height);
      const layout = await page.locator("#panel").evaluate((p) => ({
        overflow: p.scrollHeight - p.clientHeight,
        small: [...p.querySelectorAll("button")].some(
          (b) => b.offsetHeight < 48 || b.scrollWidth > b.clientWidth + 1,
        ),
      }));
      assert.ok(
        layout.overflow <= 1 && !layout.small,
        JSON.stringify({ width, height, layout }),
      );
    }
    for (let i = 0; i < 5; i++) await key(5);
    assert.equal(await clock(), "06 h 35");
    await tap("Sonner");
    assert.match(await page.innerText("#alarmHint"), /Trop tard/);
    await key(4);
    await shot("antenne");
    assert.equal(await clock(), "06 h 30");
    await tap("Sonner");
    assert.equal((await read()).onTime, true);
    await shot("micro");
    await page.setViewportSize({ width: 360, height: 203 });
    await shot("micro360");
    await page.setViewportSize({ width: 900, height: 506 });
    await tap("Pourquoi cette pince ?");
    await tap("La garder pour Berte");
    assert.equal((await read()).peg, true);
    await shot("pince");
    await tap("Retour au micro");
    await tap("Et José ?");
    assert.match(await page.innerText("#panel"), /six mouches/);
    await tap("Retour aux indices");
    const result = await read();
    assert.equal(result.step, 1);
    assert.deepEqual(result.coins, [1]);
    assert.equal(result.alarm, 78);
    assert.deepEqual(errors, []);
    console.log(
      "Réveil, mise en veille, rechargement et deux dialogues validés",
    );
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
