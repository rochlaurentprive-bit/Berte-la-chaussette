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
import {restoreProgress} from "./progress.mjs";
window.checkCollection=()=>{
 init();
 s=restoreProgress(JSON.stringify({step:12,won:[0,1,2,3,4],pos:[0,.05,14]}));
 place();play();hud();
 if(focus==="main") throw Error("Interview fantôme");
 const dt=1/30;
 let hints=0;
 for(let frame=0;frame<10000;frame++){
   const target=objective();
   if(!target)break;
   const [x,z,,who]=target;
   if(who==="José" && focus==="jose"){
     interact();menuBack();hud();
     if(!s.side)throw Error("Tenue absente");
     continue;
   }
   const node=directions(x,z)[0],l=dist(node.x,node.z);
   axis=[(node.x-P.x)/Math.max(.1,l),(node.z-P.z)/Math.max(.1,l)];
   if($("quest").textContent.includes("Saute")&&!jumps){
     act("jump");hints++;
   }
   time+=dt;move(dt);hud();
   if(objective() && (guidance.toX!==objective()[0] || guidance.toZ!==objective()[1])) throw Error("Ancienne direction");
   if(s.coins.some(i=>stars[i].visible)) throw Error("Bouton toujours visible");
   if(frame===9999) throw Error(JSON.stringify({target,P,node,coins:s.coins}));
 }
 draw(dt);radar(objective());
 if(!hints||thread.visible||marker.visible||$("guide").textContent||!$("quest").textContent.includes("Tout trouvé")) throw Error("Fin de collecte");
 book();
 if([...$("panel").querySelectorAll("div")].some(el=>el.textContent.includes("★"))||!$("panel").textContent.includes("Tout trouvé")) throw Error("Carnet");
 play();
 const before=JSON.stringify(s);
 for(const neighbour of neighbours){
   const [x,z]=missions[neighbour.mission];
   P.set(x,ground(x,z+1.6),z+1.6);hud();
   if(focus!==neighbour||$("prompt").hidden)throw Error("Témoin hors de portée "+neighbour.label);
   act("use");
   for(const [speaker,line] of neighbour.lines()){
     if(mode!=="talk"||$("panel").querySelector("h2").textContent!==speaker||!$("panel").textContent.includes(line))throw Error("Entretien "+speaker);
     menuBack();
   }
   if(mode!=="play"||JSON.stringify(s)!==before)throw Error("Progression modifiée");
 }
 const reporter=neighbours.find(n=>n.mission===6);
 for(const gift of ["lunettes","chemise"]){
   s.gift=gift;
   const lines=reporter.lines();
   if(!lines[1][1].includes(gift)||!lines[2][1].includes("vingt-quatre"))throw Error("Souvenir de Tahiti");
 }
 delete s.gift;
 s.won=[0,1,2,4];place();play();hud();
 if(objective()[3]!==foes[3].name)throw Error("Gardien absent");
 return {coins:s.coins.length,side:s.side};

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
    const result = await p.evaluate(() => window.checkCollection());
    console.log(result);
    assert.deepEqual(result, { coins: 24, side: true });
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
