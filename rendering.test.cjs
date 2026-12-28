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
    const p = await browser.newPage({
      viewport: { width: 640, height: 360 },
      hasTouch: true,
      isMobile: true,
    });
    const js = require("esbuild").buildSync({
      stdin: {
        contents:
          fs.readFileSync("game.js", "utf8") +
          `
window.sample=()=>{
 init();play();time=1;move(1/60);hud();draw(1/60)
 const frame=()=>({calls:r.info.render.calls,triangles:r.info.render.triangles})
 const calm=frame()
 const canvas=$("view"),button=$("stick");
 const original=canvas.width,stickSize=button.getBoundingClientRect().width;
 for(let i=0;i<90;i++)if(quality.sample(.05))resize();
 if(canvas.width!==Math.floor(original*.76)||button.getBoundingClientRect().width!==stickSize||cam.aspect!==innerWidth/innerHeight)throw Error("Rendu mobile réduit");
 draw(1/60);
 for(let i=0;i<780;i++)if(quality.sample(1/60))resize();
 if(canvas.width!==original)throw Error("Retour à la définition initiale");
 burst(P);move(1/60);hud();draw(1/60)
 const action=frame()
 thread.visible=false;r.render(scene,cam)
 const trailCalls=action.calls-frame().calls
 for(const particle of spark)particle.visible=false;
 s.step=9;s.pos=[0,.05,15];place();move(1/60);hud();draw(1/60);
 const lagoon=frame();
 s.step=12;s.won=[0,1];place();startDuel(foes[1]);move(1/60);hud();draw(1/60);
 const battle=frame();
 return {calm,action,trailCalls,lagoon,battle}
}`,
        resolveDir: process.cwd(),
      },
      bundle: true,
      write: false,
      minify: true,
    }).outputFiles[0].text;
    await p.setContent(
      fs.readFileSync("template.html", "utf8").replace(/FILE\(.*?\)/g, ""),
    );
    await p.addScriptTag({ content: js });
    const result = await p.evaluate(() => sample());
    console.log(result);
    // Marges pour les décors sans revenir au coût initial des trois scènes.
    for (const [scene, draws, faces] of [
      ["calm", 98, 350000],
      ["lagoon", 52, 155000],
      ["battle", 45, 265000],
    ]) {
      assert.ok(result[scene].calls <= draws, scene + " trop de lots");
      assert.ok(result[scene].triangles <= faces, scene + " trop de triangles");
      assert.ok(result[scene].triangles > 80000, scene + " décor absent");
    }
    assert.equal(result.trailCalls, 1);
    assert.ok(
      result.action.calls > result.calm.calls &&
        result.action.calls - result.calm.calls <= 2,
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
