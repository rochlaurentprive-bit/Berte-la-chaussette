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
      localStorage.berteSave = JSON.stringify({
        step:12, pos:[-18,.05,-15.45], coins:[2], gift:"lunettes",
        pin:7, won:[0,1,2,3,4], side:true,
      });
    });
    const tap = name => page.getByRole("button",{name,exact:true}).tap();
    const key = i => page.evaluate(i=>{berteKey(i,true,6);berteKey(i,false,6)},i);
    const read = () => page.evaluate(()=>JSON.parse(localStorage.berteSave));
    async function meet() {
      await page.reload();
      await page.tap("#start");
      await page.tap("#prompt");
      await key(0);
    }
    async function checkPanel() {
      for(const [width,height] of [[360,203],[533,300]]) {
        await page.setViewportSize({width,height});
        const bounds = await page.locator("#panel").evaluate(panel =>
          [panel.scrollHeight-panel.clientHeight, panel.getBoundingClientRect().top,
           ...[...panel.querySelectorAll("button")].map(b=>b.getBoundingClientRect().height)]);
        assert.ok(bounds[0]<=1 && bounds[1]>=50 && bounds.slice(2).every(h=>h>=48),
          (await page.innerText("#panel")) + JSON.stringify(bounds));
      }
    }
    await meet();
    await checkPanel();
    await tap("Signer");
    await checkPanel();
    await tap("Un chaton");
    await checkPanel();
    assert.equal((await read()).signature,undefined);
    const preview=await read();
    assert.deepEqual(preview.visit,{mission:1,line:1,draft:"chaton"});
    await page.evaluate(()=>berteSleep());
    await page.reload();
    assert.match(await page.innerText("body"),/Écusson du témoin/);
    await page.tap("#start");
    assert.match(await page.innerText("#panel"),/orteils/);
    assert.deepEqual(await read(),preview);
    if(process.argv.includes("--galerie")) {
      await page.setViewportSize({width:960,height:540});
      await page.screenshot({path:"/tmp/berte-ecusson.jpg",quality:96});
    }
    await key(0);
    assert.equal((await read()).signature,"chaton");
    assert.match(await page.innerText("#panel"), /ronronne/);
    assert.equal((await read()).visit,undefined);
    await meet();
    assert.match(await page.innerText("#panel"), /Miaou/);
    await tap("Changer l’écusson");
    await tap("Une fleur");
    await key(1);
    await key(1);
    assert.equal((await read()).signature,"chaton");
    assert.equal((await read()).visit,undefined);
    await page.tap("#prompt");
    assert.match(await page.innerText("#panel"), /témoin|chaton/);
    await key(0);
    await key(0);
    await key(13);
    await key(0);
    await key(0);
    assert.match(await page.innerText("#panel"), /mouches/);
    const result=await read();
    assert.equal(result.signature,"fleur");
    assert.equal(result.gift,"lunettes");
    assert.equal(result.pin,7);
    assert.deepEqual(result.coins,[2]);
    assert.deepEqual(errors,[]);
    console.log("Écussons du témoin, choix, annulation et reprise validés");
  } finally {
    await browser.close();
  }
})().catch(e=>{console.error(e);process.exitCode=1});
