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
      reducedMotion: "reduce",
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
    const tap = (name) => page.getByRole("button", { name, exact: true }).tap();
    const read = () => page.evaluate(() => JSON.parse(localStorage.berteSave));
    const key = (i) =>
      page.evaluate((i) => {
        berteKey(i, true, 18);
        berteKey(i, false, 18);
      }, i);
    const shot = async (name) => {
      if (process.argv.includes("--galerie"))
        await page.screenshot({
          path: "/tmp/Berte-medaille-" + name + ".jpg",
          quality: 95,
        });
    };
    await page.evaluate(() => {
      localStorage.berteSave = JSON.stringify({
        step: 12,
        bestRings: 12,
        won: [0, 1, 3],
        medals: [1, 3, 3, 2],
        coins: [1, 2],
        pos: [0, 0.05, 14],
      });
    });
    await page.reload();
    await page.tap("#start");
    await page.tap("#book");
    await tap("Défis de Téléplacard · 2/5");
    await tap("Le sprint de Berte · 12/12");
    const podiumSave = await read();
    await tap("Remise des fleurs");
    for(const [width,height] of [[320,200],[360,203],[533,300],[900,506]]){
      await page.setViewportSize({width,height});
      assert.ok(await page.locator("#panel").evaluate(p=>{
        const rect=p.getBoundingClientRect();
        return rect.top>=60 && p.scrollHeight<=p.clientHeight+1 &&
          p.querySelector("button").offsetHeight>=48;
      }),"Plateau "+width);
      await shot("micro-"+width);
    }
    await key(5);
    assert.match(await page.innerText("h2"),/Micheline/);
    await key(0);
    assert.match(await page.innerText("#panel"),/même valise/);
    await shot("couronne");
    await key(1);
    assert.match(await page.innerText("h2"),/sprint de Berte/);
    assert.deepEqual(await read(),podiumSave);
    await page.setViewportSize({width:568,height:320});
    await tap("Retour aux défis");
    await tap("Mes étoiles · 2/5");
    const state = await read();
    assert.deepEqual(state.medals, [1, 3]);
    assert.match(await page.innerText("h2"), /Seigneur/);
    const canvas = async () =>
      (
        await page.screenshot({
          clip: { x: 235, y: 10, width: 98, height: 102 },
        })
      ).toString("base64");
    const front = await canvas();
    await shot("face");
    await tap("Retourner");
    const back = await canvas();
    assert.ok(front !== back, "recto identique au verso");
    await shot("dos");
    await key(4);
    assert.ok((await canvas()) === front, "L1 sans effet");
    await key(5);
    assert.ok((await canvas()) === back, "R1 sans effet");
    await tap("Étoile suivante");
    assert.match(await page.innerText("h2"), /Aspirator/);
    await page.evaluate(() => {
      berteSleep();
      berteWake();
    });
    await tap("Étoile suivante");
    assert.match(await page.innerText("h2"), /Seigneur/);
    await page.evaluate(() => berteBack());
    assert.match(await page.innerText("h2"), /Téléplacard/);
    assert.deepEqual(await read(), state);
    const bestMisses=[{i:0,x:2,startX:0,jumped:false},{i:8,x:-2,startX:-2,jumped:true}];
    await page.evaluate(bestMisses=>{
      const saved=JSON.parse(localStorage.berteSave);
      localStorage.berteSave=JSON.stringify({...saved,bestRings:10,bestMisses});
    },bestMisses);
    await page.reload();
    await page.tap("#start");
    await page.tap("#book");
    await tap("Défis de Téléplacard · 2/5");
    await tap("Le sprint de Berte · 10/12");
    await tap("Revoir mes erreurs");
    await key(5);
    assert.equal(await page.innerText("h2"),"Anneau 9 sur 12");
    await shot("entrainement");
    await key(0);
    await page.evaluate(()=>{berteSleep();berteWake()});
    assert.match(await page.innerText("#panel"),/Essai · Anneau 9/);
    await tap("Quitter l’essai");
    const focusedButton=()=>page.evaluate(()=>document.activeElement.textContent);
    await key(4);
    await key(13);
    assert.equal(await focusedButton(),"Ralenti");
    await key(5);
    assert.equal(await focusedButton(),"Ralenti");
    await key(0);
    await page.evaluate(()=>{berteSleep();berteWake()});
    assert.match(await page.innerText("#panel"),/Ralenti · Anneau 9/);
    await key(13);
    assert.equal(await focusedButton(),"Reprendre");
    await key(13);
    assert.equal(await focusedButton(),"Quitter l’essai");
    await key(0);
    assert.equal(await focusedButton(),"Ralenti");
    await tap("Retour");
    assert.equal((await read()).bestRings,10);
    assert.deepEqual((await read()).bestMisses,bestMisses);
    assert.deepEqual(errors, []);
    console.log(
      "Collection hors ligne, recto-verso, manette, veille et retour validés",
    );
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
