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
    // Seule la page locale de la WebView est disponible pendant la programmation du lavage.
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
          step: 5,
          pos: [-18, 0.05, 1],
          timi: true,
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
    async function layout() {
      for(const [width,height] of [[320,200],[360,203],[360,640],[800,360],[533,300]]){
        await page.setViewportSize({width,height});
        const metrics=await page.locator("#panel").evaluate(el=>{
          const rect=el.getBoundingClientRect();
          return {space:innerWidth>innerHeight ? rect.left : rect.top,
            overflow:Math.max(el.scrollHeight-el.clientHeight,el.scrollWidth-el.clientWidth),
            fits:[...el.querySelectorAll("button")].every(b=>b.offsetHeight>=48 && b.clientWidth>=b.scrollWidth-1)};
        });
        assert.ok(metrics.space>=110 && metrics.overflow<=1 && metrics.fits,JSON.stringify({width,height,metrics}));
        if(process.argv.includes("--galerie") && (width===800 || height===640 || width===320)){
          await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
          await page.screenshot({path:"/tmp/Berte-lavage-"+width+"-"+await page.locator(".done").count()+".jpg",quality:96});
        }
      }
    }
    await start();
    await page.tap("#prompt");
    assert.equal((await read()).washMode,"start");
    await start();
    assert.equal(await page.locator(".washSteps .done").count(),0);
    await layout();
    await page.getByRole("button",{name:"Essorage"}).focus();
    await key(13);
    assert.equal(await page.evaluate(()=>document.activeElement.textContent),"Rinçage");
    await key(15);
    assert.equal(await page.evaluate(()=>document.activeElement.textContent),"Retour");
    await page.evaluate(() => {
      const write = Storage.prototype.setItem;
      window.allowSave = () => { Storage.prototype.setItem = write; };
      Storage.prototype.setItem = function (key, value) {
        if (key === "berteSave") throw Error("Quota");
        write.call(this, key, value);
      };
    });
    await tap("Lavage");
    assert.match(await page.innerText("[role=alert]"), /non enregistré/);
    await page.evaluate(() => {
      berteSleep();
      allowSave();
      berteWake();
    });
    assert.equal(await page.locator("[role=alert]").count(), 0);
    assert.equal((await read()).program, 1);
    await tap("Essorage");
    await key(0);
    assert.equal(await page.locator(".washSteps .done").count(), 1);
    await tap("Retour");
    assert.equal((await read()).washMode,"away");
    await start();
    assert.ok(await page.locator("#hud").isVisible());
    await page.tap("#prompt");
    assert.equal((await read()).washMode,undefined);
    await start();
    assert.equal(await page.locator(".washSteps .done").count(), 1);
    await layout();
    // La goutte est en bas à droite après le lavage.
    await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
    const area=await page.locator("#panel").boundingBox();
    await page.touchscreen.tap(area.x*.647,150+area.x*.084);
    assert.equal((await read()).program,2);
    await start();
    assert.equal(await page.locator(".washSteps .done").count(), 2);
    assert.equal((await read()).program, 2);
    if (process.argv.includes("--galerie"))
      await page.screenshot({ path: "/tmp/berte-lavage.jpg", quality: 95 });
    await key(0);
    assert.equal((await read()).program, 3);
    await start();
    const lane=()=>page.locator("#panel [aria-pressed=true]").getAttribute("data-start-lane");
    assert.equal(await lane(),"0");
    await page.setViewportSize({width:320,height:200});
    assert.ok(await page.locator(".launch").evaluate(el=>el.scrollHeight<=el.clientHeight+1 &&
      [...el.querySelectorAll("button")].every(b=>b.offsetHeight>=48&&b.scrollWidth<=b.clientWidth+1)));
    await page.evaluate(()=>{
      const write=Storage.prototype.setItem;
      window.allowSave=()=>{Storage.prototype.setItem=write};
      Storage.prototype.setItem=function(k,v){
        if(k==="berteSave")throw Error("Quota");
        write.call(this,k,v);
      };
    });
    await tap("Gauche");
    assert.match(await page.innerText("[role=alert]"),/Départ non enregistré/);
    assert.equal((await read()).startLane,undefined);
    assert.ok(await page.locator(".launch").evaluate(el=>el.scrollHeight<=el.clientHeight+1));
    await page.evaluate(()=>{berteSleep();allowSave();berteWake()});
    assert.equal(await page.locator("[role=alert]").count(),0);
    assert.equal((await read()).startLane,-1);
    assert.equal(await lane(),"-1");
    await key(15);
    assert.equal(await lane(),"0");
    await key(5);
    await key(15);
    assert.equal(await lane(),"1");
    assert.equal((await read()).startLane,1);
    await page.setViewportSize({width:533,height:300});
    await start();
    assert.equal(await lane(),"1");
    if(process.argv.includes("--galerie"))
      await page.screenshot({path:"/tmp/Berte-depart.jpg",quality:96});
    for(const method of ["back","tap","pad"]){
      if(method==="back")await page.evaluate(()=>berteBack());
      if(method==="tap")await tap("Plus tard");
      if(method==="pad"){
        await page.locator(".launch button").first().focus();
        await key(13);
        assert.equal(await page.evaluate(()=>document.activeElement.textContent),"Plus tard");
        await key(0);
      }
      assert.equal((await read()).washMode,"away");
      assert.equal((await read()).spin,undefined);
      if(method==="back")await start();
      await page.tap("#prompt");
      assert.equal(await lane(),"1");
      assert.equal((await read()).washMode,undefined);
    }
    await tap("Centre");
    await page.tap('[data-start-lane="1"]');
    await key(0);
    const saved = await read();
    assert.equal(saved.program, undefined);
    assert.equal(saved.startLane,undefined);
    assert.equal(saved.spin.passed, 0);
    assert.equal(saved.spin.x,2);
    assert.equal(saved.timi, true);
    await page.waitForFunction(()=>document.getElementById("quest").textContent.includes("Anneau"));
    if(process.argv.includes("--galerie"))
      await page.screenshot({path:"/tmp/Berte-premier-anneau.jpg",quality:96});
    assert.deepEqual(errors, []);
    console.log(
      "Trois programmes, erreur, retour, reprises et entrée dans le tambour validés",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
