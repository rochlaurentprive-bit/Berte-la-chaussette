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
