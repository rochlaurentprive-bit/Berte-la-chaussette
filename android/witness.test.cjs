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
    const context = await browser.newContext({
      viewport: { width: 533, height: 300 },
      isMobile: true,
      hasTouch: true,
    });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const url = "https://appassets.androidplatform.net/index.html",
      body = require("fs").readFileSync(process.argv[2]);
    // Seule la page locale de la WebView est disponible pendant le direct.
    await context.route("**/*", (route) => {
      if (route.request().url() === url)
        return route.fulfill({ contentType: "text/html", body });
      errors.push("Requête externe inattendue");
      return route.abort();
    });
    await page.addInitScript(() => {
      window.drawCalls = 0;
      const gl = WebGL2RenderingContext.prototype;
      for (const method of ["drawElements","drawArrays"]) {
        const draw = gl[method];
        gl[method] = function(...args) {
          window.drawCalls++;
          return draw.apply(this,args);
        };
      }
    });
    await page.goto(url);
    await page.evaluate(() => {
      localStorage.berteSave = JSON.stringify({ step:1, pos:[-18,.05,-15.45], coins:[2] });
    });
    const tap = name => page.getByRole("button",{name,exact:true}).tap();
    const key = i => page.evaluate(i=>{berteKey(i,true,6);berteKey(i,false,6)},i);
    const read = () => page.evaluate(()=>JSON.parse(localStorage.berteSave));
    await page.reload();
    await page.tap("#start");
    if(process.argv.includes("--panne")){
      await page.setViewportSize({width:360,height:203});
      const initial=await read();
      await page.evaluate(()=>{
        const write=Storage.prototype.setItem;
        window.full=true;
        Storage.prototype.setItem=function(k,v){
          if(k==="berteSave" && window.full) throw Error("Quota");
          return write.call(this,k,v);
        };
      });
      const session=await page.context().newCDPSession(page);
      const swipe=async(dx,cancel=false)=>{
        for(const [type,touchPoints] of [
          ["touchStart",[{x:180,y:28}]],["touchMove",[{x:180+dx,y:28}]],
          [cancel?"touchCancel":"touchEnd",[]]
        ]) await session.send("Input.dispatchTouchEvent",{type,touchPoints});
        await page.evaluate(()=>new Promise(requestAnimationFrame));
      };

      const inspect=async(text)=>{
        assert.match(await page.innerText("#panel p"),text);
        assert.match(await page.innerText("[role=alert]"),/non enregistré/);
        assert.deepEqual(await read(),initial);
        const box=await page.locator("#panel").boundingBox();
        assert.ok(box.y>=45,"Espace 3D "+text+" "+box.y);
        for(const button of await page.locator("#panel button").all()){
          const b=await button.boundingBox();
          assert.ok(b.height>=48&&b.y+b.height<=203,JSON.stringify(b));
        }
      };
      await page.tap("#prompt");
      await swipe(-110,true);await key(4);await inspect(/irremplaçable/);
      await swipe(-110);await inspect(/face de chaussure/);
      await key(5);await inspect(/MICHELINE/);
      await swipe(110);await inspect(/face de chaussure/);
      await key(5);await swipe(-110);await swipe(-110);await key(5);
      await inspect(/QUOI, ALBERT/);
      await tap("Voir le fil");await key(5);await inspect(/mailles roses/);
      await tap("Une");await inspect(/blanche/);
      await tap("Deux");await inspect(/couture/);
      await key(0);await inspect(/./);
      await page.evaluate(()=>{berteSleep();window.full=false;berteWake()});
      assert.equal((await read()).witness,"clue");
      assert.equal(await page.locator("[role=alert]").count(),0);
      assert.deepEqual(errors,[]);
      // Une nouvelle page ne conserve aucun état JS du plateau.
      const finalState=await read();
      await page.close();
      const reopened=await context.newPage();
      reopened.on("pageerror",e=>errors.push(e.message));
      await reopened.goto(url);
      await reopened.tap("#start");
      assert.match(await reopened.innerText("#panel"),/Chercher le fil/);
      assert.deepEqual(await reopened.evaluate(()=>JSON.parse(localStorage.berteSave)),finalState);
      assert.deepEqual(errors,[]);
      console.log("Huit étapes sous quota, geste annulé, L1/R1 et réouverture du témoin validés");
      return;
    }
    await page.tap("#prompt");
    for (const [part, text] of [
      ["intro", /irremplaçable/], ["tease", /face de chaussure/],
      ["albert", /MICHELINE/], ["reply", /QUOI, ALBERT/],
      ["thread", /mailles roses/], ["again", /dernière est blanche/],
      ["match", /couture de maman/], ["clue", /élastique rose/],
    ]) {
      const before = await read();
      assert.equal(before.witness,part);
      await page.reload();
      assert.match(await page.innerText("#start small"),/témoin/i);
      await page.tap("#start");
      assert.match(await page.innerText("#panel"),text);
      assert.deepEqual(await read(),before);
      for(const [width,height] of [[360,203],[533,300]]){
        await page.setViewportSize({width,height});
        assert.ok(await page.locator("#panel").evaluate(panel=>
          panel.getBoundingClientRect().top>=60 &&
          panel.scrollHeight<=panel.clientHeight+1 &&
          [...panel.querySelectorAll("button")].every(button=>{
            const b=button.getBoundingClientRect();
            return b.height>=48 && b.left>=0 && b.right<=innerWidth && b.bottom<=innerHeight;
          })
        ),"Cadrage "+part+" "+width);
      }
      if(part==="thread" || part==="reply") {
        if(part==="thread") assert.match(await page.getAttribute("#panel p","aria-description"),/boucle rose/);
        await page.emulateMedia({reducedMotion:"reduce"});
        const idle = await page.evaluate(async()=>{
          const frame=()=>new Promise(requestAnimationFrame);
          for(let n=0;n<5;n++) await frame();
          const start=window.drawCalls;
          for(let n=0;n<4;n++) await frame();
          if(!start || window.drawCalls!==start) return false;
          window.dispatchEvent(new Event("resize"));
          await frame();await frame();
          return window.drawCalls>start;
        });
        assert.ok(idle,"Repos du rendu et redimensionnement "+part);
      }
      if(process.argv.includes("--galerie"))
        await page.screenshot({path:"/tmp/berte-temoin-"+part+".jpg",quality:96});
      if(part==="thread" || part==="reply")
        await page.emulateMedia({reducedMotion:"no-preference"});
      if(part==="intro") await tap("Prends pas la grosse tête !");
      else if(part==="reply") await tap("Voir le fil");
      else if(part==="thread") await key(0);
      else if(part==="again") await tap("Deux");
      else await key(0);
    }
    const after=await read();
    assert.equal(after.step,2);
    assert.equal(after.witness,undefined);
    assert.deepEqual(after.coins,[2]);
    await page.tap("#book");
    await tap("Mes indices · 2");
    await tap("Revoir le témoin");
    await tap("Tu as vu ma sœur ?");
    await tap("Retour aux indices");
    assert.equal(await page.innerText("h2"),"Le témoin");
    assert.deepEqual(await read(),after);
    assert.deepEqual(errors,[]);
    console.log("Témoin, huit reprises et relecture validés");
  } finally {
    await browser.close();
  }
})().catch(e=>{console.error(e);process.exitCode=1});
