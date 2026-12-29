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
    // Seule la page locale de la WebView est disponible pendant l’appel.
    await page.route("**/*", (route) => {
      if (route.request().url() === url)
        return route.fulfill({ contentType: "text/html", body });
      errors.push("Requête externe inattendue");
      return route.abort();
    });
    await page.goto(url);

    await page.evaluate(() => {
      localStorage.berteSave = JSON.stringify({
        step: 8,
        pos: [18, 0.05, 19.6],
        coins: [0, 1],
        won: [0],
        timi: true,
      });
    });
    const read = () => page.evaluate(() => JSON.parse(localStorage.berteSave));
    const tap = (name) => page.getByRole("button", { name, exact: true }).tap();
    const resume = async (part, title) => {
      await page.evaluate(() => berteSleep());
      const saved = await read();
      assert.equal(saved.step, 8);
      assert.equal(saved.call, part);
      if (part === "reveal") {
        // Un combat ancien et distant ne doit pas remplacer la révélation de Gérard.
        await page.evaluate(save => {
          localStorage.berteSave=JSON.stringify({...save,fight:{id:2,hearts:1,hp:3,phase:1}});
        },saved);
      }
      if (part === "reaction") assert.equal(saved.fight,undefined);
      await page.reload();
      const line={question:1,describe:2,reveal:3,reaction:4,albert:5};
      assert.equal(await page.innerText("#start small"),"Appel à Gérard · "+line[part]+"/5");
      await page.tap("#start");
      assert.equal(await page.innerText("h2"), title);
      assert.equal((await read()).call, part);
    };
    await page.reload();
    await page.tap("#start");
    await page.tap("#prompt");
    const key = i=>page.evaluate(i=>{berteKey(i,true,6);berteKey(i,false,6)},i);
    const session=await page.context().newCDPSession(page);
    const swipe=async(dx,cancel=false)=>{
      for(const [type,touchPoints] of [
        ["touchStart",[{x:180,y:28}]],["touchMove",[{x:180+dx,y:28}]],
        [cancel?"touchCancel":"touchEnd",[]]
      ]) await session.send("Input.dispatchTouchEvent",{type,touchPoints});
      await page.evaluate(()=>new Promise(requestAnimationFrame));
    };
    if(process.argv.includes("--panne")){
      await page.setViewportSize({width:360,height:203});
      await page.emulateMedia({reducedMotion:"reduce"});
      const initial=await read();
      await swipe(-100,true);
      await key(4);
      assert.deepEqual(await read(),initial);
      await page.evaluate(()=>{
        const write=Storage.prototype.setItem;
        window.outage=true;
        Storage.prototype.setItem=function(k,v){
          if(k==="berteSave"&&window.outage)throw Error("Quota");
          return write.call(this,k,v);
        };
      });
      for(const [part,go] of [
        ["describe",()=>swipe(-100)],["question",()=>key(4)],
        ["describe",()=>key(5)],["reveal",()=>swipe(-100)],
        ["reaction",()=>key(5)],["albert",()=>swipe(-100)]
      ]){
        const before=await read();
        await page.evaluate(()=>{window.outage=true});
        await go();
        assert.deepEqual(await read(),before);
        const warning=page.locator("[data-pending-progress]");
        assert.match(await warning.innerText(),/non enregistré/);
        const panel=await page.locator("#panel").boundingBox();
        assert.ok(panel.y>=45,part+" "+JSON.stringify(panel));
        for(const b of await page.locator("#panel button").all()){
          const box=await b.boundingBox();
          assert.ok(box.height>=48&&box.y+box.height<=203&&box.x>=0&&box.x+box.width<=360,part+" "+JSON.stringify(box));
        }
        await page.evaluate(()=>{berteSleep();window.outage=false;berteWake()});
        assert.equal(await warning.count(),0);
        assert.equal((await read()).call,part);
      }
      const end=await read();
      await swipe(-100);await key(5);
      assert.equal(end.step,8);
      assert.deepEqual(await read(),end);
      await swipe(100);
      assert.equal((await read()).call,"reaction");
      assert.deepEqual(errors,[]);
      console.log("Appel, six interruptions, gestes annulés et limites de navigation validés");
      return;
    }
    await page.setViewportSize({ width: 432, height: 243 });
    await tap("Préciser le motif");
    await resume("describe", "Marie-Jeanne-Marguerite");
    assert.match(await page.innerText("#panel"), /chatons/);
    await tap("Écouter Gérard");
    await resume("reveal", "Gérard");
    assert.match(await page.innerText("#panel"), /Tahiti/);
    const press = () =>
      page.evaluate(() => {
        berteKey(0, true, 3);
        berteKey(0, false, 3);
      });
    await press();
    await resume("reaction", "Micheline");
    await page.setViewportSize({width:360,height:203});
    const fits = async () => {
      const space = await page.locator("#panel").boundingBox();
      assert.ok(space.y >= 60, JSON.stringify(space));
      for (const b of await page.locator("#panel button").all()) {
        const box = await b.boundingBox();
        assert.ok(box.height>=48 && box.y+box.height<=203 && box.x>=0 && box.x+box.width<=360);
      }
    };
    await fits();
    await tap("Écouter Albert");
    await fits();
    await resume("albert", "Albert");
    assert.match(await page.innerText("#panel"), /en sécurité avec Gérard/);
    await fits();
    if (process.argv.includes("--galerie"))
      await page.screenshot({path:"/tmp/berte-albert-petit.jpg",quality:95});
    if (process.argv.includes("--galerie")) {
      await page.setViewportSize({ width: 800, height: 420 });
      await page.screenshot({path:"/tmp/berte-albert-appel.jpg",quality:95});
    }
    await press();
    const end = await read();
    assert.equal(end.call, undefined);
    assert.equal(end.step, 9);
    assert.equal(end.timi, true);
    assert.deepEqual(end.coins, [0, 1]);
    assert.deepEqual(end.pos, [0, 0.05, 20]);
    await page.tap("#book");
    await tap("Mes indices · 9");
    const before = await read();
    await tap("Revoir l’appel");
    await key(5);await key(5);
    assert.equal(await page.innerText("h2"),"Gérard");
    await key(4);await key(4);
    assert.deepEqual(await read(),before);
    await tap("Préciser le motif");
    await tap("Écouter Gérard");
    await tap("Retour au placard");
    await tap("Écouter Albert");
    assert.equal(await page.innerText("h2"), "Albert");
    await tap("Retour aux indices");
    assert.equal(await page.innerText("h2"), "Le coup de téléphone");
    assert.deepEqual(await read(), before);
    assert.deepEqual(errors, []);
    console.log(
      "Appel hors ligne, 4 reprises, arrivée à Tahiti et relecture sans modification validés",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
