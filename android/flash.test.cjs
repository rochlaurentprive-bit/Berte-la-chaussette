const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");

(async () => {
  const browser = await chromium.launch({
    executablePath: "/usr/bin/chromium",
    args: ["--no-sandbox", "--enable-unsafe-swiftshader", "--use-angle=swiftshader"],
  });
  try {
    const p = await browser.newPage({
      viewport: { width: 360, height: 203 },
      hasTouch: true,
      isMobile: true,
      reducedMotion: "reduce",
    });
    const errors = [];
    p.on("pageerror", e => errors.push(e.message));
    const url = "https://appassets.androidplatform.net/index.html";
    const body = fs.readFileSync(process.argv[2]);
    await p.route("**/*", r => {
      if (r.request().url() === url)
        return r.fulfill({ contentType: "text/html", body });
      errors.push("Requête externe");
      return r.abort();
    });
    await p.addInitScript(() => {
      localStorage.berteSave = JSON.stringify({
        step: 3, pos: [-18,.05,2.6], enquiry: "kraken",
      });
    });
    await p.goto(url);
    await p.tap("#start");
    for (const name of ["Pourquoi la mer à boire ?", "Tendre le micro",
                        "Bonne journée ?!", "Réécouter le flash"]) {
      const b = p.getByRole("button", { name, exact: true });
      await b.waitFor();
      const panel = await p.locator("#panel").evaluate(el => ({
        dx: el.scrollWidth - el.clientWidth,
        dy: el.scrollHeight - el.clientHeight,
        top: el.getBoundingClientRect().top,
        studio: el.classList.contains("studio"),
      }));
      assert.ok(panel.dx <= 1 && panel.dy <= 1, name);
      if (panel.studio) assert.ok(panel.top >= 60, name + " " + panel.top);
      assert.ok((await b.boundingBox()).height >= 48);
      if (name === "Réécouter le flash" && process.argv.includes("--galerie"))
        await p.screenshot({ path: "/tmp/flash-small.jpg", quality: 96 });
      await b.tap();
    }
    assert.equal(await p.evaluate(() => JSON.parse(localStorage.berteSave).enquiry), "signoff");
    assert.deepEqual(errors, []);
    console.log("Flash de Bernadette et réécoute à 360 × 203 en mouvement réduit");
  } finally {
    await browser.close();
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
