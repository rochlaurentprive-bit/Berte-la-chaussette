const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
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
    const p = await browser.newPage({
      viewport: { width: 533, height: 300 },
      isMobile: true,
      hasTouch: true,
    });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    const url = "https://appassets.androidplatform.net/index.html",
      body = fs.readFileSync(process.argv[2]);
    await p.route("**/*", (r) => {
      if (r.request().url() === url)
        return r.fulfill({ contentType: "text/html", body });
      errors.push("Requête externe");
      return r.abort();
    });
    await p.goto(url);
    await p.evaluate(
      () =>
        (localStorage.berteSave = JSON.stringify({
          step: 5,
          spin: {
            passed: 4,
            x: 2,
            miss: 1,
            motion: { t: 6.5, x: -2, y: 0, vy: 0, jumps: 0, target: 1 },
          },
        })),
    );
    await p.reload();
    await p.tap("#start");
    for (const [width, height] of [
      [360, 203],
      [420, 230],
      [533, 300],
      [800, 360],
      [900, 506],
    ]) {
      await p.setViewportSize({ width, height });
      assert.equal(await p.innerText(".goldLane"), "Centre");
      assert.equal(await p.innerText(".here"), "Gauche");
      assert.equal(await p.innerText(".chosen"), "Droite");
      assert.match(await p.getAttribute(".ringPreview", "aria-label"), /Gauche.*Direction choisie · Droite.*Centre/);
      const fits = await p
        .locator("#panel")
        .evaluate(
          (panel) =>
            panel.scrollHeight <= panel.clientHeight + 1 &&
            Array.from(panel.querySelectorAll("button")).every(
              (b) => b.offsetHeight >= 48 && b.scrollWidth <= b.clientWidth + 1,
            ),
        );
      if (process.argv.includes("--galerie"))
        await p.screenshot({
          path: "/tmp/berte-reprise-" + width + ".jpg",
          quality: 94,
        });
      assert.ok(fits, "Reprise " + width);
    }
    await p.tap("#panel button");
    await p.tap("#lanes .next");
    await p.tap("#pause");
    assert.equal(await p.innerText(".chosen.goldLane"), "Centre");
    assert.equal(await p.innerText(".goldLane"), "Centre");
    assert.equal(await p.innerText(".here"), "Gauche");
    assert.deepEqual(errors, []);
    console.log(
      "Piste de reprise, position en cours et pause vérifiées sur la page hors ligne",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
