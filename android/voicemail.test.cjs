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
    // Seule la page locale de la WebView est disponible pendant la consultation du répondeur.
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
    await page.setViewportSize({width:360,height:203});
    await page.emulateMedia({reducedMotion:"reduce"});
    await page.evaluate(()=>{
      localStorage.berteSave=JSON.stringify({step:12,coins:[],costume:0,power:0,side:false,won:[0],pos:[18,.05,19.65],gift:"lunettes",
        visit:{mission:8,line:0}});
    });
    await page.reload();
    await page.tap("#start");
    const session=await page.context().newCDPSession(page);
    const touch=(type,x)=>session.send("Input.dispatchTouchEvent",{
      type,touchPoints:x==null?[]:[{x,y:32}]
    });
    const swipe=async (dx,abort=false)=>{
      await touch("touchStart",180);
      await touch("touchMove",180+dx);
      await touch(abort?"touchCancel":"touchEnd");
      await page.evaluate(()=>new Promise(requestAnimationFrame));
    };
    const original=await read();
    await swipe(-90,true);
    await swipe(-30);
    await swipe(90);
    assert.deepEqual(await read(),original);
    await swipe(-90);
    assert.equal((await read()).visit.line,1);
    await swipe(90);
    assert.deepEqual(await read(),original);
    await page.evaluate(()=>{
      const write=Storage.prototype.setItem;
      window.releaseQuota=()=>Storage.prototype.setItem=write;
      Storage.prototype.setItem=function(k,v){
        if(k==="berteSave")throw new DOMException("quota","QuotaExceededError");
        return write.call(this,k,v);
      };
    });
    await tap("Écouter Timéo");
    assert.equal((await voice()).pitch, 1.19);
    assert.match((await voice()).text, /valise/);
    await page.locator("[data-pending-progress]").waitFor();
    await layout();
    await swipe(-90);
    assert.match(await page.innerText("#panel"),/cloche-pied/);
    assert.deepEqual(await read(),original);
    await layout();
    await page.evaluate(()=>{berteSleep(); releaseQuota(); berteWake()});
    assert.equal(await page.locator("[data-pending-progress]").count(),0);
    const saved=await read();
    assert.deepEqual(saved.visit,{mission:8,line:1,timeo:true});
    await page.reload();
    await page.tap("#start");
    assert.match(await page.innerText("#panel"),/cloche-pied/);
    assert.equal((await voice()).pitch, 1.19);
    await key(5);
    assert.equal((await voice()).pitch, 1.25);
    await swipe(-90);
    assert.equal((await voice()).pitch, 1.14);
    await swipe(-90);
    assert.equal((await read()).visit.line,3);
    await swipe(90);
    assert.equal((await read()).visit.line,2);
    await key(4);
    assert.deepEqual(await read(),saved);
    // En visite dans le placard, les deux boutons doivent laisser les visages visibles,
    // y compris pour les longues répliques et les quatre lignes bonus de Téléplacard.
    for (const [mission,x,z,count] of [[0,-3.8,14,6],[3,-18,1,4],[6,0,-17,7]]) {
      await page.evaluate(({mission,x,z})=>{
        localStorage.berteSave=JSON.stringify({step:12,pos:[x,.05,z],gift:"lunettes",
          bestRings:12,visit:{mission,line:0}});
      },{mission,x,z});
      await page.reload();
      await page.tap("#start");
      await layout();
      await swipe(-90);
      assert.deepEqual((await read()).visit,{mission,line:1});
      await tap("Précédent");
      assert.deepEqual((await read()).visit,{mission,line:0});
      for (let line=1;line<count;line++) {
        await tap("Suite · "+line+"/"+count+" ›");
        assert.deepEqual((await read()).visit,{mission,line});
        await layout();
      }
      await key(13);
      assert.equal(await page.evaluate(()=>document.activeElement.innerText),"Terminer");
      await key(13);
      assert.equal(await page.evaluate(()=>document.activeElement.innerText),"Précédent");
      await key(0);
      assert.equal((await read()).visit.line,count-2);
      await key(5);
      await tap("Terminer");
      assert.equal((await read()).visit,undefined);
    }
    assert.deepEqual(errors,[]);
    console.log("Répondeur, balayage 3D, quota et reprise en mouvement réduit validés");
  } finally {
    await browser.close();
  }
})().catch(e=>{console.error(e);process.exitCode=1});
