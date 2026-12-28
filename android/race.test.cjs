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

window.verifyRace=()=>{
 const check=(ok,label)=>{if(!ok)throw Error(label)};
 const choose=label=>{
   const b=[...$("panel").querySelectorAll("button")].find(n=>n.textContent.includes(label));
   check(b,label);b.click();
 };
 init();play();hud();
 s={step:12,timi:true,coins:[0,1,2],won:[0,1,2],medals:[1],gift:"chemise",pos:[0,.05,14]};
 place();play();hud();
 const origin=P.clone();
 const render=r.render;
 r.render=()=>{};
 const saved=()=>JSON.parse(localStorage.berteSave);
 const enter=()=>{book();choose("Défis de Téléplacard");choose("sprint de Berte");choose("Lancer le sprint")};
 const steer=(lane,touch)=>{
   if(touch){
     laneButtons[lane+1].dispatchEvent(new PointerEvent("pointerdown",{pointerId:3,pointerType:"touch",bubbles:true}));
   }else{
     const delta=lane-(drum.target??Math.round(drum.x/2));
     for(let i=0;i<Math.abs(delta);i++){
       const key=touch===null?(delta>0?5:4):(delta>0?15:14);
       berteKey(key,true,9);berteKey(key,false,9);
     }
   }
 };
 act("jump");move(.033);
 const start=P.clone(),jump=vy;
 enter();
 const snapshot=saved();
 check(drum.body===drum.berte && !spinSet.body.visible,"Berte absente");
 act("jump");act("jump");
 check(jumps===0&&vy===0,"double saut consommé avant le départ");
 for(let n=0;n<31;n++)spinFrame(1/20);
 drum.x=-2;
 const send=(x,hat)=>berteAxes([x,0,0,0,hat,0,0,0,0,0],9);
 send(1,1);
 for(let n=0;n<12;n++)spinFrame(1/20);
 send(1,0);
 spinFrame(1/20);
 check(Math.abs(drum.x)<.001 && drum.target===0,"croix et axe comptés deux fois "+[drum.x,drum.target,drum.ignoreStick]);
 send(0,0);spinFrame(1/20);
 send(-1,0);spinFrame(1/20);
 check(drum.x<0 && drum.target===null,"stick bloqué");
 send(0,0);
 berteSleep();
 check(mode==="menu"&&saved().spin===undefined,"défi enregistré");
 berteWake();choose("Quitter le sprint");
 check(vy===jump&&P.equals(start)&&jumps===1&&!drum&&!$("book").hidden,"saut perdu");
 check(JSON.stringify(saved())===JSON.stringify(snapshot),"sauvegarde modifiée");
 const run=(hz,touch,win)=>{
   let frames=0,previous=-1,alertTime=0,announced=0;
   while(drum&&++frames<22*hz){
     if(drum.passed!==previous && drum.passed<12 && drum.obstacles[drum.passed].announced && drum.t-alertTime>=.25){
       previous=drum.passed;
       const safe=drum.obstacles[previous].safe;
       steer(win?safe:safe===1?-1:1,touch);
     }
     const racing=drum, gate=drum.obstacles[drum.passed], was=gate?.announced;
     spinFrame(1/hz);
     if(gate && !was && gate.announced){alertTime=racing.t;announced++}
     if(gate?.announced && !gate.passed){
       const bar=Number($("quest").style.getPropertyValue("--gate"));
       check(bar>0 && bar<=1 && (was || bar>.9),"repère visuel");
     }
     if(gate?.passed)check(Math.abs(racing.t-alertTime-.9)<=.06,"délai du signal");
   }
   check(announced===(win?12:5),"signaux manquants");
   check(!$("quest").style.getPropertyValue("--gate"),"repère restant");
   check(!drum&&mode==="menu","arrivée manquante");
   check(P.equals(start)&&vy===jump&&buddy.visible,"retour incorrect");
   check(saved().step===12&&saved().gift==="chemise"&&!saved().spin,"enquête écrasée");
   return frames/hz;
 };
 enter();run(30,true,false);
 check(!buddy.userData.tiare,"couronne avant victoire");
 check(saved().bestRings===undefined,"défaite récompensée");
 choose("Réessayer");
 const durations=[];
 for(const [hz,touch] of [[20,true],[30,false],[60,true],[60,null]]){
    durations.push(run(hz,touch,true));
    check($("panel").textContent.includes("12 / 12"),"score "+hz);
    check(loadGame(storage).bestRings===12,"record perdu");
    check(buddy.userData.tiare.visible,"récompense absente");
    check(buddy.userData.tiare.children.length===1,"couronne non fusionnée");
    choose("Réessayer");
    const crown=drum.body.userData.tiare;
    check(crown.visible && crown.children[0].geometry===buddy.userData.tiare.children[0].geometry,"maillage non partagé");
 }
 run(30,false,false);
 const {bestRings,...rest}=saved();
 check(bestRings===12 && JSON.stringify(rest)===JSON.stringify(snapshot),"record ou souvenirs modifiés");
 check(Math.max(...durations)-Math.min(...durations)<.12,"cadence");
 choose("Retour à la maison");
 const head=buddy.userData.tiare;
 s=loadGame(storage);place();dressBerte(buddy);
 check(head===buddy.userData.tiare && head.visible,"couronne perdue au retour");
 delete s.bestRings;place();
 check(!head.visible,"couronne conservée sur une autre partie");
 r.render=render;
 return {durations,bestRings};
};
`;
    const js = require("esbuild").buildSync({
      stdin: { contents: src, resolveDir: process.cwd() },
      bundle: true,
      write: false,
      minify: true,
    }).outputFiles[0].text;
    const body = fs
      .readFileSync("template.html", "utf8")
      .replace(/FILE\(.*?\)/g, "")
      .replace("/*JS*/", () => js);
    const url = "https://appassets.androidplatform.net/index.html";
    await page.route(url, (r) => r.fulfill({ contentType: "text/html", body }));
    await page.goto(url);
    console.log(await page.evaluate(() => verifyRace()));
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
