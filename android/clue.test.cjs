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
    // Seule la page locale de la WebView est disponible pendant l’examen du fil rose.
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
    // Un changement de texte précède la fin du demi-tour de 360 ms.
    // Utiliser le même plafond par image que la boucle 3D.
    const captureFace = async path => {
      await page.evaluate(async () => {
        let last = await new Promise(requestAnimationFrame), elapsed=0;
        while(elapsed < 400){
          const now=await new Promise(requestAnimationFrame);
          elapsed+=Math.min(50,now-last);
          last=now;
        }
      });
      await page.screenshot({path, quality:95});
    };
    const layout = async () => {
      const box = await page.locator("#panel").boundingBox();
      const { width, height } = page.viewportSize();
      assert.ok(box.y >= Math.min(100, height * 0.29), JSON.stringify(box));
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

    if(process.argv.includes("--valise")){
      await page.setViewportSize({width:360,height:203});
      await page.evaluate(()=>{
        localStorage.berteSave=JSON.stringify({step:7,pos:[18,.05,-15.2],coins:[1,3]});
      });
      await page.reload();
      await page.tap("#start");
      const orig=await read();
      await page.evaluate(()=>{
        const write=Storage.prototype.setItem;
        window.full=true;
        Storage.prototype.setItem=function(k,v){
          if(k==="berteSave" && window.full) throw Error("Quota");
          return write.call(this,k,v);
        };
      });
      await page.tap("#prompt");
      const check=async pattern=>{
        await layout();
        assert.match(await page.innerText("#panel p"),pattern);
        assert.match(await page.innerText("[role=alert]"),/non enregistré/);
        assert.deepEqual(await read(),orig);
      };
      await check(/PPT/);
      await key(15);
      const selected=()=>page.evaluate(()=>document.activeElement.innerText);
      assert.match(await selected(),/Retourner/);
      await key(0);await check(/chatons/);
      assert.match(await selected(),/Relire/);
      await key(0);await check(/PPT/);
      const session=await page.context().newCDPSession(page);
      const swipe=async cancel=>{
        for(const [type,touchPoints] of [
          ["touchStart",[{x:230,y:30}]],["touchMove",[{x:100,y:30}]],
          [cancel?"touchCancel":"touchEnd",[]]
        ]) await session.send("Input.dispatchTouchEvent",{type,touchPoints});
      };
      await swipe(true);await check(/PPT/);
      await swipe(false);await check(/chatons/);
      await page.evaluate(()=>{berteSleep();window.full=false;berteWake()});
      assert.equal(await page.locator("[role=alert]").count(),0);
      assert.equal((await read()).tag,"drawing");
      await page.reload();await page.tap("#start");
      assert.match(await page.innerText("#panel p"),/chatons/);
      assert.deepEqual((await read()).coins,[1,3]);
      assert.deepEqual(errors,[]);
      console.log("Valise, sélection conservée, balayage 3D et reprise après quota validés");
      return;
    }
    await page.evaluate(() => {
      localStorage.berteSave = JSON.stringify({ step: 2, pos: [-4, 1.6, 4] });
    });
    await page.reload();
    await page.tap("#start");
    await page.tap("#prompt");
    const before = await read();
    assert.equal(before.step, 2);
    for (const [width, height] of [
      [360, 203],
      [432, 243],
      [640, 360],
      [533, 300],
    ]) {
      await page.setViewportSize({ width, height });
      await layout();
      if (process.argv.includes("--galerie"))
        await page.screenshot({
          path: "/tmp/fil-" + width + ".jpg",
          quality: 95,
        });
    }
    assert.equal(before.enquiry,"thread");
    await tap("Comparer le fil");
    const detail=await read();
    assert.equal(detail.enquiry,"stitches");
    await page.reload();
    await page.tap("#start");
    assert.deepEqual(await read(),detail);
    await layout();
    assert.match(await page.innerText("#panel"), /mailles roses/);
    if (process.argv.includes("--galerie"))
      await page.screenshot({ path: "/tmp/mailles.jpg", quality: 95 });
    await key(0);
    assert.match(await page.innerText("#panel"), /Berte, tu es passée/);
    assert.deepEqual(await read(), {...before,enquiry:"deduction"});
    await tap("Voir Bernadette");
    assert.equal((await read()).enquiry,undefined);
    assert.equal((await read()).step, 3);
    await page.reload();
    await page.tap("#start");
    await page.locator("#hud").waitFor({ state: "visible" });
    assert.equal((await read()).step, 3);
    await page.evaluate(() => {
      localStorage.berteSave = JSON.stringify({ step: 7, pos: [18, 0.05, -15.2] });
    });
    await page.reload();
    await page.tap("#start");
    await page.tap("#prompt", { timeout: 7000 });
    const tag = await read();
    assert.equal(tag.step, 7);
    assert.equal(tag.tag, "code");
    const resumeTag = async (title, content) => {
      const checkpoint = await read();
      await page.reload();
      assert.equal(await page.innerText("#start small"), title);
      await page.tap("#start");
      assert.match(await page.innerText("#panel"), content);
      assert.deepEqual(await read(), checkpoint);
    };
    await resumeTag("Étiquette PPT", /PPT/);
    await key(1);
    assert.equal((await read()).tag, undefined);
    await page.tap("#prompt");

    for (const [width, height] of [[360,203],[432,243],[533,300],[800,360]]) {
      await page.setViewportSize({ width, height });
      await layout();
      assert.match(await page.innerText("#panel"), /PPT/);
      if (process.argv.includes("--galerie"))
        await captureFace("/tmp/ppt-" + width + ".jpg");
      await tap("Retourner l’étiquette");
      await layout();
      assert.match(await page.innerText("#panel"), /Deux chatons/);
      if (process.argv.includes("--galerie"))
        await captureFace("/tmp/tag-" + width + ".jpg");
      await key(1);
      assert.deepEqual(await read(), tag);
    }
    await tap("Retourner l’étiquette");
    await resumeTag("Dessin de Timéo", /Deux chatons/);
    const session = await page.context().newCDPSession(page);
    const send = (type, x, y) =>
      session.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: x == null ? [] : [{ x, y }],
      });
    const swipe = async (dx, dy = 0, abort = false) => {
      const rect = await page.locator(".clue p").boundingBox();
      const x = rect.x + rect.width / 2,
        y = rect.y + rect.height / 2;
      await send("touchStart", x, y);
      for (let i = 1; i <= 4; i++)
        await send("touchMove", x + (dx * i) / 4, y + (dy * i) / 4);
      await send(abort ? "touchCancel" : "touchEnd");
    };
    await swipe(96, 0, true);
    assert.equal((await read()).tag, "drawing");
    await swipe(96);
    assert.equal((await read()).tag, "code");
    await swipe(-96);
    assert.equal((await read()).tag, "drawing");
    await key(4);
    assert.equal((await read()).tag, "code");
    await key(5);
    assert.equal((await read()).tag, "drawing");
    await tap("Au téléphone !");
    assert.equal((await read()).tag, undefined);
    assert.equal((await read()).step, 8);
    assert.deepEqual(errors, []);
    console.log(
      "Fil et étiquette recto verso, quatre tailles par indice, étapes 3 et 8 validées",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
