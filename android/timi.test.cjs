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
    // Seule la page locale de la WebView est disponible pendant la réconciliation.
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
          pos: [-13.6, 0.05, 4.3],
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
    await page.tap("#prompt");
    await tap("Tu as rétréci ?");
    assert.equal((await read()).teddyPart, "little");
    await start();
    assert.match(await page.innerText("#panel"), /Deux tailles/);
    await key(0);
    assert.equal((await read()).timi, true);
    assert.equal((await read()).teddyPart, undefined);
    await page.evaluate(() => {
      localStorage.berteSave = JSON.stringify({
        ...JSON.parse(localStorage.berteSave),
        pos: [-18, 0.05, 2.6],
      });
    });
    await start();
    await page.tap("#prompt");
    await tap("Et Timi le tee-shirt ?");
    await tap("Il habille Nounours…");
    const promise=await read();
    assert.equal(promise.enquiry,"explanation");
    assert.equal(promise.apology,undefined);
    await start();
    assert.deepEqual(await read(),promise);
    await tap("Je lui dirai.");
    assert.equal((await read()).enquiry,"kraken");
    await start();
    assert.equal((await read()).apology, "message");
    await tap("Pourquoi la mer à boire ?");
    assert.equal((await read()).enquiry,"defence");
    await tap("Revoir le fil");
    assert.equal((await read()).enquiry,"kraken");
    // Après un toucher, la première direction donne le focus à la première action.
    await key(13);
    assert.equal(await page.evaluate(()=>document.activeElement.textContent),"Affronter le Kraken");
    await key(13);
    assert.equal(await page.evaluate(()=>document.activeElement.textContent),"Pourquoi la mer à boire ?");
    await key(0);
    assert.match(await page.innerText("#panel"),/tout le placard/);
    await tap("Tendre le micro");
    assert.equal((await read()).enquiry,"signoff");
    await tap("Bonne journée ?!");
    const retort=await read();
    assert.equal(retort.enquiry,"retort");
    await start();
    assert.deepEqual(await read(),retort);
    assert.equal(await page.innerText("h2"),"Micheline");
    if(process.argv.includes("--galerie"))
      await page.screenshot({path:"/tmp/berte-flash.jpg",quality:95});
    await key(1);
    assert.match(await page.innerText("#panel"),/Téléplacard/);
    await key(0);await key(0);
    assert.equal((await read()).enquiry,undefined);
    assert.equal((await read()).apology,"message");
    assert.equal((await read()).step, 4);
    await start();
    await page.tap("#book");
    await tap("Le petit mot de Timi");
    await tap("Me guider vers Timi");
    assert.equal((await read()).followTimi, true);
    await start();
    await page.locator("#quest").filter({ hasText: "excuses" }).waitFor();
    await page.tap("#book");
    await tap("Voir le plan");
    assert.match(await page.innerText("#panel"), /excuses/);
    await tap(
      (await page.locator(".tripChoices").count()) ? "À pied" : "Me guider",
    );
    await page.waitForFunction(() => {
      const arrow = document.querySelector("#guide span");
      return (
        arrow && new DOMMatrix(getComputedStyle(arrow).transform).b < -0.99
      );
    });
    await page.evaluate(() => berteAxes([0, -1, 0, 0, 0, 0, 0, 0, 0, 0], 8));
    await page.waitForFunction(() => {
      const prompt = document.querySelector("#prompt");
      if (prompt.hidden || !prompt.textContent.includes("Timi")) return false;
      berteAxes([0, 0, 0, 0, 0, 0, 0, 0, 0, 0], 8);
      return true;
    });
    await key(2);
    await tap("Plus tard");
    assert.equal((await read()).apology, "message");
    await page.tap("#prompt");
    await tap("Elle est désolée.");
    assert.equal((await read()).teddyPart, "forgive");
    await page.evaluate(() => berteSleep());
    await start();
    assert.match(await page.innerText("#panel"), /je lui pardonne/);
    if (process.argv.includes("--galerie"))
      await page.screenshot({path:"/tmp/Berte-pardon.jpg",quality:95});
    await tap("Ajouter au carnet");
    assert.equal((await read()).apology, "delivered");
    assert.equal((await read()).followTimi, undefined);
    await start();
    await page.tap("#book");
    await tap("Le petit mot de Timi");
    assert.match(await page.innerText("#panel"), /fait la paix/);
    assert.equal((await read()).step, 4);
    const reconciled = await read();
    await tap("Revoir le pardon");
    await key(0);
    assert.deepEqual(await read(), reconciled);
    await page.evaluate(() => {
      localStorage.berteSave = JSON.stringify({
        ...JSON.parse(localStorage.berteSave),
        step: 12,
        won: [0, 1, 2, 3],
        pos: [-13.6, 0.05, 4.3],
      });
    });
    await start();
    await page.tap("#prompt");
    assert.match(await page.innerText("#panel"), /bouchon/);
    await tap("Un conseil ?");
    assert.match(await page.innerText("#panel"), /Mouton de poussière/);
    await key(0);
    await page.tap("#prompt");
    const before = await read();
    await tap("Le micro de Timi");
    const {visit,...checkpoint}=await read();
    assert.deepEqual(visit,{mission:"timi",line:0});
    for (const [line,name] of ["Timi", "Berte", "Micheline", "Berte", "Timi"].entries()) {
      const saved=await read();
      assert.deepEqual(saved.visit,{mission:"timi",line});
      if (line===2) {
        await page.evaluate(()=>berteSleep());
        await page.reload();
        assert.match(await page.innerText("#start"),/Micro de Timi · 3\/5/);
        await page.tap("#start");
        assert.deepEqual(await read(),saved);
        await tap("Précédent");
        assert.equal(await page.innerText("h2"),"Berte");
        await key(5);
        assert.deepEqual(await read(),saved);
      }
      assert.equal(await page.innerText("h2"), name);
      if (name === "Micheline" && process.argv.includes("--galerie"))
        await page.screenshot({ path: "/tmp/Timi-micro.jpg", quality: 95 });
      await key(0);
    }
    assert.deepEqual(await read(),checkpoint);
    for(const key of ["won","step","apology","coins","timi","gift"])
      assert.deepEqual(checkpoint[key],before[key]);
    assert.deepEqual(errors, []);
    console.log(
      "Excuses transmises à Timi, trajet au stick et relecture validés",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
