const { chromium } = require("playwright");
const fs = require("node:fs");
const assert = require("node:assert/strict");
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
window.checkHud=()=>{
 init();play();hud()
 let draws=0
 const ctx=$('radar').getContext('2d'),clear=ctx.clearRect.bind(ctx)
 ctx.clearRect=(...args)=>{draws++;clear(...args)}
 const watch=new MutationObserver(()=>{})
 watch.observe($('hud'),{subtree:true,attributes:true,childList:true,characterData:true})
 watch.observe($('mobile'),{subtree:true,attributes:true,childList:true})
 for(let i=0;i<120;i++){time+=1/60;hud()}
 const writes=watch.takeRecords().length, idleDraws=draws
 watch.disconnect()
 P.z=15;hud()
 const near=!$('prompt').hidden && $('guide').textContent===''
 P.z=20;health=3;hud()
 const far=$('prompt').hidden&&$('guide').textContent.includes('6 m')&&$('life').textContent.startsWith('♥♥♥　')
 return {writes,draws:idleDraws,near,far}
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
    const result = await p.evaluate(() => window.checkHud());
    console.log(result);
    assert.deepEqual(result, { writes: 0, draws: 0, near: true, far: true });
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
