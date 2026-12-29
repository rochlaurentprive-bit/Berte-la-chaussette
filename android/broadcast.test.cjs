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
    // Seule la page locale de la WebView est disponible pendant le direct.
    await page.route("**/*", (route) => {
      if (route.request().url() === url)
        return route.fulfill({ contentType: "text/html", body });
      errors.push("Requête externe inattendue");
      return route.abort();
    });
    await page.goto(url);
    await page.evaluate(() => {
      localStorage.berteSave = JSON.stringify({ step:6, pos:[0,.05,-15.5], coins:[1,3] });
    });
    const tap = name => page.getByRole("button",{name,exact:true}).tap();
    const key = i => page.evaluate(i=>{berteKey(i,true,6);berteKey(i,false,6)},i);
    const read = () => page.evaluate(()=>JSON.parse(localStorage.berteSave));
    const start = async () => {
      await page.reload();
      await page.tap("#start");
    };
    const resume = async (part, text) => {
      const saved=await read();
      assert.equal(saved.broadcast,part);
      await page.reload();
      const cue={question:"Preuve",lavender:"Réessayer",kitten:"Chaton",suitcase:"Valise"};
      assert.equal(await page.innerText("#start small"),"Téléplacard · "+cue[part]);
      await page.tap("#start");
      assert.match(await page.innerText("#panel"),text);
      assert.deepEqual(await read(),saved);
    };
    await start();
    if (process.argv.includes("--preuves")) {
      await page.setViewportSize({width:360,height:203});
      await page.emulateMedia({reducedMotion:"reduce"});
      const before=await read();
      await page.evaluate(()=>{
        const write=Storage.prototype.setItem;
        window.full=true;
        Storage.prototype.setItem=function(k,v){
          if(k==="berteSave" && window.full) throw Error("Quota");
          return write.call(this,k,v);
        };
      });
      await page.tap("#prompt");
      const ready=()=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
      const warning=async()=>{
        await ready();
        const top=(await page.locator("#panel").boundingBox()).y;
        assert.ok(top>=45,"Hauteur disponible "+top);
        assert.match(await page.innerText("[role=alert]"),/non enregistré/);
        for(const button of await page.locator("#panel button").all()){
          const b=await button.boundingBox();
          assert.ok(b.height>=48&&b.y+b.height<=203,JSON.stringify(b));
        }
        return top;
      };
      const top=await warning();
      const x=180-top*.4,y=top*.52;
      const session=await page.context().newCDPSession(page);
      const touch=(type,...touchPoints)=>session.send("Input.dispatchTouchEvent",{type,touchPoints});
      await touch("touchStart",{x,y});await touch("touchCancel");
      await touch("touchStart",{x,y});
      await touch("touchMove",{x:360-x,y});await touch("touchEnd");
      assert.match(await page.innerText("#panel"),/innocente/);
      await key(15);
      assert.match(await page.evaluate(()=>document.activeElement.innerText),/chaton/);
      await key(13);
      assert.match(await page.evaluate(()=>document.activeElement.innerText),/indices/);
      await key(14);
      assert.match(await page.evaluate(()=>document.activeElement.innerText),/lavande/);
      await page.touchscreen.tap(x,y);
      assert.match(await page.innerText("#panel"),/preuve/);
      await warning();
      await key(0);
      const again=await warning();
      await page.touchscreen.tap(180+again*.4,again*.52);
      assert.match(await page.innerText("#panel"),/brodé/);
      await warning();
      assert.deepEqual(await read(),before);
      await page.evaluate(()=>{berteSleep();window.full=false;berteWake()});
      assert.equal((await read()).broadcast,"kitten");
      assert.equal(await page.locator("[role=alert]").count(),0);
      await page.evaluate(()=>{window.full=true});
      await key(0);
      await warning();
      await page.evaluate(()=>{berteSleep();window.full=false;berteWake()});
      assert.equal((await read()).broadcast,"suitcase");
      assert.deepEqual(errors,[]);
      console.log("Deux broderies, geste annulé, manette et sauvegarde du direct validés");
      return;
    }
    await page.tap("#prompt");
    await resume("question",/innocente/);
    for(const [width,height] of [[360,203],[432,243],[533,300],[800,380]]){
      await page.setViewportSize({width,height});
      assert.ok(await page.locator("#panel").evaluate(panel=>{
        const box=panel.getBoundingClientRect();
        return box.top>=60 && panel.scrollHeight<=panel.clientHeight+1 &&
          [...panel.querySelectorAll("button")].every(button=>{
            const b=button.getBoundingClientRect();
            return b.height>=48 && b.left>=0 && b.right<=innerWidth && b.bottom<=innerHeight;
          });
      }),"Cadrage "+width);
      if(process.argv.includes("--galerie"))
        await page.screenshot({path:"/tmp/berte-direct-"+width+".jpg",quality:96});
    }
    if(process.argv.includes("--galerie")){
      await key(15);
      await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
      await page.screenshot({path:"/tmp/berte-direct-pad.jpg",quality:96});
    }
    await key(1);
    assert.equal((await read()).broadcast,undefined);
    await page.tap("#prompt");
    await tap("L’odeur de lavande");
    await resume("lavender",/lavande/);
    await key(0);
    await tap("Relire mes indices");
    await tap("Revoir le chaton");
    await tap("Retour aux indices");
    await key(1);
    await tap("Le chaton à la sortie");
    await resume("kitten",/brodé/);
    await key(0);
    await resume("suitcase",/valise jaune/);
    await tap("Au jardin !");
    const saved=await read();
    assert.equal(saved.step,7);
    assert.equal(saved.broadcast,undefined);
    assert.deepEqual(saved.coins,[1,3]);
    await page.tap("#book");
    await tap("Mes indices · 7");
    await tap("Revoir le direct");
    await tap("Le chaton à la sortie");
    await key(0);
    await tap("Retour aux indices");
    assert.match(await page.innerText("h2"),/Le départ/);
    assert.deepEqual(await read(),saved);
    assert.deepEqual(errors,[]);
    console.log("Direct, quatre reprises, carnet et relecture validés");
  } finally {
    await browser.close();
  }
})().catch(e=>{console.error(e);process.exitCode=1});
