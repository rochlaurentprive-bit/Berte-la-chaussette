const { chromium } = require("playwright");
const fs = require("node:fs");
const assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({
    executablePath: "/usr/bin/chromium",
    args: [
      "--no-sandbox",
      "--use-angle=swiftshader",
      "--enable-unsafe-swiftshader",
    ],
  });
  try {
    const page = await b.newPage({
      isMobile: true,
      hasTouch: true,
      viewport: { width: 568, height: 320 },
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const url = "https://appassets.androidplatform.net/index.html";
    const body = fs.readFileSync(process.argv[2]);
    await page.route("**/*", (route) =>
      route.request().url() === url
        ? route.fulfill({ contentType: "text/html", body })
        : route.abort(),
    );
    await page.goto(url);
    await page.evaluate(
      () =>
        (localStorage.berteSave = JSON.stringify({
          step: 12,
          won: [0],
          coins: [1],
          gift: "chemise",
        })),
    );
    await page.reload();
    await page.tap("#start");
    await page.tap("#book");
    await page.getByRole("button", { name: "Mes indices · 12" }).tap();
    const read = () => page.evaluate(() => localStorage.berteSave);
    const before = await read();
    for (const [width,height] of [[320,200],[360,203],[533,300],[360,640],[568,320]]) {
      await page.setViewportSize({width,height});
      const fits=await page.locator(".note").evaluate(el=>
        el.scrollHeight<=el.clientHeight+1 && el.scrollWidth<=el.clientWidth+1 &&
        [...el.querySelectorAll("button")].every(b=>b.offsetHeight>=48 && b.scrollWidth<=b.clientWidth+1));
      assert.ok(fits,"Carnet trop grand à "+width+" × "+height);
    }
    const session = await page.context().newCDPSession(page);
    const send = (type, x, y) =>
      session.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: x == null ? [] : [{ x, y }],
      });
    const swipe = async (dx, dy = 0, abort = false) => {
      const rect = await page.locator(".note p").boundingBox();
      const x = rect.x + rect.width / 2,
        y = rect.y + rect.height / 2;
      await send("touchStart", x, y);
      for (let i = 1; i <= 4; i++)
        await send("touchMove", x + (dx * i) / 4, y + (dy * i) / 4);
      await send(abort ? "touchCancel" : "touchEnd");
    };
    const check = async (i) =>
      assert.ok(
        (await page.innerText(".note small")).startsWith(
          "Indice " + i + " / 12",
        ),
      );
    const turn = (key) =>
      page.evaluate((k) => {
        berteKey(k, true, 8);
        berteKey(k, false, 8);
      }, key);
    const grid=async(width,height,start,steps)=>{
      await page.setViewportSize({width,height});
      await page.locator(".note button").nth(start).focus();
      for(const [direction,slot] of steps){
        await turn(direction);
        const active=await page.evaluate(()=>[...document.querySelectorAll(".note button")].indexOf(document.activeElement));
        assert.equal(active,slot,"Croix "+direction+" à "+width+" × "+height);
      }
    };
    await grid(568,320,1,[[13,2],[12,1],[14,0],[13,2],[13,0]]);
    for(let i=0;i<4;i++) await turn(4);
    await check(8);
    const tap = name => page.getByRole("button",{name,exact:true}).tap();
    await tap("Revoir l’étiquette");
    assert.match(await page.innerText("#panel"), /Petite Paire/);
    await tap("Retourner l’étiquette");
    assert.match(await page.innerText("#panel"), /Deux chatons/);
    if(process.argv.includes("--galerie")){
      // Le moteur plafonne chaque pas de simulation à 50 ms.
      await page.evaluate(() => new Promise(done => {
        let previous, elapsed = 0;
        function sample(t) {
          if (previous !== undefined) elapsed += Math.min(50, t-previous);
          previous = t;
          if (elapsed > 370) done();
          else requestAnimationFrame(sample);
        }
        requestAnimationFrame(sample);
      }));
      await page.screenshot({path:"/tmp/berte-tag-replay.jpg",quality:96});
    }
    await tap("Retour aux indices");
    await check(8);
    await grid(568,320,1,[[13,3],[14,2],[12,0],[15,1]]);
    assert.equal(await read(),before);
    for(let i=0;i<4;i++) await turn(5);
    await check(12);
    await swipe(-96);
    await check(12);
    await swipe(20);
    await check(12);
    await swipe(110, 0, true);
    await check(12);
    await swipe(80, 75);
    await check(12);
    await swipe(115);
    await check(11);
    await swipe(-100);
    await check(12);
    for (let i = 11; i >= 1; i--) {
      await turn(4);
      await check(i);
      if (i === 9 && process.argv.includes("--galerie"))
        await page.screenshot({ path: "/tmp/Berte-Carnet.jpg", quality: 95 });
    }
    await turn(4);
    await check(1);
    await grid(360,203,0,[[15,1],[15,2],[13,4],[14,3],[12,0],[14,2]]);
    await grid(360,640,1,[[13,3],[13,4],[12,3],[14,2],[12,0]]);
    await grid(533,300,0,[[13,3]]);
    await turn(0);
    assert.match(await page.innerText("#panel"),/ceinture/);
    await turn(1);
    assert.equal(await page.evaluate(()=>document.activeElement.textContent),"Le caddie");
    await check(1);
    for (const [width, height] of [
      [360, 203],
      [432, 243],
      [533, 300],
      [640, 360],
      [960, 540],
    ]) {
      await page.setViewportSize({ width, height });
      const result = await page.evaluate(() => {
        const sizes = [];
        for (let i = 1; i <= 12; i++) {
          const panel = document.getElementById("panel");
          if (
            panel.scrollWidth > panel.clientWidth + 1 ||
            [...panel.querySelectorAll("button")].some(
              (btn) =>
                btn.offsetHeight < 48 || btn.scrollWidth > btn.clientWidth + 1,
            )
          )
            throw Error("Largeur ou cible " + i);
          sizes.push(panel.scrollHeight - panel.clientHeight);
          berteKey(5, true, 8);
          berteKey(5, false, 8);
        }
        return Math.max(...sizes);
      });
      console.log(width, "défilement maximal", result);
      assert.ok(result <= 1);
      await check(12);
      await page.evaluate(() => {
        for (let i = 0; i < 11; i++) {
          berteKey(4, true, 8);
          berteKey(4, false, 8);
        }
      });
    }
    await page.evaluate(() => berteBack());
    assert.match(await page.innerText("h2"), /Carnet/);
    assert.equal(await read(), before);
    assert.deepEqual(errors, []);
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
