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
    // Seule la page locale de la WebView est disponible pendant la visite chez José.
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
        berteKey(i, true, 6);
        berteKey(i, false, 6);
      }, i);
    const read = () => page.evaluate(() => JSON.parse(localStorage.berteSave));
    const layout = async () => {
      const box = await page.locator("#panel").boundingBox();
      const { width, height } = page.viewportSize();
      assert.ok(box.y >= Math.min(100, height * 0.32), JSON.stringify(box));
      assert.ok(
        await page
          .locator("#panel")
          .evaluate(
            (el) =>
              el.scrollWidth <= el.clientWidth + 1 &&
              el.scrollHeight <= el.clientHeight + 1,
          ),
      );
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

    await page.evaluate(
      () =>
        (localStorage.berteSave = JSON.stringify({
          step: 12,
          side: true,
          gift: "lunettes",
          coins: [0, 1, 2, 3, 4, 5],
          pos: [0, 0.05, 1.65],
        })),
    );
    await page.reload();
    await page.tap("#start");
    await page.tap("#prompt");
    const before = await read();
    assert.match(await page.innerText("#panel"), /lunettes/);
    if (process.argv.includes("--galerie"))
      await page.screenshot({ path: "/tmp/visite.jpg", quality: 95 });
    for (const [width, height] of [
      [360, 203],
      [432, 243],
      [640, 360],
      [533, 300],
    ]) {
      await page.setViewportSize({ width, height });
      await layout();
    }
    await tap("La carte de Tahiti");
    await layout();
    const gestures=await page.context().newCDPSession(page);
    const flip=async (dx,cancel=false)=>{
      for(const [type,touchPoints] of [
        ["touchStart",[{x:175,y:35}]],["touchMove",[{x:175+dx,y:35}]],
        [cancel?"touchCancel":"touchEnd",[]]
      ]) await gestures.send("Input.dispatchTouchEvent",{type,touchPoints});
      await page.evaluate(()=>new Promise(requestAnimationFrame));
    };
    await page.setViewportSize({width:360,height:203});
    await flip(-80,true);
    assert.equal(await page.innerText("h2"),"Carte de Berte");
    await flip(-80);
    await layout();
    assert.equal(await page.innerText("h2"),"Pour ma jumelle");
    await flip(80);
    assert.match(await page.innerText("#panel"),/lunettes/);
    await tap("Retourner");
    await tap("Retour chez José");
    await tap("Faire la paire ?");
    for (const name of ["Micheline", "José", "Micheline", "Berte", "José"]) {
      assert.equal(await page.innerText("h2"), name);
      await layout();
      if (name === "Berte" && process.argv.includes("--galerie"))
        await page.screenshot({ path: "/tmp/paire.jpg", quality: 95 });
      await key(0);
    }
    await page.locator("#hud").waitFor({ state: "visible" });
    assert.deepEqual(await read(), before);
    await page.tap("#prompt");
    await tap("Faire la paire ?");
    for(let i=0;i<4;i++)await key(5);
    assert.equal((await read()).joseLine,4);
    for(const [width,height] of [[320,200],[360,203],[360,640],[533,300]]){
      await page.setViewportSize({width,height});
      await layout();
    }
    await tap("Et tes mouches ?");
    const question=await read();
    assert.equal(question.joseLine,5);
    await page.evaluate(()=>berteSleep());
    await page.reload();
    assert.match(await page.innerText("body"),/Les mouches de José/);
    await page.tap("#start");
    assert.deepEqual(await read(),question);
    await key(4);
    assert.match(await page.innerText("#panel"),/troisième pied/);
    await key(5);await key(5);
    assert.equal((await read()).joseLine,6);
    await page.reload();await page.tap("#start");
    assert.match(await page.innerText("#panel"),/Trois paires/);
    await layout();
    if(process.argv.includes("--galerie")){
      await page.setViewportSize({width:900,height:506});
      await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
      await page.screenshot({path:"/tmp/Berte-jose.jpg",quality:96});
    }
    await key(0);
    assert.deepEqual(await read(),before);
    // Après le retour des jumelles, la messagerie ne doit pas relancer
    // la mission de l’appel ni modifier le souvenir de Tahiti.
    await page.evaluate(() => {
      const state = JSON.parse(localStorage.berteSave);
      state.pos = [18, 0.05, 19.65];
      localStorage.berteSave = JSON.stringify(state);
    });
    await page.reload();
    await page.tap("#start");
    await page.tap("#prompt");
    const {visit,...message} = await read();
    assert.deepEqual(visit,{mission:8,line:0});
    for (const [width, height] of [[360,203], [533,300], [800,360]]) {
      await page.setViewportSize({ width, height });
      await layout();
      assert.equal(await page.innerText("h2"), "Gérard");
      if (process.argv.includes("--galerie"))
        await page.screenshot({ path: "/tmp/message-" + width + ".jpg", quality: 95 });
    }
    await tap("Écouter Timéo");
    await layout();
    assert.match(await page.innerText("#panel"),/chaton/);
    await key(5);
    await layout();
    assert.match(await page.innerText("#panel"),/cloche-pied/);
    const savedTim = await read();
    assert.deepEqual(savedTim.visit,{mission:8,line:1,timeo:true});
    await page.evaluate(()=>berteSleep());
    await page.reload();
    assert.match(await page.innerText("body"),/Timéo · 2\/4/);
    await page.tap("#start");
    assert.deepEqual(await read(),savedTim);
    await page.setViewportSize({width:360,height:203});
    await tap("Précédent");
    assert.deepEqual((await read()).visit,{mission:8,line:0,timeo:true});
    await tap("Suite · 1/4 ›");
    assert.deepEqual(await read(),savedTim);
    for(const line of [/cloche-pied/, /Bernadette/, /une place/]){
      await layout();
      assert.match(await page.innerText("#panel"),line);
      await key(5);
    }
    await tap("Réécouter");
    assert.equal(await page.innerText("h2"),"Timéo");
    await tap("Écouter Gérard");
    assert.deepEqual((await read()).visit,visit);
    await page.locator("#panel button").first().tap();
    await key(4);
    assert.match(await page.innerText("#panel"),/Message de Tahiti/);
    await key(5);
    const resumed=await read();
    assert.deepEqual(resumed.visit,{mission:8,line:1});
    await page.reload();
    assert.match(await page.innerText("body"),/Répondeur · 2\/4/);
    await page.tap("#start");
    assert.deepEqual(await read(),resumed);
    await tap("Précédent");
    assert.deepEqual((await read()).visit,visit);
    await tap("Suite · 1/4 ›");
    assert.deepEqual(await read(),resumed);
    for (const line of [/vagues/, /flaque/, /maillot/]) {
      await layout();
      assert.match(await page.innerText("#panel"), line);
      await key(5);
    }
    assert.equal((await read()).visit.line,3);
    await tap("Réécouter");
    assert.match(await page.innerText("#panel"),/Message de Tahiti/);
    await key(0);await key(0);await key(0);await key(0);
    await page.locator("#hud").waitFor({ state: "visible" });
    assert.deepEqual(await read(), message);
    assert.equal(message.step, 12);
    assert.equal(message.call, undefined);
    assert.equal(message.gift, "lunettes");
    assert.deepEqual(errors, []);
    console.log(
      "José, carte et répondeur hors ligne au tactile et à la manette",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
