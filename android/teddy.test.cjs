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
    // Seule la page locale de la WebView est disponible pendant la visite à Timi.
    await page.route("**/*", (route) => {
      if (route.request().url() === url)
        return route.fulfill({ contentType: "text/html", body });
      errors.push("Requête externe inattendue");
      return route.abort();
    });
    await page.goto(url);
    await page.evaluate(
      () =>
        (localStorage.berteSave = JSON.stringify({
          step: 3,
          pos: [-18, 0.05, 2.6],
          pocket: 2,
        })),
    );
    const start = async () => {
      await page.reload();
      await page.tap("#start");
    };
    const tap = (name) => page.getByRole("button", { name, exact: true }).tap();
    const read = () => page.evaluate(() => JSON.parse(localStorage.berteSave));
    const key = (i) =>
      page.evaluate((i) => {
        berteKey(i, true, 8);
        berteKey(i, false, 8);
      }, i);
    await start();
    await tap("Examiner");
    await tap("Vers Timi");
    const guided = await read();
    assert.ok(
      guided.coldWash && guided.followTimi && guided.pocket === undefined,
    );
    await page.locator("#quest").filter({ hasText: "étiquette" }).waitFor();
    await page.waitForFunction(() => {
      const arrow = document.querySelector("#guide span");
      return (
        arrow && new DOMMatrix(getComputedStyle(arrow).transform).b < -0.999
      );
    });
    await page.evaluate(() => berteAxes([0, -1, 0, 0, 0, 0, 0, 0, 0, 0], 8));
    await page.waitForFunction(() => {
      const prompt = document.getElementById("prompt");
      if (prompt.hidden || !prompt.textContent.includes("Timi")) return false;
      berteAxes([0, 0, 0, 0, 0, 0, 0, 0, 0, 0], 8);
      return true;
    });
    await key(2);
    const picture = async (name) => {
      if (!process.argv.includes("--galerie")) return;
      await page.setViewportSize({ width: 900, height: 506 });
      await page.evaluate(
        () =>
          new Promise((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
          ),
      );
      await page.screenshot({
        path: "/tmp/berte-" + name + ".jpg",
        quality: 95,
      });
    };
    const resume = async (part) => {
      assert.equal((await read()).teddyPart, part);
      await page.evaluate(() => berteSleep());
      await start();
      assert.equal((await read()).teddyPart, part);
      assert.deepEqual(errors, []);
    };
    await tap("Montrer le flocon");
    const fit = await page
      .locator("#panel")
      .evaluate(
        (p) =>
          p.getBoundingClientRect().top > 90 &&
          p.scrollWidth <= p.clientWidth &&
          Array.from(p.querySelectorAll("button")).every(
            (b) => b.clientHeight >= 44,
          ),
      );
    assert.ok(fit, "Lisibilité du choix");
    const picking = await read();
    const ask = async (x, title) => {
      await page.evaluate(() => new Promise(resolve =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
      const top = await page.locator("#panel").evaluate(p=>p.getBoundingClientRect().top);
      await page.touchscreen.tap(x, Math.round(top / 2));
      assert.equal(await page.innerText("#panel h2"), title);
    };
    await ask(321, "Nounours");
    assert.match(await page.innerText("#panel"), /mouchoir/);
    await ask(210, "Timi");
    assert.match(await page.innerText("#panel"), /neige/);
    await page.setViewportSize({ width: 360, height: 640 });
    const active = () =>
      page.evaluate(() => document.activeElement.textContent);
    await page.getByRole("button", { name: "À chaud", exact: true }).focus();
    await key(13);
    assert.equal(await active(), "Sèche-linge");
    await key(15);
    assert.equal(await active(), "Plus tard");
    await key(12);
    assert.equal(await active(), "À froid");
    await key(5);
    assert.equal(await page.innerText("#panel h2"), "Nounours");
    await key(4);
    assert.equal(await page.innerText("#panel h2"), "Timi");
    assert.equal(await active(), "À froid");
    assert.deepEqual(await read(), picking);
    await page.setViewportSize({ width: 533, height: 300 });
    await picture("pyjama");
    await tap("À chaud");
    await resume("hot");
    assert.match(await page.innerText("#panel"), /papillon/);
    await tap("Réessayer");
    await tap("Sèche-linge");
    await tap("Plus tard");
    assert.equal((await read()).teddyPart, undefined);
    assert.equal((await read()).followTimi, true);
    await page.tap("#prompt");
    await tap("Montrer le flocon");
    await tap("À froid");
    await resume("cold");
    await picture("nounours");
    await key(0);
    assert.equal((await read()).teddyPart, "thanks");
    if (process.argv.includes("--galerie")) {
      // Photographier la fin de la pose, y compris avec le rendu logiciel.
      await page.evaluate(async () => {
        for (let i = 0; i < 32; i++)
          await new Promise(resolve => requestAnimationFrame(resolve));
      });
      await picture("calin");
    }
    await key(0);
    const won = await read();
    assert.equal(won.step, 3);
    assert.equal(won.followTimi, undefined);
    assert.ok(won.teddy && won.timi && !won.teddyPart);
    await page.tap("#book");
    await tap("Le petit mot de Timi");
    await tap("Bonne nuit, Nounours");
    await key(0);
    await key(0);
    assert.deepEqual(await read(), won);
    assert.deepEqual(errors, []);
    console.log(
      "Pyjama, deux erreurs, retour, reprise, récompense et relecture validés",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
