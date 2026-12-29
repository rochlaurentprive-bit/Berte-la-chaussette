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
          pos:[-18,.05,2],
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
    const tap=name=>p.getByRole("button",{name,exact:true}).tap();
    const read=()=>p.evaluate(()=>JSON.parse(localStorage.berteSave));
    const frozen=(await read()).spin;
    await tap("Explorer la maison");
    assert.deepEqual((await read()).pausedSpin,frozen);
    assert.equal((await read()).spin,undefined);
    await p.reload();
    await p.tap("#start");
    assert.ok(await p.locator("#hud").isVisible());
    assert.match(await p.innerText("#quest"),/Essorage/);
    await p.tap("#prompt");
    await tap("Repartir du début");
    assert.deepEqual((await read()).spin,frozen);
    await tap("Garder ma course");
    await p.evaluate(()=>berteBack());
    assert.deepEqual((await read()).pausedSpin,frozen);
    await p.tap("#prompt");
    await tap("Continuer l’essorage");
    await p.tap("#pause");
    assert.deepEqual((await read()).spin.motion,frozen.motion);
    await tap("Explorer la maison");
    await p.tap("#prompt");
    await tap("Repartir du début");
    await tap("Recommencer");
    assert.equal((await read()).spin.passed,0);
    assert.equal((await read()).pausedSpin,undefined);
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
