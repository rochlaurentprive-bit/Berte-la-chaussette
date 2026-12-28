const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
(async () => {
  const browser = await chromium.launch({
    executablePath: "/usr/bin/chromium",
    args: ["--no-sandbox"],
  });
  try {
    const p = await browser.newPage({ hasTouch: true, isMobile: true });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    const url = "https://appassets.androidplatform.net/index.html";
    const body = fs.readFileSync(process.argv[2]);
    await p.route(url, (r) => r.fulfill({ contentType: "text/html", body }));
    await p.goto(url);
    await p.evaluate(() => document.fonts.ready);
    const measure = () =>
      p.evaluate(() => {
        const home = document.getElementById("overlay").hidden;
        const root = document.getElementById(home ? "home" : "panel");
        return [...root.querySelectorAll("button,input")]
          .filter((el) => {
            const b = el.getBoundingClientRect();
            return (
              b.height < 47.999 ||
              b.width < 47.999 ||
              b.left < 0 ||
              b.right > innerWidth ||
              b.top < 0 ||
              b.bottom > innerHeight ||
              el.scrollWidth > el.clientWidth + 1
            );
          })
          .map((el) => el.id || el.textContent);
      });
    for (const [width, height] of [
      [533, 300],
      [568, 320],
      [640, 360],
      [800, 360],
      [960, 540],
      [1024, 768],
    ]) {
      await p.setViewportSize({ width, height });
      assert.deepEqual(await measure(), [], "Accueil " + width);
      await p.tap("#options");
      assert.deepEqual(await measure(), [], "Réglages " + width);
      if (width === 533)
        await p.screenshot({ path: "/tmp/berte-reglages.png" });
      await p.evaluate(() => berteBack());
    }
    await p.tap("#options");
    await p.evaluate(() => {
      document.getElementById("theme").focus();
      berteKey(15, true, 8);
      berteKey(15, false, 8);
    });
    assert.equal(await p.locator('output[for="theme"]').textContent(), "67 %");
    assert.equal(
      await p.evaluate(() => JSON.parse(localStorage.berteOptions).theme),
      67,
    );
    await p.evaluate(() => berteBack());
    await p.tap("#help");
    await p.setViewportSize({ width: 533, height: 300 });
    await p.evaluate(() => {
      document.activeElement.blur();
      for (let i = 0; i < 9; i++) {
        berteKey(13, true, 8);
        berteKey(13, false, 8);
      }
    });
    assert.equal(
      await p.evaluate(() => {
        const r = document.activeElement.getBoundingClientRect(),
          panel = document.getElementById("panel").getBoundingClientRect();
        return (
          document.activeElement.tagName === "BUTTON" &&
          r.top >= panel.top - 1 &&
          r.bottom <= panel.bottom + 1
        );
      }),
      true,
    );
    assert.deepEqual(errors, []);
    console.log(
      "Accueil et réglages accessibles sur six écrans, défilement manette validé",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
