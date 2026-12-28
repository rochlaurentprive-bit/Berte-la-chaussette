const { chromium } = require("playwright");
const fs = require("node:fs"),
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
      viewport: { width: 568, height: 320 },
      isMobile: true,
      hasTouch: true,
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const src =
      fs
        .readFileSync("game.js", "utf8")
        .replaceAll("requestAnimationFrame(frame);", "")
        .replace(
          "pad = Array.from(navigator.getGamepads",
          "pad = nativePad || Array.from(navigator.getGamepads",
        ) +
      "\n" +
      fs.readFileSync("android/bridge.js", "utf8") +
      `
window.sounds={};
window.drive=(target,success,hz)=>{
 const draw=r.render;
 r.render=()=>{};
 let frames=0;
 while(drum && (target===13||s.spin.passed<target) && frames++<hz*21){
   const next=drum.obstacles.find(o=>!o.passed);
   const lane=next?(success?next.safe:next.safe===1?-1:1):0;
   const x=clamp(lane*2-drum.x,-1,1);
   berteAxes([x,0,0,0,0,0,0,0,0,0],2);
   spinFrame(1/hz);
 }
 r.render=draw;
 return JSON.parse(localStorage.berteSave);
};
window.beginTest=()=>{init();play();beginSpin();window.original=drum.room};
window.inspectSpin=()=>({scene:drum?.room===window.original,passed:drum?.obstacles.filter(o=>o.passed).length,miss:drum?.miss,x:drum?.x});
`;
    const js = require("esbuild").buildSync({
      stdin: { contents: src, resolveDir: process.cwd() },
      bundle: true,
      minify: true,
      write: false,
    }).outputFiles[0].text;
    const body = fs
      .readFileSync("template.html", "utf8")
      .replace(/FILE\(.*?\)/g, "")
      .replace("/*JS*/", () => js);
    const url = "https://appassets.androidplatform.net/index.html";
    await page.route(url, (r) => r.fulfill({ contentType: "text/html", body }));
    await page.goto(url);
    const seed = async () => {
      await page.evaluate(() => berteSleep());
      await page.evaluate(
        () =>
          (localStorage.berteSave = JSON.stringify({
            step: 5,
            won: [0],
            timi: true,
            pos: [-18, 0.05, 1],
          })),
      );
      await page.reload();
      await page.evaluate(() => beginTest());
    };
    const button = (label) =>
      page.getByRole("button", { name: label, exact: true }).tap();
    await seed();
    await page.evaluate(() => drive(2, false, 30));
    const halfway = await page.evaluate(() => drive(6, true, 60));
    assert.equal(halfway.spin.miss, 2);
    assert.equal(halfway.spin.passed, 6);
    await page.evaluate(() => berteSleep());
    assert.match(await page.innerText("#panel"), /6 \/ 12/);
    await page.reload();
    await page.tap("#start");
    await button("Continuer l’essorage");
    const resumed = await page.evaluate(() => inspectSpin());
    assert.equal(resumed.passed, 6);
    assert.equal(resumed.miss, 2);
    assert.equal(resumed.x, halfway.spin.x);
    const done = await page.evaluate(() => drive(13, true, 30));
    assert.equal(done.spin.passed, 12);
    assert.equal(done.spin.miss, 2);
    await page.reload();
    await page.tap("#start");
    assert.equal(await page.innerText("h2"), "Bernadette");
    await page.tap("#panel button");
    const after = await page.evaluate(() => JSON.parse(localStorage.berteSave));
    assert.equal(after.step, 6);
    assert.equal(after.spin, undefined);
    assert.deepEqual(after.pos, halfway.pos);
    assert.equal(after.timi, true);
    await seed();
    await page.evaluate(() => drive(13, false, 60));
    await button("Réessayer");
    assert.deepEqual(await page.evaluate(() => inspectSpin()), {
      scene: true,
      passed: 0,
      miss: 0,
      x: 0,
    });
    const loss = await page.evaluate(() => drive(13, false, 30));
    assert.equal(loss.step, 5);
    assert.equal(loss.spin.miss, 5);
    await page.reload();
    await page.tap("#start");
    await button("Mode histoire");
    await page.reload();
    await page.tap("#start");
    assert.equal(await page.innerText("h2"), "Bernadette");
    assert.deepEqual(errors, []);
    console.log(
      "Essorage à 30 et 60 Hz, veille, reprise, victoire, échec et mode histoire validés",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
