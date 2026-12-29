const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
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
    const p = await browser.newPage({
      viewport: { width: 533, height: 300 },
      isMobile: true,
      hasTouch: true,
    });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    const url = "https://appassets.androidplatform.net/index.html",
      body = fs.readFileSync(process.argv[2]);
    await p.route("**/*", (r) => {
      if (r.request().url() === url)
        return r.fulfill({ contentType: "text/html", body });
      errors.push("Requête externe");
      return r.abort();
    });
    await p.goto(url);
    await p.evaluate(
      () =>
        (localStorage.berteSave = JSON.stringify({
          step: 5,
          pos:[-18,.05,2],
          spin: {
            passed: 4,
            x: 2,
            miss: 1,
            motion: { t: 6.5, x: -2, y: 1.4, vy: 4, jumps: 1, target: 1 },
          },
        })),
    );
    await p.reload();
    await p.tap("#start");
    for (const [width, height] of [
      [320, 200],
      [360, 203],
      [420, 230],
      [533, 300],
      [800, 360],
      [900, 506],
    ]) {
      await p.setViewportSize({ width, height });
      assert.equal(await p.innerText(".goldLane"), "Centre");
      assert.equal(await p.innerText(".here"), "Gauche");
      assert.equal(await p.innerText(".chosen"), "Droite");
      assert.match(await p.getAttribute(".ringPreview", "aria-label"), /Gauche.*Direction choisie · Droite.*Centre/);
      assert.equal(await p.innerText(".ringPreview strong"),"↑ Encore 1 saut");
      const fits = await p
        .locator("#panel")
        .evaluate(
          (panel) =>
            panel.scrollHeight <= panel.clientHeight + 1 &&
            Array.from(panel.querySelectorAll("button")).every(
              (b) => b.offsetHeight >= 48 && b.scrollWidth <= b.clientWidth + 1,
            ),
        );
      if (process.argv.includes("--galerie"))
        await p.screenshot({
          path: "/tmp/berte-reprise-" + width + ".jpg",
          quality: 94,
        });
      assert.ok(fits, "Reprise " + width);
    }
    const steer = i => p.evaluate(i => {
      berteKey(i,true,8);
      berteKey(i,false,8);
    },i);
    const motion = () => p.evaluate(()=>JSON.parse(localStorage.berteSave).spin.motion);
    const before = await motion();
    await p.evaluate(()=>{
      const write=Storage.prototype.setItem;
      Storage.prototype.setItem=function(k,v){
        if(k==="berteSave" && window.full) throw new DOMException("Plein","QuotaExceededError");
        return write.call(this,k,v);
      };
      window.full=true;
    });
    await p.tap(".ringPreview .goldLane");
    assert.deepEqual(await motion(),before);
    assert.match(await p.innerText("[data-save-warning]"),/non enregistrée/);
    await p.evaluate(()=>window.full=false);
    await p.tap(".ringPreview .goldLane");
    assert.equal(await p.locator("[data-save-warning]").count(),0);
    assert.deepEqual(await motion(),{...before,target:0});
    await steer(14);
    assert.deepEqual(await motion(),{...before,target:-1});
    await steer(5);
    assert.deepEqual(await motion(),{...before,target:0});
    await p.reload();
    await p.tap("#start");
    assert.equal(await p.innerText(".chosen.goldLane"), "Centre");
    await p.getByText("Continuer l’essorage",{exact:true}).tap();
    await p.tap("#lanes .next");
    await p.tap("#pause");
    assert.equal(await p.innerText(".chosen.goldLane"), "Centre");
    assert.equal(await p.innerText(".goldLane"), "Centre");
    assert.equal(await p.innerText(".here"), "Gauche");
    const tap=name=>p.getByRole("button",{name,exact:true}).tap();
    const read=()=>p.evaluate(()=>JSON.parse(localStorage.berteSave));
    const frozen=(await read()).spin;
    await tap("Explorer la maison");
    assert.deepEqual((await read()).pausedSpin,frozen);
    assert.equal((await read()).spin,undefined);
    await p.reload();
    await p.tap("#start");
    assert.ok(await p.locator("#hud").isVisible());
    assert.match(await p.innerText("#quest"),/Essorage/);
    await p.tap("#prompt");
    await tap("Repartir du début");
    assert.deepEqual((await read()).spin,frozen);
    await tap("Garder ma course");
    await p.evaluate(()=>berteBack());
    assert.deepEqual((await read()).pausedSpin,frozen);
    await p.tap("#prompt");
    await tap("Continuer l’essorage");
    await p.tap("#pause");
    assert.deepEqual((await read()).spin.motion,frozen.motion);
    await tap("Explorer la maison");
    await p.tap("#prompt");
    await tap("Repartir du début");
    await tap("Recommencer");
    assert.equal((await read()).spin.passed,0);
    assert.equal((await read()).pausedSpin,undefined);
    // Ancienne partie sans mouvement, puis modification dans une autre fenêtre.
    await p.evaluate(()=>localStorage.berteSave=JSON.stringify({
      step:5,spin:{passed:7,miss:2,x:2},
    }));
    await p.reload();
    await p.tap("#start");
    assert.equal(await p.innerText(".ringPreview strong"),"2 sauts");
    await p.tap(".ringPreview .here");
    assert.deepEqual(await motion(),{t:72/7,x:2,y:0,vy:0,jumps:0,target:1});
    const other = JSON.stringify({step:9});
    await p.evaluate(raw=>localStorage.berteSave=raw,other);
    await p.tap(".ringPreview [data-resume-lane='-1']");
    await tap("Continuer sans enregistrer");
    assert.equal(await p.innerText(".chosen"),"Gauche");
    await tap("Continuer l’essorage");
    await p.tap("#pause");
    await tap("Continuer sans enregistrer");
    assert.match(await p.innerText("#guide"),/Prêt/);
    assert.equal(await p.evaluate(()=>localStorage.berteSave),other);
    assert.deepEqual(errors, []);
    console.log(
      "Piste de reprise, position en cours et pause vérifiées sur la page hors ligne",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
