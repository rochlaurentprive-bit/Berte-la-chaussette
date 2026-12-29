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
    // Seule la page locale de la WebView est disponible pendant l’inspection.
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
          step: 3,
          pos: [-18, 0.05, 2.6],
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
    await start();
    await page.tap("#prompt");
    const picture = async (name) => {
      if (!process.argv.includes("--galerie")) return;
      await page.setViewportSize({width:900,height:506});
      await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
      await page.screenshot({path:"/tmp/berte-"+name+".jpg",quality:95});
    };
    const check = async (id) => {
      const state = await read();
      assert.equal(state.pocket,id);
      assert.equal(state.step,3);
      assert.deepEqual(state.pos,[-18,.05,2.6]);
      assert.deepEqual(errors,[]);
      const fit=await page.locator("#panel").evaluate(p=>p.getBoundingClientRect().top>90 &&
        p.scrollWidth<=p.clientWidth && Array.from(p.querySelectorAll("button")).every(b=>b.clientHeight>=44));
      assert.ok(fit,"Place au-dessus du dialogue");
    };
    await tap("Inspecter le hublot");
    await check(0);
    const screen = await page.context().newCDPSession(page);
    const swipe = async (direction,cancel=false)=>{
      await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
      const h=(await page.locator("#panel").boundingBox()).y;
      const cx=page.viewportSize().width/2;
      const send=(type,touchPoints)=>screen.send("Input.dispatchTouchEvent",{type,touchPoints});
      await send("touchStart",[{x:cx,y:h*.2}]);
      await send("touchMove",[{x:cx+direction*h*.3,y:h*.43}]);
      await send(cancel?"touchCancel":"touchEnd",[]);
    };
    await swipe(-1,true);
    await check(0);
    await swipe(-1);
    await check(1);
    await swipe(1);
    await check(0);
    await tap("Examiner");
    assert.match(await page.innerText("#panel"),/pince/i);
    await page.evaluate(()=>berteSleep());
    await start();
    assert.match(await page.innerText("#panel"),/pince/i);
    await tap("Tourner");
    await check(1);
    await page.evaluate(()=>berteSleep());
    await start();
    await check(1);
    await picture("lavande");
    await tap("Examiner");
    assert.match(await page.innerText("#panel"),/parfum/);
    await page.evaluate(()=>berteSleep());
    await start();
    assert.match(await page.innerText("#panel"),/parfum/);
    await key(4);
    await check(0);
    await key(4);
    await check(2);
    await key(0);
    assert.match(await page.innerText("#panel"),/flocon/);
    assert.equal((await read()).coldWash,true);
    await page.evaluate(()=>berteSleep());
    await start();
    assert.match(await page.innerText("#panel"),/flocon/);
    await picture("flocon");
    await tap("Retour");
    assert.equal((await read()).pocket,undefined);
    await tap("Montrer le fil rose");
    await key(0);
    assert.equal((await read()).step,4);
    assert.equal((await read()).coldWash,true);
    assert.deepEqual(errors,[]);
    console.log("Hublot, rotation, veille, étiquette et retour au parcours validés");
  } finally {
    await browser.close();
  }
})().catch(e=>{console.error(e);process.exitCode=1});
