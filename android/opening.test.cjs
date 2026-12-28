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
    // Seule la page locale de la WebView est disponible pendant le flash info.
    await page.route("**/*", (route) => {
      if (route.request().url() === url)
        return route.fulfill({ contentType: "text/html", body });
      errors.push("Requête externe inattendue");
      return route.abort();
    });
    // Un lancement doit rester jouable même sans Web Audio.
    await page.addInitScript(() => {
      window.AudioContext = class {
        constructor() {
          throw Error("Audio indisponible");
        }
      };
      window.SpeechSynthesisUtterance = class {
        constructor(text) {
          this.text = text;
        }
      };
      localStorage.berteOptions = JSON.stringify({ voice: 50 });
      window.lines = [];
      Object.defineProperty(window, "speechSynthesis", {
        value: {
          getVoices: () => [
            { lang: "fr-FR", localService: false },
            { lang: "fr-CA", localService: true },
          ],
          speak: (u) => window.lines.push([u.lang, u.text]),
          cancel: () => window.lines.push("stop"),
        },
      });
    });
    await page.goto(url);
    const tap = (name) => page.getByRole("button", { name, exact: true }).tap();
    const key = (i) =>
      page.evaluate((i) => {
        berteKey(i, true, 3);
        berteKey(i, false, 3);
      }, i);
    const state = () => page.evaluate(() => localStorage.berteSave);
    await page.tap("#start");
    const lines = await page.evaluate(() => {
      berteSleep();
      berteSleep();
      // Des événements déjà en file ne doivent pas fermer le dialogue en veille.
      berteKey(0, true, 3);
      berteKey(0, false, 3);
      berteAxes([0, 1, 0, 0, 0, 0, 0, 0, 0, 0], 3);
      berteBack();
      dispatchEvent(new KeyboardEvent("keydown", { code: "Enter" }));
      berteWake();
      berteWake();
      return window.lines;
    });
    assert.equal(lines.length, 3);
    assert.equal(lines[0][0], "fr-CA");
    assert.match(lines[0][1], /lavande/);
    assert.equal(lines[1], "stop");
    assert.deepEqual(lines[2], lines[0]);
    for (const [width, height] of [
      [533, 300],
      [640, 360],
      [800, 380],
    ]) {
      await page.setViewportSize({ width, height });
      const area = await page.locator("#panel").boundingBox();
      assert.ok(area.y >= 100, "Espace de l’interview " + width);
      for (const b of await page.locator("#panel button").all()) {
        const rect = await b.boundingBox();
        assert.ok(
          rect.height >= 48 && rect.y + rect.height <= height,
          "Zone tactile",
        );
      }
      if (process.argv.includes("--galerie"))
        await page.screenshot({
          path: "/tmp/Berte-Flash-" + width + ".jpg",
          quality: 95,
        });
    }
    await tap("Et hier soir ?");
    assert.match(await page.innerText("#panel"), /Timi/);
    async function resume(part, text) {
      const saved = await state();
      assert.equal(JSON.parse(saved).intro, part);
      await page.reload();
      assert.match(await page.innerText("#start"), /Flash info/);
      await page.tap("#start");
      assert.match(await page.innerText("#panel"), text);
      assert.equal(await state(), saved);
    }
    await resume("evening", /Timi/);
    await tap("Et Timi ?");
    await resume("timi", /trois ans/);
    await key(0);
    await resume("reply", /José/);
    await tap("Mener l’enquête");
    await page.locator("#hud").waitFor({ state: "visible" });
    const initial = JSON.parse(await state());
    assert.equal(initial.intro, undefined);
    assert.deepEqual(initial.pos, [0, 0.05, 20]);
    await page.evaluate(() => {
      berteSleep();
      localStorage.berteSave = JSON.stringify({
        step: 1,
        pos: [0, 0.05, 14],
        coins: [1],
      });
    });
    await page.reload();
    await page.tap("#start");
    await page.tap("#book");
    await tap("Mes indices · 1");
    const before = await state();
    await tap("Revoir le flash info");
    await tap("Écouter Micheline");
    await tap("Retour aux indices");
    assert.match(await page.innerText("h2"), /Albert/);
    assert.equal(await state(), before);
    assert.deepEqual(errors, []);
    console.log("Flash à 6 h 30, entretien facultatif et relecture validés");
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
