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
    // Seule la page locale de la WebView est disponible pendant la reprise du saut.
    await page.route("**/*", (route) => {
      if (route.request().url() === url)
        return route.fulfill({ contentType: "text/html", body });
      errors.push("Requête externe inattendue");
      return route.abort();
    });
    await page.goto(url);
    await page.evaluate(() => {
      localStorage.berteSave = JSON.stringify({
        step: 1,
        pos: [0, 0.05, 20],
        view: { yaw: 1.2, pitch: 0.72 },
      });
    });
    for (const count of [1, 2, 2]) {
      await page.reload();
      await page.tap("#start");
      const state = await page.evaluate(() => {
        berteKey(0, true, 4);
        berteKey(0, false, 4);
        berteSleep();
        return JSON.parse(localStorage.berteSave);
      });
      assert.deepEqual(state.view, { yaw: 1.2, pitch: 0.72 });
      assert.equal(state.flight.jumps, count);
      console.log("Sauts enregistrés", count, "vitesse", state.flight.vy);
    }
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
