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

 for(let i=0;i<125;i++){
   move(1/60);hud();
   if(action==="cue" ? parryCueActive : doubleReturnInFlight())break;
 }
 draw(1/60);
 return {lateral:Math.abs(buddy.position.z-P.z),cue:parryCueActive,double:doubleReturnInFlight(),hp:stageBoss.hp,stored:loadGame(storage).fight?.hp};
};
window.traceCounter=()=>{
 for(let i=0;i<13;i++)move(1/60);
 hud();draw(1/60);
 const batch=stitchesInFlight;
 const colors=[];
 const color=new T.Color();
 for(let i=0;i<batch.count;i++){
   batch.getColorAt(i,color);
   colors.push(color.getHex());
 }
 return {colors,visible:batch.visible};
};
window.beginRoyal=()=>{
 const king=foes[3];
 s={step:12,won:[0,1,2],coins:[],costume:0,gift:"chemise",pos:[king.x,.05,king.z-4.9]};
 place();play();
 angle=Math.PI;pitch=.49;
 health=3;spell=inv=dash=jumps=0;
 combat(0);king.turn=0;king.timer=.01;
 for(let n=0;n<22;n++)move(1/60);
 hud();draw(1/60);
 return $("bossAction").innerText;
};
window.finishRoyal=()=>{
 for(let i=0;i<16;i++)move(1/60);
 hud();draw(1/60);
 return {health,visible:hero.visible,stored:loadGame(storage).fight.hearts,notice:$("bossAction").innerText};
};
window.checkBlink=()=>{
  dash=0;inv=.8;time=1.5*Math.PI/31;
  move(1/60);
  return hero.visible;
};
window.resumeRoyal=()=>{
 // Simuler la fermeture dès la récupération du cœur. La poussée de
 // l’élan ne doit pas se répéter en relisant ce point de contrôle.
 s=loadGame(storage,loadReport);
 const position=s.pos.slice();
 place();
 resumeEncounter(foes[3]);
 menuBack();
 for(let i=0;i<10;i++)move(1/60);
 hud();
 return {health,shots:shots.length,position:P.toArray(),checkpoint:position,
   signal:touchActions.dash.hasAttribute("data-heal"),recharging:dash>0};
};
window.resumeCounter=()=>{
 saveCheckpoint();
 s=loadGame(storage,loadReport);place();
 resumeEncounter(foes[4]);
 menuBack();
 for(let i=0;i<12;i++)move(1/60);
 hud();draw(1/60);saveCheckpoint();
 return {hp:stageBoss.hp,stored:loadGame(storage).fight.hp,shots:shots.length,marker:crossing.visible,trail:stitchesInFlight.visible};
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
    const button = await page.locator("[data-a=spell]").boundingBox();
    await page.touchscreen.tap(button.x + button.width / 2, button.y + button.height / 2);
    const deflected = await page.evaluate(() => advanceCounter("shield"));
    assert.ok(deflected.double);
    assert.equal(deflected.stored, deflected.hp - 2);
    const trail = await page.evaluate(() => traceCounter());
    assert.ok(trail.visible && trail.colors.length === 10);
    assert.ok(trail.colors.every(c => c === 0x62ffef));
    await snap("renvoi");
    const after = await page.evaluate(() => resumeCounter());
    assert.deepEqual(after, {
      hp: deflected.stored,
      stored: deflected.stored,
      shots: 0,
      marker: false,
      trail: false,
    });
    assert.match(await page.evaluate(()=>beginRoyal()),/Élan · Soin/);
    const dash = page.locator("[data-a=dash]");
    assert.equal(await dash.evaluate(b=>getComputedStyle(b).backgroundColor),"rgb(121, 255, 210)");
    await snap("soin-royal");
    const pos = await dash.boundingBox();
    await page.touchscreen.tap(pos.x+pos.width/2,pos.y+pos.height/2);
    assert.deepEqual(await page.evaluate(()=>finishRoyal()),{health:4,visible:true,stored:4,notice:"Soin +1"});
    await snap("soin-recu");
    const restored=await page.evaluate(()=>resumeRoyal());
    assert.equal(restored.health,4);
    assert.equal(restored.shots,0);
    assert.equal(restored.signal,false);
    assert.equal(restored.recharging,true);
    assert.deepEqual(restored.position,restored.checkpoint);
    await page.emulateMedia({reducedMotion:"no-preference"});
    assert.equal(await page.evaluate(()=>checkBlink()),false);
    await page.emulateMedia({reducedMotion:"reduce"});
    assert.equal(await page.evaluate(()=>checkBlink()),true);
    assert.deepEqual(errors, []);
    console.log("Double renvoi, soin royal et reprise sans tirs ni élan répété validés");
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
