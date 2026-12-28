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
 burst(P);move(1/60);hud();draw(1/60)
 const action=frame()
 thread.visible=false;r.render(scene,cam)
 const trailCalls=action.calls-frame().calls
 return {calm,action,trailCalls}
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
