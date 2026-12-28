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
window.checkTwins=()=>{
 const entries=new Map();storage={getItem:k=>entries.get(k)??null,setItem:(k,v)=>entries.set(k,v)};loadGame(storage,loadReport);window.sounds={};init();play();
 s={step:12,won:[0,1,2,3,4],coins:[],side:false};
 const check=(ok,message)=>{if(!ok)throw Error(message)};
 let crossings=0,rides=0;
 for(const hz of [20,30,60]){
   const dt=1/hz;
   for(const {box:{min,max}} of furniture){
     const z=(min.z+max.z)/2;
     P.set(max.x+.75,.05,z);
     buddy.position.set(min.x-.75,.05,z);
     for(let i=0;i<5*hz;i++){
       const old=buddy.position.clone();
       time+=dt;move(dt);
       const p=buddy.position;
       check(!blocked(p.x,p.z),"Berte dans un meuble "+p.toArray());
       check(Math.hypot(p.x-old.x,p.z-old.z)<=dt*13+.001,"Saut de position");
     }
     const gap=dist(buddy.position.x,buddy.position.z);
     check(gap>1 && gap<2.5,"Retrouvailles après obstacle "+gap);
     crossings++;
   }
   for(const rail of rails){
     s.pos=[rail.x+.75,.05,rail.z];place();hud();
     check(focus==="rail","Départ inaccessible");
     act("use");
     const saved=s.pos.slice();
     let peak=0,steps=0;
     while(riding && steps++<4*hz){
       const before=buddy.position.clone();
       time+=dt;move(dt);hud();
       animateTwin(dt);
       if(riding && riding.t>.25){
         check(trolley.visible && twinTrolley.visible && $("book").hidden,"Poignées et carnet");
         check(trolley.position.distanceTo(P)<.01 && twinTrolley.position.distanceTo(buddy.position)<.01,"Attache");
         check(Math.abs(buddy.userData.arms[0].rotation.z)>1.6,"Bras de Berte");
         check(dist(buddy.position.x,buddy.position.z)>1.5,"Jumelles superposées");
         check($("mobile").hidden && !thread.visible && $("guide").textContent.includes("%"),"Lecture du trajet");
       }
       peak=Math.max(peak,buddy.position.y);
       check(!blocked(buddy.position.x,buddy.position.z),"Collision sur câble");
       check(before.distanceTo(buddy.position)<dt*24,"Téléportation sur câble");
       if(steps===hz){
         act("jump");act("dash");act("pause");
         check(mode==="menu"&&s.pos.every((n,i)=>n===saved[i]),"Reprise en plein vol");
         check(s.ride?.id===rails.indexOf(rail)&&s.ride.t===riding.t,"Sens du câble");
         const point=P.clone(),fraction=riding.t;
         s=loadGame(storage,loadReport);place();start();
         check(mode==="play" && riding?.t===fraction && P.distanceTo(point)<.001,"Reprise sur le câble");
         check(trolley.visible && twinTrolley.visible,"Chariots à la reprise");
       }
     }
     check(!s.ride && !trolley.visible && !twinTrolley.visible && !$("book").hidden && !$("mobile").hidden,"Fin du trajet");
     check(peak>3 && !riding && !jumps && dash<=0,"Descente");
     check(!s.flight && P.y===ground(P.x,P.z),"Faux saut à l’arrivée");
     check(dist(rail.u,rail.v)<.01 && !blocked(P.x,P.z),"Arrivée");
     check(dist(buddy.position.x,buddy.position.z)<2.6,"Berte oubliée au départ");
     check(Math.hypot(s.pos[0]-rail.u,s.pos[2]-rail.v)<.01,"Arrivée non enregistrée");
     rides++;
   }
 }
 s.step=0;s.pos=[rails[0].x,.05,rails[0].z];place();hud();
 act("use");move(.03);hud();
 check(riding && trolley.visible && !twinTrolley.visible && !buddy.visible,"Traversée en solo");
 const yaw=angle;pad={axes:[0,0,1,0],buttons:[]};move(.03);
 check(angle!==yaw,"Caméra manette sur la tyrolienne");
 return {crossings,rides};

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
    const result = await p.evaluate(() => window.checkTwins());
    console.log(result);
    assert.deepEqual(result, { crossings: 15, rides: 12 });
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
