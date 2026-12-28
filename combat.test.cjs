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
window.checkCombat=()=>{
 init();play()
 function check(ok,label){if(!ok)throw Error(label)}
 s.step=4;place()
 const counts=[]
 let triangles=0;
 const silhouettes=new Set();
 for(const {a} of foes){
   check(a.children.length===1,"un seul maillage par gardien");
   const g=a.children[0].geometry;
   triangles+=g.index.count/3;
   g.computeBoundingBox();
   const size=g.boundingBox.getSize(new V());
   check(size.toArray().every(Number.isFinite),"géométrie gardien");
   silhouettes.add(size.toArray().map(n=>n.toFixed(2)).join("/"));
 }
 check(triangles<50000 && silhouettes.size===5,"silhouettes distinctes et budget des cinq gardiens");
 for(const f of foes){
   const dz=f.id===3?-3:3
   P.set(f.x,.05,f.z+dz)
   combat(.01)
   check(stageBoss===f,'encounter '+f.id)
   hud()
   check($('quest').hidden && !$('guide').textContent,'combat priority')
   check($('boss').textContent.includes("À portée"),'reach')
   P.z=f.z+Math.sign(dz)*5;hud()
   check($('boss').textContent.includes("Approche-toi"),'far')
   P.z=f.z+dz
   f.timer=.1;hud()
   check($('boss').textContent.includes(guardians[f.id].warning),'warning')
   f.timer=.001;combat(.01)
   counts.push(shots.length)
   const before=health
   act('spell')
   for(let i=0;i<50;i++)combat(1/60)
   check(health===before,'shield')
   spell=0;inv=0
   P.set(0,.05,19);combat(.01)
   check(!stageBoss && shots.length===0,'exit');hud();check(!$('quest').hidden && !$('boss').textContent,'quest restored')
 }
 const kraken=foes[0]
 P.set(kraken.x,.05,kraken.z-3)
 combat(.01)
 kraken.timer=.01
 for(let i=0;i<50;i++)combat(1/60)
 check(health===4,'wave damage')
 P.y=1.5;inv=0;kraken.timer=.01
 for(let i=0;i<50;i++)combat(1/60)
 check(health===4,'jump over wave')
 P.y=.05;kraken.timer=.01;combat(.02)
 check(shots.length>0,'active wave')
 kraken.hp=1;act('hit')
 check(!stageBoss && !shots.length && !kraken.a.visible,'victory cleanup')
 return counts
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
    const result = await p.evaluate(() => window.checkCombat());
    console.log(result);
    assert.deepEqual(result,[1,1,3,8,2]);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
