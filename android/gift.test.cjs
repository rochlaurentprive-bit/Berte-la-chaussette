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
    // Seule la page locale de la WebView est disponible pendant le choix du souvenir.
    await page.route("**/*", (route) => {
      if (route.request().url() === url)
        return route.fulfill({ contentType: "text/html", body });
      errors.push("Requête externe inattendue");
      return route.abort();
    });
    await page.addInitScript(() => {
      localStorage.berteOptions = JSON.stringify({voice:50});
      window.SpeechSynthesisUtterance = class {
        constructor(text) { this.text = text; }
      };
      Object.defineProperty(window, "speechSynthesis", {value:{
        getVoices: () => [{lang:"fr-FR",localService:true}],
        speak: u => { window.spoken = { text:u.text, pitch:u.pitch }; u.onend(); },
        cancel() {}
      }});
    });
    const voice = () => page.evaluate(() => window.spoken);
    await page.goto(url);
    const tap = (name) => page.getByRole("button", { name, exact: true }).tap();
    const key = (i) =>
      page.evaluate((i) => {
        berteKey(i, true, 6);
        berteKey(i, false, 6);
      }, i);
    const read = () => page.evaluate(() => JSON.parse(localStorage.berteSave));
    const layout = async () => {
      const box = await page.locator("#panel").boundingBox();
      const {width, height} = page.viewportSize();
      assert.ok(box.y >= height * .32, JSON.stringify(box));
      for (const button of await page.locator("#panel button").all()) {
        const b = await button.boundingBox();
        assert.ok(
          b.height >= 48 &&
            b.x >= 0 &&
            b.x + b.width <= width &&
            b.y + b.height <= height,
          JSON.stringify(b),
        );
      }
    };
    const reboot = async () => {
      await page.reload();
      await page.tap("#start");
    };
    await page.evaluate(
      () =>
        (localStorage.berteSave = JSON.stringify({
          step: 9,
          pos: [-3, 1.59, -10.95],
          timi: true,
        })),
    );
    await reboot();
    await page.tap("#prompt");
    await layout();
    const ready = () => page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
    await ready();
    if(process.argv.includes("--galerie"))
      await page.screenshot({path:"/tmp/berte-choix.jpg"});
    const top = (await page.locator("#panel").boundingBox()).y;
    const pick = async x => page.touchscreen.tap(266 + x * top / 2.95, top * .41);
    const gestures = await page.context().newCDPSession(page);
    const touch = (type, ...touchPoints) => gestures.send("Input.dispatchTouchEvent",{type,touchPoints});
    const atShirt = {x:266 + .55 * top / 2.95, y:top * .41};
    await touch("touchStart", atShirt);
    await touch("touchCancel");
    await touch("touchStart", atShirt);
    await touch("touchMove",{x:atShirt.x-90,y:atShirt.y});
    await touch("touchMove",atShirt);
    await touch("touchEnd");
    assert.equal((await read()).pendingGift, undefined);
    await pick(-1.37);
    assert.equal((await read()).pendingGift, undefined);
    await pick(1.78);
    assert.equal((await read()).pendingGift, "lunettes");
    assert.equal((await read()).step, 9);
    assert.match((await voice()).text, /dépareillé/);
    assert.doesNotMatch((await voice()).text, /Balaye|L1/);
    await tap("Changer de cadeau");
    await page.setViewportSize({width:360,height:203});
    await ready();
    await layout();
    const compact = (await page.locator("#panel").boundingBox()).y;
    await page.touchscreen.tap(180 + .55 * compact / 2.95, compact * .41);
    await page.setViewportSize({width:533,height:300});
    assert.equal((await read()).pendingGift, "chemise");
    await key(1);
    assert.equal((await read()).pendingGift, undefined);
    await page.evaluate(() => {
      const write = Storage.prototype.setItem;
      window.allowSave = () => { Storage.prototype.setItem = write; };
      Storage.prototype.setItem = function (key, value) {
        if (key === "berteSave") throw Error("Quota");
        write.call(this, key, value);
      };
    });
    await tap("Une chemise à fleurs");
    assert.match(await page.innerText("[role=alert]"), /non enregistré/);
    await page.setViewportSize({width:360,height:203});
    await key(5);
    assert.match(await page.innerText("h2"), /lunettes/);
    await layout();
    await key(4);
    assert.match(await page.innerText("h2"), /chemise/);
    assert.equal((await read()).step, 9);
    await page.evaluate(() => {
      berteSleep();
      allowSave();
      berteWake();
    });
    assert.equal(await page.locator("[role=alert]").count(), 0);
    assert.equal((await read()).pendingGift, "chemise");
    await layout();
    assert.ok(await page.locator(".giftHint").isVisible());
    await page.setViewportSize({width:533,height:300});
    await reboot();
    assert.match(await page.innerText("h2"), /chemise/);
    await key(1);
    assert.equal((await read()).pendingGift, undefined);
    await key(13);
    await key(0);
    assert.equal((await read()).pendingGift, "lunettes");
    const swipe = async dx => {
      for(const [type,touchPoints] of [
        ["touchStart",[{x:225,y:48}]],["touchMove",[{x:225+dx,y:48}]],["touchEnd",[]]
      ]) await gestures.send("Input.dispatchTouchEvent",{type,touchPoints});
    };
    await swipe(110);
    assert.equal((await read()).pendingGift, "chemise");
    await swipe(-110);
    assert.equal((await read()).pendingGift, "lunettes");
    assert.equal((await read()).step, 9);
    await page.reload();
    assert.equal(await page.innerText("#start small"), "José · Lunettes");
    await page.tap("#start");
    assert.match(await page.innerText("h2"), /lunettes/);
    await layout();
    await tap("Glisser la carte dans la valise");
    const saved = await read();
    assert.equal(saved.step, 10);
    assert.equal(saved.gift, "lunettes");
    assert.equal(saved.pendingGift, undefined);
    assert.equal(saved.timi, true);
    await page.tap("#book");
    await tap("Mes indices · 10");
    const before = await read();
    await tap("Relire la carte");
    await layout();
    assert.match(await page.innerText("#panel"), /lunettes/);
    assert.equal((await voice()).pitch, 1.14);
    assert.match((await voice()).text, /lunettes/);
    await page.emulateMedia({reducedMotion:"reduce"});
    await tap("Retourner");
    await layout();
    assert.match(await page.innerText("#panel"), /ma moitié/);
    assert.equal((await voice()).pitch, 1.14);
    assert.match((await voice()).text, /ma moitié/);
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
    if(process.argv.includes("--galerie"))
      await page.screenshot({path:"/tmp/berte-verso.jpg",quality:95});
    await key(4);
    assert.equal(await page.innerText("h2"),"Carte de Berte");
    await key(5);
    assert.equal(await page.innerText("h2"),"Pour ma jumelle");
    await tap("Voir le recto");
    assert.deepEqual(await read(),before);
    await tap("Retour aux indices");
    assert.match(await page.innerText("h2"), /Tahiti/);
    assert.deepEqual(await read(), before);
    assert.deepEqual(errors, []);
    console.log(
      "Cadeau de Tahiti, rechargements, correction et confirmation validés",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
