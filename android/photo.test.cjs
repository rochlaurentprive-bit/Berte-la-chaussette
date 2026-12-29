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
    const shot = async (name) => {
      if (process.argv.includes("--galerie"))
        await page.screenshot({
          path: "/tmp/Berte-photo-" + name + ".jpg",
          quality: 95,
        });
    };
    await page.evaluate(
      () =>
        (localStorage.berteSave = JSON.stringify({
          step: 12,
          won: [0, 1],
          gift: "lunettes",
          coins: [2, 6],
          alarm: 78,
          onTime: true,
          peg: true,
          pos: [0, 0.05, 14],
          bestRings: 12,
        })),
    );
    const start = async () => {
      await page.reload();
      await page.tap("#start");
      await page.tap("#book");
      await tap("Mes indices · 12");
      await tap("Photo du Bac");
    };
    const layout = async (label) => {
      for (const [width, height] of [
        [360, 203],
        [640, 360],
        [568, 320],
      ]) {
        await page.setViewportSize({ width, height });
        await page.waitForFunction((w) => innerWidth === w, width);
        const result = await page.locator("#panel").evaluate((p) => ({
          overflow:
            p.scrollWidth > p.clientWidth + 1 ||
            p.scrollHeight > p.clientHeight + 1,
          small: [...p.querySelectorAll("button")]
            .filter(
              (el) =>
                el.offsetHeight < 48 || el.scrollWidth > el.clientWidth + 1,
            )
            .map((el) => el.textContent),
          hidden: p.getBoundingClientRect().top < 60,
        }));
        assert.deepEqual(
          result,
          { overflow: false, small: [], hidden: false },
          label + " " + width + " " + JSON.stringify(result),
        );
      }
    };
    await start();
    await page.emulateMedia({ reducedMotion: "reduce" });
    await layout("preview");
    const cdp = await page.context().newCDPSession(page);
    async function swipe(x, y, cancel = false) {
      for (const [type, point] of [
        ["touchStart", { x: 280, y: 80 }],
        ["touchMove", { x, y }],
        [cancel ? "touchCancel" : "touchEnd", null],
      ])
        await cdp.send("Input.dispatchTouchEvent", {
          type,
          touchPoints: point ? [point] : [],
        });
    }
    await swipe(185, 80, true);
    await swipe(274, 147);
    assert.match(await page.innerText("#poseName"), /1 . 3/);
    await swipe(185, 80);
    assert.match(await page.innerText("#poseName"), /2 . 3/);
    await swipe(365, 80);
    assert.match(await page.innerText("#poseName"), /1 . 3/);
    await page.evaluate(() => {
      const gl = WebGL2RenderingContext.prototype,
        original = gl.clear;
      window.clears = 0;
      gl.clear = function (...args) {
        window.clears++;
        return original.apply(this, args);
      };
      window.framesForPhoto = async () => {
        for (let n = 0; n < 5; n++) await new Promise(requestAnimationFrame);
      };
    });
    const count = () =>
      page.evaluate(async () => {
        await framesForPhoto();
        return window.clears;
      });
    const before = await count();
    assert.equal(await count(), before, "aperçu immobile");
    assert.match(await page.innerText("#poseName"), /Bien sages/);
    await key(4);
    assert.ok((await count()) > before, "nouvelle pose dessinée");
    await page.emulateMedia({ reducedMotion: "no-preference" });
    const moving = await count();
    assert.ok((await count()) > moving, "animation réactivée");
    assert.match(await page.innerText("#poseName"), /Fou rire/);
    await key(5);
    await tap("Changer de pose");
    assert.match(await page.innerText("#poseName"), /Les ailes/);
    assert.equal((await read()).photo, undefined);
    await tap("Clic !");
    const saved = await read();
    assert.equal(saved.photo, 1);
    assert.equal(saved.gift, "lunettes");
    assert.deepEqual(saved.won, [0, 1]);
    assert.deepEqual(saved.coins, [2, 6]);
    await layout("print");
    await shot("vol");
    await tap("Autre pose");
    await tap("Changer de pose");
    await key(1);
    assert.equal((await read()).photo, 1);
    await start();
    await page.setViewportSize({ width: 900, height: 506 });
    await page.getByRole("button", { name: "Autre pose" }).waitFor();
    assert.match(await page.innerText("#poseName"), /Les ailes/);
    await shot("album");
    await tap("Autre pose");
    await key(5);
    await page.evaluate(() => {
      const original = Storage.prototype.setItem;
      Storage.prototype.setItem = function (k, v) {
        if (k === "berteSave") throw Error("Quota");
        original.call(this, k, v);
      };
      window.repair = () => {
        Storage.prototype.setItem = original;
      };
    });
    await tap("Clic !");
    assert.equal((await read()).photo, 1);
    assert.match(await page.innerText("#panel"), /non enregistrée/);
    await page.evaluate(() => {
      repair();
      berteSleep();
      berteWake();
    });
    assert.doesNotMatch(await page.innerText("#panel"), /non enregistrée/);
    await shot("rire");
    assert.equal((await read()).photo, 2);
    await tap("Retour aux indices");
    await tap("Retour");
    await tap("En direct sur Téléplacard");
    assert.match(await page.innerText("h2"), /1 \/ 3/);
    await page.evaluate(() => {
      const save = JSON.parse(localStorage.berteSave);
      localStorage.berteSave = JSON.stringify({
        ...save,
        shells: [2, 0, 1],
        shellHeard: true,
      });
    });
    await start();
    await tap("Autre pose");
    await key(5);
    assert.match(await page.innerText("#poseName"), /Tahiti/);
    await shot("soleil");
    await tap("Clic !");
    assert.equal((await read()).photo, 3);
    await swipe(185, 80);
    assert.match(await page.innerText("#poseName"), /Tahiti/);
    await shot("tahiti");
    await start();
    assert.match(await page.innerText("#poseName"), /Tahiti/);
    await page.setViewportSize({ width: 568, height: 320 });
    await shot("tahiti568");
    await tap("Autre pose");
    await key(5);
    assert.match(await page.innerText("#poseName"), /Bien sages/);
    await shot("retour");
    await key(1);
    assert.equal((await read()).photo, 3);
    assert.deepEqual(errors, []);
    console.log(
      "Photo du Bac, poses, tirage, annulation, reprise et direct validés",
    );
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
