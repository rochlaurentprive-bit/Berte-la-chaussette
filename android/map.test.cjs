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
    // Seule la page locale de la WebView est disponible pour consulter le plan.
    await page.route("**/*", (route) => {
      if (route.request().url() === url)
        return route.fulfill({ contentType: "text/html", body });
      errors.push("Requête externe inattendue");
      return route.abort();
    });
    await page.goto(url);
    const tap = (name) => page.getByRole("button", { name, exact: true }).tap();
    const key = (i) =>
      page.evaluate((i) => {
        berteKey(i, true, 4);
        berteKey(i, false, 4);
      }, i);
    if (process.argv.includes("--repere")) {
      await page.evaluate(() => {
        localStorage.berteSave = JSON.stringify({
          step:12, side:true, won:[0,1,2,3,4], pos:[0,.05,20],
          gift:"lunettes", stitches:3, bowThread:"Lagon",
        });
      });
      const enter = async () => {
        await page.reload();
        await page.tap("#start");
        await page.tap("#book");
        await tap("Voir le plan");
      };
      const saved = () => page.evaluate(() => JSON.parse(localStorage.berteSave));
      const room = async (x,z) => {
        const b = await page.locator("#trip").boundingBox();
        await page.touchscreen.tap(b.x+b.width*(.5+x/64), b.y+b.height*(.5+z/64));
      };
      const preview = async () => Number((await page.innerText(".tripInfo > b")).split("· ")[1])-1;
      await page.reload();
      await page.tap("#start");
      const quest = page.locator("#quest[role=button]");
      await quest.waitFor();
      const bounds = await quest.boundingBox();
      assert.ok(bounds.height >= 48);
      const touch = await page.context().newCDPSession(page);
      const x = Math.round(bounds.x + 18), y = Math.round(bounds.y + bounds.height / 2);
      for (const [type, touchPoints] of [
        ["touchStart", [{x,y}]],
        ["touchMove", [{x:x+51,y}]],
        ["touchEnd", []],
      ]) await touch.send("Input.dispatchTouchEvent", {type,touchPoints});
      assert.ok(await page.isVisible("#hud"), "Un glissement ne doit pas ouvrir le plan");
      if (process.argv.includes("--galerie"))
        await page.screenshot({path:"/tmp/berte-objectif.jpg",quality:95});
      await quest.tap();
      assert.equal(await page.innerText("h2"),"Plan de la maison");
      await room(-18,-18);
      await page.tap("#nextPin");
      await tap("Retour");
      assert.ok(await page.isVisible("#hud"));
      assert.equal((await saved()).pin,undefined);
      await key(8);
      assert.equal(await page.innerText("h2"),"Plan de la maison");
      await key(5);
      await key(1);
      assert.ok(await page.isVisible("#hud"));
      assert.equal((await saved()).pin,undefined);
      await enter();
      await room(-18,-18);
      const id = await preview();
      assert.ok(id>=0 && id<24);
      assert.equal((await saved()).pin,undefined);
      await tap("Retour");
      await tap("Voir le plan");
      assert.doesNotMatch(await page.innerText(".tripInfo > b"), /choisi/);
      await key(5);
      await key(5);
      assert.match(await page.innerText("#roomName"), /Chambre/);
      const first = await preview();
      assert.ok(first >= 0);
      assert.match(await page.innerText("#roomName"), /LT\/RT/);
      const next = page.locator("#nextPin");
      const box = await next.boundingBox();
      assert.ok(box.height >= 48 && box.width >= 48 && box.y + box.height <= 300);
      await next.tap();
      const second = await preview();
      assert.notEqual(second,first);
      await key(6);
      assert.equal(await preview(),first);
      await key(7);
      assert.equal(await preview(),second);
      assert.match(await page.innerText("#roomName"), /Chambre/);
      await key(6);
      assert.equal(await preview(),first);
      assert.equal((await saved()).pin,undefined);
      await room(-18,-18);
      assert.equal(await preview(),id);
      const cable = await page.locator(".tripChoices").count();
      if(process.argv.includes("--galerie")) {
        await page.setViewportSize({width:800,height:420});
        await page.screenshot({path:"/tmp/berte-repere.jpg",quality:95});
      }
      const active = () => page.evaluate(() => document.activeElement.textContent);
      await page.locator(".tripBrowse button").first().focus();
      await key(15);
      assert.match(await active(), /Suivant/);
      await key(13);
      assert.equal(await active(), cable ? "Tyrolienne" : "Me guider");
      if (cable) {
        await key(14);
        assert.equal(await active(),"À pied");
        await key(15);
        assert.equal(await active(),"Tyrolienne");
      }
      await key(0);
      assert.equal((await saved()).pin,id);
      if(cable) assert.ok((await saved()).detour);
      await enter();
      assert.equal(await preview(),id);
      if(cable) assert.equal(await page.locator("#panel").getAttribute("data-preview"),"cable");
      await key(7);
      assert.notEqual(await preview(),id);
      assert.equal((await saved()).pin,id);
      await room(18,18);
      assert.notEqual(await preview(),id);
      await key(1);
      assert.equal((await saved()).pin,id);
      await tap("Retirer le repère");
      const result = await saved();
      assert.equal(result.pin,undefined);
      assert.equal(result.detour,undefined);
      assert.equal(result.bowThread,"Lagon");
      assert.deepEqual(errors,[]);
      console.log("Repère, rechargement, annulation et détour", {id,cable});
      return;
    }
    for (const step of [1, 9, 12]) {
      await page.evaluate((step) => {
        berteSleep();
        localStorage.berteSave = JSON.stringify({
          step,
          pos: [0, 0.05, 20],
          view: { yaw: Math.PI / 2, pitch: 0.4 },
          ...(step === 12
            ? {
                side: true,
                timi: true,
                won: [0, 1, 2, 3, 4],
                coins: Array.from({ length: 24 }, (_, i) => i),
              }
            : {}),
        });
      }, step);
      await page.setViewportSize({ width: 533, height: 300 });
      await page.reload();
      await page.tap("#start");
      await page.tap("#book");
      for (const b of await page.locator("#panel button").all()) {
        const rect = await b.boundingBox();
        assert.ok(
          rect.y >= 0 && rect.y + rect.height <= 300 && rect.height >= 48,
          "Accès direct au carnet " + step,
        );
      }
      const focus = () =>
        page.evaluate(() => document.activeElement.textContent);
      await page.getByRole("button", { name: "Retour", exact: true }).focus();
      await key(13);
      assert.equal(await focus(), "Voir le plan");
      await key(15);
      assert.equal(await focus(), "Pouvoirs");
      await key(12);
      assert.match(await focus(), /Mes indices/);
      if (step === 12) {
        await key(12);
        assert.match(await focus(), /En direct/);
        await key(12);
        assert.equal(await focus(), "Épilogue");
        await key(14);
        assert.equal(await focus(), "Changer de tenue");
        await key(14);
        assert.equal(await focus(), "Épilogue");
        if (process.argv.includes("--galerie"))
          await page.screenshot({ path: "/tmp/Carnet-1851.jpg", quality: 95 });
        const outfit = page.getByRole("button", {
          name: "Changer de tenue",
          exact: true,
        });
        await outfit.focus();
        await key(0);
        assert.equal(
          await page.evaluate(() => document.activeElement.textContent),
          "Changer de tenue",
        );
        assert.match(await page.innerText("#panel"), /Turquoise/);
        await key(0);
        assert.match(await page.innerText("#panel"), /Lavande/);
        assert.equal(
          await page.evaluate(() => JSON.parse(localStorage.berteSave).costume),
          2,
        );
      }
      const snapshot = await page.evaluate(() => localStorage.berteSave);
      await tap("Voir le plan");
      assert.match(
        await page.innerText("h2"),
        step === 9 ? /Tahiti/ : /maison/,
      );
      assert.equal(await page.evaluate(() => localStorage.berteSave), snapshot);
      for (const [width, height] of [
        [432, 243],
        [533, 300],
        [800, 380],
        [1024, 768],
      ]) {
        await page.setViewportSize({ width, height });
        const bounds = await page.locator("#trip").boundingBox();
        assert.ok(
          bounds.width >= Math.min(200, height * 0.7) &&
            Math.abs(bounds.width - bounds.height) < 1,
        );
        if (step !== 9) {
          const room = () => page.innerText("#roomName");
          await page.touchscreen.tap(bounds.x + bounds.width * .22, bounds.y + bounds.height * .22);
          assert.match(await room(), /^Chambre de Timéo · /);
          await key(4);
          assert.match(await room(), /^Valise mystérieuse · /);
          await key(5);
          assert.match(await room(), /^Chambre de Timéo · /);
          await page.touchscreen.tap(bounds.x + bounds.width * .22, bounds.y + bounds.height * .78);
          assert.match(await room(), /^Royaume de la mousse · /);
          if (step === 12) assert.match(await room(), /0 ●$/);
          assert.equal(await page.evaluate(() => localStorage.berteSave), snapshot);
        } else assert.equal(await page.locator("#roomName").count(), 0);
        for (const b of await page.locator("#panel button").all()) {
          const r = await b.boundingBox();
          assert.ok(
            r.height >= 48 &&
              r.y >= 0 &&
              r.x + r.width <= width &&
              r.y + r.height <= height &&
              r.x >= bounds.x + bounds.width,
            "Commandes du plan " + width,
          );
        }
        if (width === 800 && process.argv.includes("--galerie"))
          await page.screenshot({
            path: "/tmp/Berte-Plan-" + step + ".jpg",
            quality: 95,
          });
      }
      if (step === 12) {
        assert.doesNotMatch(
          await page.innerText("#panel"),
          /Destination|Me guider/,
        );
        await key(1);
        assert.match(await page.innerText("h2"), /Carnet/);
      } else {
        assert.match(
          await page.innerText("#panel"),
          step === 1 ? /Chambre de Timéo/ : /valise/,
        );
        if (step === 1) {
          const duration = await page
            .locator(".tripChoices button")
            .evaluateAll((buttons) =>
              buttons.map((b) =>
                parseFloat(b.dataset.duration.slice(2).replace(",", ".")),
              ),
            );
          assert.ok(duration[0] > duration[1] && duration[1] > 0);
          await page.setViewportSize({ width: 800, height: 380 });
          const preview = () =>
            page.locator("#panel").getAttribute("data-preview");
          const plan = () =>
            page.locator("#trip").evaluate((el) => el.toDataURL());
          const distance = async () =>
            Number(
              (await page.innerText(".tripInfo p")).match(/(\d+) m à pied/)[1],
            );
          const direct = await distance();
          const walk = await plan();
          await page.locator("#panel>button").focus();
          await key(15);
          assert.equal(await focus(), "Tyrolienne");
          assert.equal(await preview(), "cable");
          assert.ok((await distance()) < direct);
          assert.ok(walk !== (await plan()));
          if (process.argv.includes("--galerie"))
            await page.screenshot({
              path: "/tmp/Berte-Plan-Cable1918.jpg",
              quality: 95,
            });
          await key(14);
          assert.equal(await focus(), "À pied");
          assert.equal(await plan(), walk);
          await key(15);
          await key(0);
          const detour = () =>
            page.evaluate(() => JSON.parse(localStorage.berteSave).detour);
          assert.equal((await detour()).id, 0);
          await page.evaluate(() => berteSleep());
          await page.reload();
          await page.tap("#start");
          await page
            .locator("#quest")
            .filter({ hasText: "Rejoins la tyrolienne" })
            .waitFor();
          await page.tap("#book");
          await tap("Voir le plan");
          assert.equal(await preview(), "cable");
          assert.ok((await distance()) < direct);
          await tap("À pied");
          assert.equal(await detour(), undefined);
        } else {
          await key(13);
          await key(13);
          await key(0);
        }
        assert.ok(await page.isVisible("#hud"));
      }
    }
    assert.deepEqual(errors, []);
    console.log(
      "Plans maison et Tahiti, guidage et collection complète validés",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
