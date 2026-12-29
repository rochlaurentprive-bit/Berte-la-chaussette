// Photogrammes de la partie réelle. Le temps avance seulement par move().
const fs = require("node:fs");
const assert = require("node:assert/strict");
const { chromium } = require("playwright");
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
      viewport: { width: 900, height: 506 },
      hasTouch: true,
      isMobile: true,
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const source = require("esbuild").buildSync({
      stdin: {
        resolveDir: process.cwd(),
        contents:
          fs.readFileSync("game.js", "utf8") +
          `
const saved=new Map();
storage={getItem:key=>saved.get(key)??null,setItem:(key,value)=>saved.set(key,value)};
loadGame(storage,loadReport);
window.beginCounter=()=>{
 init();
 const f=foes[4];
 s={step:12,won:[0,1,2,3],coins:[],costume:0,gift:"chemise",pos:[f.x+4,.05,f.z]};
 place();play();angle=pi/2;pitch=.55;
 combat(0);f.turn=1;f.timer=.71;
 move(.01);hud();draw(.01);
 return !!crossing?.visible;
};
window.advanceCounter=(action)=>{
 if(action==="shield")act("spell");
 for(let i=0;i<125;i++){
   move(1/60);hud();
   if(action==="cue" ? parryCueActive : doubleReturnInFlight())break;
 }
 draw(1/60);
 return {lateral:Math.abs(buddy.position.z-P.z),cue:parryCueActive,double:doubleReturnInFlight(),hp:stageBoss.hp,stored:loadGame(storage).fight?.hp};
};
window.resumeCounter=()=>{
 saveCheckpoint();
 s=loadGame(storage,loadReport);place();
 resumeEncounter(foes[4]);
 menuBack();
 for(let i=0;i<12;i++)move(1/60);
 hud();draw(1/60);saveCheckpoint();
 return {hp:stageBoss.hp,stored:loadGame(storage).fight.hp,shots:shots.length,marker:crossing.visible};
};`,
      },
      bundle: true,
      write: false,
      minify: true,
    }).outputFiles[0].text;
    await page.setContent(
      fs.readFileSync("template.html", "utf8").replace(/FILE\(.*?\)/g, ""),
    );
    await page.evaluate(() => {
      window.requestAnimationFrame = () => 0;
    });
    await page.addScriptTag({ content: source });
    const snap = async (name) => {
      if (process.argv.includes("--galerie"))
        await page.screenshot({
          path: "/tmp/Berte-" + name + ".jpg",
          quality: 94,
        });
    };
    assert.ok(await page.evaluate(() => beginCounter()));
    await snap("boucles");
    const cue = await page.evaluate(() => advanceCounter("cue"));
    assert.ok(cue.cue);
    assert.ok(cue.lateral > 1.5, "Berte masque le couloir des tirs");
    const signal = await page.locator("[data-a=spell]").evaluate(button => {
      const style = getComputedStyle(button);
      return [button.textContent, style.color, style.backgroundColor];
    });
    assert.deepEqual(signal, ["Renvoie !", "rgb(32, 21, 53)", "rgb(255, 221, 126)"]);
    await snap("signal");
    const deflected = await page.evaluate(() => advanceCounter("shield"));
    assert.ok(deflected.double);
    assert.equal(deflected.stored, deflected.hp - 2);
    await snap("renvoi");
    const after = await page.evaluate(() => resumeCounter());
    assert.deepEqual(after, {
      hp: deflected.stored,
      stored: deflected.stored,
      shots: 0,
      marker: false,
    });
    assert.deepEqual(errors, []);
    console.log("Double renvoi, reprise sans tirs et dégâts uniques validés");
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
