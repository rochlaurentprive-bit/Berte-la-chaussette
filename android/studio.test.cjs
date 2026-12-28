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
    // Seule la page locale de la WebView est disponible pour Téléplacard.
    await page.route("**/*", (route) => {
      if (route.request().url() === url)
        return route.fulfill({ contentType: "text/html", body });
      errors.push("Requête externe inattendue");
      return route.abort();
    });
    await page.goto(url);
    await page.evaluate(() => {
      localStorage.berteSave = JSON.stringify({
        step: 12,
        gift: "lunettes",
        coins: [3, 9],
        timi: true,
        pos: [0, 0.05, 14],
      });
    });
    await page.reload();
    await page.tap("#start");
    await page.tap("#book");
    const tap = (name) => page.getByRole("button", { name, exact: true }).tap();
    const saved = () => page.evaluate(() => JSON.parse(localStorage.berteSave));
    const before = await saved();
    await tap("En direct sur Téléplacard");
    const layout = async () => {
      const panel = await page.locator("#panel").boundingBox();
      assert.ok(panel.y > 100, "Place pour le plateau");
      for (const b of await page.locator("#panel button").all()) {
        const rect = await b.boundingBox();
        assert.ok(
          rect.height >= 48 &&
            rect.y + rect.height <= page.viewportSize().height &&
            rect.x >= 0 &&
            rect.x + rect.width <= page.viewportSize().width,
          "Choix accessible",
        );
      }
    };
    for (const [width, height] of [
      [533, 300],
      [640, 360],
      [800, 380],
    ]) {
      await page.setViewportSize({ width, height });
      await layout();
      if (process.argv.includes("--galerie"))
        await page.screenshot({
          path: "/tmp/Berte-Teleplacard-" + width + ".jpg",
          quality: 95,
        });
    }
    for (const answer of [
      "La lavande",
      "Le chaton brodé",
      "Dans la valise de Gérard",
    ]) {
      await tap(answer);
      assert.match(await page.innerText("h2"), /Exact/);
      await tap("Suite");
    }
    assert.match(await page.innerText("h2"), /3 \/ 3 · Fin/);
    await tap("Les témoins");
    for (const [name, answer] of [
      ["Albert", "Dans un caddie"],
      ["Timi", "Tu as rétréci"],
      ["Jean-Patrique-Michel", "Un fil élastique"],
    ]) {
      assert.ok((await page.innerText("h2")).includes(name));
      await layout();
      if (process.argv.includes("--galerie"))
        await page.screenshot({
          path: "/tmp/Plateau-" + name + ".jpg",
          quality: 94,
        });
      await tap(answer);
      assert.match(await page.innerText("h2"), /Exact/);
      await tap("Suite");
    }
    assert.match(await page.innerText("h2"), /3 \/ 3 · Les témoins/);
    await page.setViewportSize({ width: 533, height: 300 });
    await layout();
    await tap("José au micro");
    await layout();
    await tap("La paire");
    assert.match(await page.innerText("#panel"), /six heures/);
    await tap("Suite");
    await tap("Suite");
    await tap("Suite");
    assert.match(await page.innerText("#panel"), /choisis le pied/);
    await tap("Autre question");
    await tap("Le cadeau");
    await tap("Suite");
    assert.match(await page.innerText("#panel"), /lunettes/);
    await layout();
    if (process.argv.includes("--galerie"))
      await page.screenshot({path: "/tmp/Plateau-Jose.png"});
    await tap("Retour");
    assert.match(await page.innerText("h2"), /3 \/ 3 · Les témoins/);
    await tap("Retour");
    assert.deepEqual(await saved(), before);
    await tap("En direct sur Téléplacard");
    for (const answer of [
      "La lavande",
      "Le chaton brodé",
      "Dans la valise de Gérard",
    ]) {
      await tap(answer);
      await tap("Suite");
    }
    await tap("Rejouer");
    await page.setViewportSize({ width: 533, height: 300 });
    const key = (i) =>
      page.evaluate((i) => {
        berteKey(i, true, 4);
        berteKey(i, false, 4);
      }, i);
    // À la première question, le tactile n'a pas donné le focus à un bouton.
    for (const wrong of ["La noix de coco", "Le fil rose", "À dos de mouche"]) {
      await layout();
      for (let n = 0; n < 3; n++) {
        if (
          (await page.evaluate(() => document.activeElement.textContent)) ===
          wrong
        )
          break;
        await key(13);
      }
      await key(0);
      assert.match(await page.innerText("h2"), /Rectificatif/);
      await layout();
      await key(0);
    }
    assert.match(await page.innerText("h2"), /0 \/ 3 · Fin/);
    assert.match(await page.innerText("#panel"), /lunettes/);
    await key(1);
    assert.match(await page.innerText("#panel"), /Mes indices/);
    assert.deepEqual(await saved(), before);
    assert.deepEqual(errors, []);
    console.log(
      "Téléplacard hors ligne, 3 formats, tactile et manette, scores 0 et 3",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
