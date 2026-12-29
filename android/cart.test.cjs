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
    // Seule la page locale de la WebView est disponible pendant le souvenir du caddie.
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
    async function resume(){
      await page.reload();
      await page.tap("#start");
    }
    const capture=async name=>{
      if(!process.argv.includes("--galerie"))return;
      await page.setViewportSize({width:900,height:506});
      await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
      await page.screenshot({path:"/tmp/Berte-"+name+".jpg",quality:95});
    };
    async function layout(){
      for(const [width,height] of [[320,200],[360,203],[360,640],[533,300]]){
        await page.setViewportSize({width,height});
        const metrics=await page.locator("#panel").evaluate(el=>({
          top:el.getBoundingClientRect().top,
          overflow:Math.max(el.scrollHeight-el.clientHeight,el.scrollWidth-el.clientWidth),
          fits:[...el.querySelectorAll("button")].every(b=>b.offsetHeight>=48&&b.scrollWidth<=b.clientWidth+1)
        }));
        assert.ok(metrics.top>=Math.min(54,height*.25)&&metrics.overflow<=1&&metrics.fits,
          JSON.stringify({width,height,metrics,title:await page.innerText("#panel")}));
      }
    }
    await page.evaluate(()=>{
      localStorage.berteSave=JSON.stringify({step:0,pos:[0,.05,15.6],coins:[2]});
      localStorage.berteOptions=JSON.stringify({reduceMotion:true});
    });
    await resume();
    await page.tap("#prompt");
    assert.equal((await read()).enquiry,"albert");
    await tap("Je soupçonne Bernadette");
    assert.equal((await read()).enquiry,"suspicion");
    await tap("Le caddie ?");
    await capture("caddie");
    await layout();
    const memory=await read();
    assert.equal(memory.enquiry,"cart");
    await page.evaluate(()=>berteSleep());
    await resume();
    assert.match(await page.innerText("#panel"),/ceinture/);
    assert.deepEqual(await read(),memory);
    await page.evaluate(()=>{
      const write=Storage.prototype.setItem;
      window.allowSave=()=>{Storage.prototype.setItem=write};
      Storage.prototype.setItem=function(k,v){
        if(k==="berteSave")throw Error("Quota");
        write.call(this,k,v);
      };
    });
    await key(5);
    assert.match(await page.innerText("[role=alert]"),/non enregistré/);
    assert.deepEqual(await read(),memory);
    await layout();
    await page.evaluate(()=>{berteSleep();allowSave();berteWake()});
    assert.equal(await page.locator("[role=alert]").count(),0);
    assert.equal((await read()).enquiry,"belt");
    await capture("sauvetage");
    await layout();
    await tap("Revoir");
    await tap("Berte ?");
    await resume();
    assert.match(await page.innerText("#panel"),/repêché/);
    await key(0);
    assert.equal((await read()).enquiry,"witness");
    await key(0);
    assert.equal((await read()).step,1);
    assert.equal((await read()).enquiry,undefined);
    await page.tap("#book");
    await tap("Mes indices · 1");
    const before=await read();
    await tap("Le caddie");
    const session=await page.context().newCDPSession(page);
    async function swipe(dx,cancel=false){
      const send=(type,x)=>session.send("Input.dispatchTouchEvent",{
        type,touchPoints:x==null?[]:[{x,y:42}]
      });
      await send("touchStart",250);
      await send("touchMove",250+dx);
      await send(cancel?"touchCancel":"touchEnd");
    }
    await swipe(-95,true);
    await swipe(-29);
    assert.match(await page.innerText("#panel"),/ceinture/);
    await swipe(-95);
    assert.match(await page.innerText("#panel"),/repêché/);
    await swipe(95);
    assert.match(await page.innerText("#panel"),/ceinture/);
    await key(5);
    await key(4);
    await key(5);
    await tap("Retour aux indices");
    assert.match(await page.innerText("h2"),/Albert/);
    assert.deepEqual(await read(),before);
    assert.deepEqual(errors,[]);
    console.log("Caddie, reprise des deux plans, relecture et quatre formats validés");
  } finally {
    await browser.close();
  }
})().catch(e=>{console.error(e);process.exitCode=1});
