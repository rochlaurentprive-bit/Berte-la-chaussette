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
    // Seule la page locale de la WebView est disponible pendant la reprise du combat.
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
          step: 4,
          pos: [-18, 0.05, 19],
          coins: [0, 1],
          timi: true,
        })),
    );
    const start = async () => {
      await page.reload();
      await page.tap("#start");
    };
    const tap = (name) => page.getByRole("button", { name, exact: true }).tap();
    const read = () => page.evaluate(() => JSON.parse(localStorage.berteSave));
    await start();
    await page.waitForFunction(() =>
      document.querySelector("#boss").textContent.includes("portée"),
    );
    const press = (index) =>
      page.evaluate((i) => {
        berteKey(i, true, 14);
        berteKey(i, false, 14);
      }, index);
    await press(9);
    await tap("Conseil de Timi");
    const save = await read();
    assert.equal(save.fight.id, 0);
    const cursor = () =>
      page.evaluate(() =>
        Number(
          document
            .querySelector("#overlay")
            .style.getPropertyValue("--demo-time"),
        ),
      );
    await tap("Suspendre la démonstration");
    const initial = await cursor();
    const side = initial > 0.5 ? 4 : 5;
    await press(side);
    await page.waitForFunction(
      (start) =>
        Number(
          document
            .querySelector("#overlay")
            .style.getPropertyValue("--demo-time"),
        ) !== start,
      initial,
    );
    const moved = await cursor();
    assert.equal(Math.sign(moved - initial), side === 4 ? -1 : 1);
    const target = await page.evaluate(()=>parseFloat(document.querySelector("#overlay").style.getPropertyValue("--demo-key"))/100);
    assert.ok(target>0 && target<1);
    await press(3);
    await page.waitForFunction(value=>Math.abs(Number(document.querySelector("#overlay").style.getPropertyValue("--demo-time"))-value)<1e-6,target);
    await press(4);
    await page.waitForFunction(value=>Number(document.querySelector("#overlay").style.getPropertyValue("--demo-time"))<value,target-.01);
    await page.touchscreen.tap(75,105);
    await page.waitForFunction(value=>Math.abs(Number(document.querySelector("#overlay").style.getPropertyValue("--demo-time"))-value)<1e-6,target);
    const frozen = await cursor();
    assert.deepEqual(await read(),save);
    await page.evaluate(() => {
      berteSleep();
      berteKey(4, true, 14);
      berteWake();
    });
    await page.setViewportSize({ width: 740, height: 360 });
    await page.waitForFunction(
      () =>
        document
          .querySelector("#overlay")
          .style.getPropertyValue("--board-h") === "360px",
    );
    assert.equal(await cursor(), frozen);
    assert.deepEqual(await read(), save);
    await page.evaluate(() => berteBack());
    await page.getByRole("button", { name: "Conseil de Timi" }).waitFor();
    await page.evaluate(() => berteBack());
    await page.locator("#hud").waitFor({ state: "visible" });
    assert.match(await page.innerText("#boss"), /Kraken/);
    // Vérifier les polices et les cibles tactiles avec le paquet Android réel.
    await page.emulateMedia({reducedMotion:"reduce"});
    await press(9);
    await page.evaluate(()=>{
      localStorage.berteSave=JSON.stringify({step:12,pos:[-24,.05,-9],won:[0],
        fight:{id:4,hp:4,hearts:2,phase:1}});
    });
    await start();
    const beforeAdvice=await read();
    await tap("Conseil de Timi");
    assert.match(await page.innerText("#panel"),/Grandes boucles/);
    await page.evaluate(()=>document.fonts.ready);
    for (const [width,height] of [[320,200],[360,203],[320,480],[320,568],[360,640]]) {
      await page.setViewportSize({width,height});
      await page.waitForFunction(w=>innerWidth===w,width);
      await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
      const fits=await page.locator("#panel").evaluate(card=>
        card.scrollWidth<=card.clientWidth+1 && card.scrollHeight<=card.clientHeight+1 &&
        [...card.querySelectorAll("button")].every(button=>{
          const b=button.getBoundingClientRect();
          return b.height>=48&&b.width>=48&&b.left>=0&&b.right<=innerWidth&&b.top>=0&&b.bottom<=innerHeight;
        }));
      assert.ok(fits,"Conseil hors écran à "+width+" × "+height);
    }
    await tap("Retour");
    assert.deepEqual(await read(),beforeAdvice);
    assert.deepEqual(errors, []);
    console.log(
      "Démo Android hors ligne, tranche, veille, redimensionnement et retour au Kraken validés",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
