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
    // Seule la page locale de la WebView est disponible pendant le flash info.
    await page.route("**/*", (route) => {
      if (route.request().url() === url)
        return route.fulfill({ contentType: "text/html", body });
      errors.push("Requête externe inattendue");
      return route.abort();
    });
    // Un lancement doit rester jouable même sans Web Audio.
    await page.addInitScript(() => {
      window.AudioContext = class {
        constructor() {
          throw Error("Audio indisponible");
        }
      };
      window.SpeechSynthesisUtterance = class {
        constructor(text) {
          this.text = text;
        }
      };
      localStorage.berteOptions = JSON.stringify({ voice: 50 });
      window.lines = [];
      Object.defineProperty(window, "speechSynthesis", {
        value: {
          getVoices: () => [
            { lang: "fr-FR", localService: false },
            { lang: "fr-CA", localService: true },
          ],
          speak: (u) => window.lines.push([u.lang, u.text]),
          cancel: () => window.lines.push("stop"),
        },
      });
    });
    await page.goto(url);
    const tap = (name) => page.getByRole("button", { name, exact: true }).tap();
    const key = (i) =>
      page.evaluate((i) => {
        berteKey(i, true, 3);
        berteKey(i, false, 3);
      }, i);
    const state = () => page.evaluate(() => localStorage.berteSave);
    if (process.argv.includes("--panne")) {
      await page.setViewportSize({width:360,height:203});
      await page.emulateMedia({reducedMotion:"reduce"});
      await page.tap("#start");
      await page.evaluate(()=>{
        const write=Storage.prototype.setItem;
        window.quota=true;
        Storage.prototype.setItem=function(k,v){
          if (k==="berteSave" && window.quota) throw Error("Quota");
          return write.call(this,k,v);
        };
      });
      for (const [choice,part] of [["Et hier soir ?","evening"],["Et Timi ?","timi"],
          ["Suite ›","reply"],["Décrire Berte","portrait"],["Une mouche","fly"],
          ["Rectifier le portrait","portrait"],["Fleurs et chaton","kitten"]]) {
        const previous=await state();
        await page.evaluate(()=>{window.quota=true});
        await tap(choice);
        assert.equal(await state(),previous);
        const warning=page.locator("[data-pending-progress]");
        assert.match(await warning.innerText(),/non enregistré/);
        const bounds=await warning.boundingBox();
        assert.ok(bounds.y>0&&bounds.y+bounds.height<=203);
        for(const button of await page.locator("#panel button").all()){
          const b=await button.boundingBox();
          assert.ok(b.height>=48&&b.y+b.height<=203,JSON.stringify(b));
        }
        await page.evaluate(()=>{berteSleep();window.quota=false;berteWake()});
        assert.equal(await warning.count(),0);
        assert.equal(JSON.parse(await state()).intro,part);
      }
      assert.deepEqual(errors,[]);
      console.log("Sept interruptions du flash et du portrait récupérées");
      return;
    }
    if (process.argv.includes("--motifs")) {
      await page.evaluate(() => {
        localStorage.berteSave = JSON.stringify({step:0,intro:"portrait"});
      });
      await page.setViewportSize({width:800,height:420});
      await page.reload();
      await page.tap("#start");
      const nextFrame = () => page.evaluate(() => new Promise(resolve =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
      await nextFrame();
      const part = async () => JSON.parse(await state()).intro;
      const focus = () => page.evaluate(() => document.activeElement.innerText);
      await key(15);
      assert.equal(await focus(), "Fleurs et chaton");
      await key(14);
      assert.equal(await focus(), "Une mouche");
      await page.touchscreen.tap(400,130);
      assert.equal(await part(), "portrait");
      // Une perte de focus Android peut survenir au milieu du même geste,
      // sans image intermédiaire ni événement de visibilité du navigateur.
      await page.evaluate(() => {
        const press = type => document.getElementById("overlay").dispatchEvent(
          new PointerEvent(type,{pointerId:17,pointerType:"touch",isPrimary:true,clientX:300,clientY:130}));
        press("pointerdown");
        berteSleep();
        berteWake();
        press("pointerup");
      });
      assert.equal(await part(), "portrait");
      await nextFrame();
      await page.touchscreen.tap(300,130);
      assert.equal(await part(), "fly");
      await tap("Rectifier le portrait");
      await page.setViewportSize({width:360,height:203});
      await nextFrame();
      const top = (await page.locator("#panel").boundingBox()).y;
      await page.touchscreen.tap(180 + top * .4, top / 2);
      assert.equal(await part(), "kitten");
      await key(0);
      assert.ok(await page.isVisible("#hud"));
      assert.deepEqual(errors, []);
      console.log("Deux motifs, toucher, croix et changement de format validés");
      return;
    }
    await page.tap("#start");
    const lines = await page.evaluate(() => {
      berteSleep();
      berteSleep();
      // Des événements déjà en file ne doivent pas fermer le dialogue en veille.
      berteKey(0, true, 3);
      berteKey(0, false, 3);
      berteAxes([0, 1, 0, 0, 0, 0, 0, 0, 0, 0], 3);
      berteBack();
      dispatchEvent(new KeyboardEvent("keydown", { code: "Enter" }));
      berteWake();
      berteWake();
      return window.lines;
    });
    assert.equal(lines.length, 3);
    assert.equal(lines[0][0], "fr-CA");
    assert.match(lines[0][1], /lavande/);
    assert.equal(lines[1], "stop");
    assert.deepEqual(lines[2], lines[0]);
    for (const [width, height] of [
      [533, 300],
      [640, 360],
      [800, 380],
    ]) {
      await page.setViewportSize({ width, height });
      const area = await page.locator("#panel").boundingBox();
      assert.ok(area.y >= 100, "Espace de l’interview " + width);
      for (const b of await page.locator("#panel button").all()) {
        const rect = await b.boundingBox();
        assert.ok(
          rect.height >= 48 && rect.y + rect.height <= height,
          "Zone tactile",
        );
      }
      if (process.argv.includes("--galerie"))
        await page.screenshot({
          path: "/tmp/Berte-Flash-" + width + ".jpg",
          quality: 95,
        });
    }
    await page.setViewportSize({width:360,height:203});
    const compact = async () => {
      const bounds = await page.locator("#panel").boundingBox();
      assert.ok(bounds.y >= 46, JSON.stringify(bounds));
      for (const button of await page.locator("#panel button").all()) {
        const b = await button.boundingBox();
        assert.ok(b.height >= 48 && b.y+b.height <= 203 && b.x>=0 && b.x+b.width<=360, JSON.stringify(b));
      }
    };
    await compact();
    await tap("Et hier soir ?");
    assert.match(await page.innerText("#panel"), /Timi/);
    async function resume(part, text) {
      const saved = await state();
      assert.equal(JSON.parse(saved).intro, part);
      await page.reload();
      assert.match(await page.innerText("#start"), /Flash info/);
      await page.tap("#start");
      assert.match(await page.innerText("#panel"), text);
      await compact();
      assert.equal(await state(), saved);
    }
    await resume("evening", /Timi/);
    if (process.argv.includes("--galerie"))
      await page.screenshot({path:"/tmp/Berte-Flash-360.png"});
    await tap("Et Timi ?");
    await compact();
    const timiSave = await state();
    const reading = await page.evaluate(()=>window.lines.length);
    const pose = async name => {
      await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
      if(process.argv.includes("--galerie"))
        await page.screenshot({path:"/tmp/berte-timi-"+name+".jpg",quality:95});
      await compact();
      assert.equal(await state(),timiSave);
      assert.equal(await page.evaluate(()=>window.lines.length),reading);
    };
    await page.emulateMedia({reducedMotion:"reduce"});
    await pose("apres");
    const rulerTouch = await page.context().newCDPSession(page);
    for(const [type,touchPoints] of [
      ["touchStart",[{x:192,y:28}]],["touchMove",[{x:86,y:28}]],["touchEnd",[]]
    ]) await rulerTouch.send("Input.dispatchTouchEvent",{type,touchPoints});
    assert.match(await page.innerText("#panel"),/Après le lavage/);
    await pose("avant");
    if(process.argv.includes("--galerie")){
      await page.setViewportSize({width:800,height:420});
      await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
      await page.screenshot({path:"/tmp/berte-timi-large.jpg",quality:95});
      await page.setViewportSize({width:360,height:203});
    }
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
    await tap("Après le lavage");
    assert.match(await page.innerText("#panel"),/Avant le lavage/);
    await tap("Avant le lavage");
    await key(5);
    assert.match(await page.innerText("#panel"),/Avant le lavage/);
    await key(4);
    assert.match(await page.innerText("#panel"),/Après le lavage/);
    await tap("Après le lavage");
    await page.emulateMedia({reducedMotion:"no-preference"});
    await resume("timi", /trois ans/);
    await key(0);
    await resume("reply", /José/);
    await tap("Décrire Berte");
    await compact();
    await key(0);
    await resume("fly", /José/);
    await tap("Rectifier le portrait");
    if (process.argv.includes("--galerie")) {
      await page.setViewportSize({width:800,height:420});
      await page.screenshot({path:"/tmp/berte-portrait.jpg",quality:95});
      await page.setViewportSize({width:360,height:203});
    }
    await tap("Fleurs et chaton");
    await resume("kitten", /orteils/);
    await tap("Mener l’enquête");
    await page.locator("#hud").waitFor({ state: "visible" });
    const initial = JSON.parse(await state());
    assert.equal(initial.intro, undefined);
    assert.deepEqual(initial.pos, [0, 0.05, 20]);
    await page.evaluate(() => {
      berteSleep();
      localStorage.berteSave = JSON.stringify({
        step: 1,
        pos: [0, 0.05, 14],
        coins: [1],
      });
    });
    await page.reload();
    await page.tap("#start");
    await page.setViewportSize({width:800,height:380});
    await page.tap("#book");
    await tap("Mes indices · 1");
    const before = await state();
    await tap("Revoir le flash info");
    await tap("Écouter Micheline");
    await tap("Décrire Berte");
    await key(1);
    await tap("Décrire Berte");
    await tap("Fleurs et chaton");
    await tap("Retour aux indices");
    assert.match(await page.innerText("h2"), /Albert/);
    assert.equal(await state(), before);
    assert.deepEqual(errors, []);
    console.log("Flash à 6 h 30, entretien facultatif et relecture validés");
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
