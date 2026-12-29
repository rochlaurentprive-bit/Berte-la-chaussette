// Les maquettes de Timi partagent la géométrie, jamais les horloges du combat.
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
let before,active;
function snapshot(){
 return JSON.stringify([P.toArray(),active.hp,active.timer,active.turn,
 active.a.position.toArray(),active.a.children[0].morphTargetInfluences,
 shots.map(s=>s.position.toArray()),health,spell,attack,inv,angle,pitch,
 [...saved]]);
}
window.lessonState=(rotate=false)=>{
 if(rotate)resize();
 return {still:lesson?.still,width:lesson?.w,resumed:!lesson&&mode==="play"&&snapshot()===before};
};
window.scrubLesson=()=>{
 const l=lesson;
 const finger=(type,x,id=2)=>$("overlay").dispatchEvent(new PointerEvent("pointer"+type,{
  pointerId:id,button:0,pointerType:"touch",clientX:l.span*x,clientY:l.depth*.5,isPrimary:true
 }));
 const origin=l.t;
 finger("down",.2);finger("move",.4,8);
 if(l.t!==origin)throw Error("Deuxième doigt");
 finger("move",.32);finger("up",.35);drawLesson(0);
 if(!l.still||Math.abs(l.t-origin-.15*l.duration)>1e-6||studioPress)throw Error("Lecture tactile");
 const paused=l.t;
 finger("down",.2);finger("cancel",.2);finger("move",.5);
 if(l.t!==paused)throw Error("Glissement annulé");
 finger("down",.4);finger("up",.4);
 if(l.t!==l.keyTime||!l.still)throw Error("Geste clé au toucher");
 seekLesson(paused);
 const device={index:0,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false}))};
 Object.defineProperty(navigator,"getGamepads",{configurable:true,value:()=>[device]});
 for(const index of [4,5]){
   device.buttons[index].pressed=true;gamepad();gamepad();
   device.buttons[index].pressed=false;gamepad();
   drawLesson(0);
   if(Math.abs(l.t-(index===4?paused-.1:paused))>1e-6)throw Error("Tranche "+index);
 }
 delete navigator.getGamepads;
 takeTouch();
 if(snapshot()!==before)throw Error("Le retour arrière a modifié la partie");
};
window.reviewSavedBattle=()=>{
 if(!r)init();
 const render=r.render;
 r.render=()=>{};
 const click=name=>{
   const button=[...$("panel").querySelectorAll("button")].find(b=>b.textContent===name);
   if(!button)throw Error(name);
   button.click();
 };
 for(const f of foes)for(const phase of (f.id>=2 ? [1,0] : [0])){
   const id=f.id;
   s={step:4,coins:[],won:[],pos:[f.x,.05,f.z+(id===3?-3:3)],
      fight:{id,hearts:2,hp:3,spell:4.4,recharge:3,attack:.22,
        phase,foam:id===0}};
   takeController();
   place();resumeEncounter(f);
   const card=$("panel");
   if(card.scrollWidth>card.clientWidth+1 || card.scrollHeight>card.clientHeight+1 ||
     [...card.querySelectorAll("button")].some(b=>b.offsetHeight<48))
     throw Error("Fiche de reprise "+[id,innerWidth,card.clientHeight,card.scrollHeight]);
   const snapshot=JSON.stringify([s,...saved]);
   if(document.activeElement.textContent!=="Reprendre le combat")throw Error("Sélection initiale");
   menuKey(15);menuKey(0);
   if(!lesson)throw Error("Ouverture à la croix");
   const playSound=sound;
   let signals=0;
   sound=name=>{if(name==="beacon")signals++};
   seekLesson(lesson.keyTime);drawLesson(0);
   if(signals)throw Error("Son pendant la recherche");
   for(let pass=0;pass<2;pass++){
     lesson.still=false;
     lesson.t=lesson.keyTime-.01;
     drawLesson(.04);
     drawLesson(.04);
     if(signals!==1)throw Error("Signal de démo "+[id,phase,signals]);
   }
   sound=playSound;
   if(lesson.cue==="Observe…" || lesson.cue===lesson.result)throw Error("Repère mal placé "+id);
   if(card.scrollHeight>card.clientHeight+1 || card.scrollWidth>card.clientWidth+1 ||
      [...card.querySelectorAll("button")].some(b=>b.offsetHeight<48))
     throw Error("Conseil tronqué "+[id,phase,innerWidth,innerHeight,card.scrollHeight,card.clientHeight]);
   if(id>=2){
     if(JSON.stringify(lesson.specs)!==JSON.stringify(volley(id,phase)))throw Error("Phase de la démo "+id);
     if(lesson.shots.children.length!==lesson.specs.length)throw Error("Éventail en cache");
     const player=lessonSet.player.position;
     let crossed=false;
     for(let frame=1;frame<=90;frame++){
       const t=frame/60;
       seekLesson(.88+t);drawLesson(0);
       if(id===2){
         if(lessonSet.spool.visible!==(phase===1&&t<lesson.contact))throw Error("Bobine "+phase);
         for(const shot of lesson.shots.children){
           if(lesson.shots.visible&&shot.visible&&Math.hypot(shot.position.x-player.x,shot.position.z-player.z)<.74)
             throw Error("Mite sur Micheline "+[phase,t]);
         }
       }
       if(id===3){
         if(lesson.result!=="Soin +1")throw Error("Soin absent");
         for(const shot of lesson.shots.children){
           if(lesson.shots.visible && shot.visible &&
              Math.hypot(shot.position.x-player.x,shot.position.z-player.z)<.74){
             if(Math.abs(t-lesson.contact)>.105)throw Error("Rayon hors élan "+[phase,t]);
             crossed=true;
           }
         }
       }
       if(id===4 && Math.abs(t-lesson.arrival)<.009){
         if(!lessonSet.barrier.visible)throw Error("Bouclier absent");
         for(const {position:p} of lesson.shots.children)
           if(Math.hypot(p.x-player.x,p.z-player.z)>.8)throw Error("Renvoi trop loin");
       }
     }
     if(id===3&&!crossed)throw Error("Rayon manqué");
   }
   drawLesson(.3);menuKey(1);
   if(document.activeElement.textContent!=="Conseil de Timi")throw Error("Retour manette");
   if(!card.classList.contains("resumeFight")||JSON.stringify([s,...saved])!==snapshot)
     throw Error("Fiche modifiée "+id);
   menuKey(0);click("Reprendre");
   if(stageBoss!==f||f.hp!==3||health!==2||spell!==4.4||attack!==.22||
      f.turn!==s.fight.phase||foamStrike!==(id===0)||mode!=="play"||lesson)
     throw Error("Combat après leçon "+id);
 }
 r.render=render;
};
window.teach=id=>{
 if(!r)init();
 const f=active=foes[id];
 s={step:4,coins:[],won:[],pos:[f.x,.05,f.z+(id===3?-3:3)]};
 place();play();combat(0);f.timer=.01;combat(.02);saveCheckpoint();
 pause();before=snapshot();guardianHelp(f)[1]();
 lesson.t=.88+lesson.arrival-.15;
 drawLesson(0);
 return {shots:lesson.shots.children.length,
 clipped:lesson.card.scrollWidth>lesson.card.clientWidth+1||lesson.card.scrollHeight>lesson.card.clientHeight+1,
 width:lesson.card.clientWidth,
 visible:lesson.shots.visible,calls:r.info.render.calls};
};
window.leaveLesson=()=>{
 const l=lesson;
 l.toggle.focus();
 menuKey(0);
 const initial=l.t;
 drawLesson(.55);
 if(!l.still||l.t!==initial)throw Error("Arrêt sur image à la manette");
 menuKey(0);
 drawLesson(.8);
 if(l.still||l.t===initial||l.cue!==l.result)throw Error("Résultat de la parade "+l.cue);
 for(let i=0;i<4;i++)drawLesson(.55);
 if(snapshot()!==before)throw Error("Combat modifié pendant la leçon");
 menuBack();
 if(lesson||mode!=="menu")throw Error("Retour à la pause");
 menuBack();
 if(mode!=="play"||stageBoss!==active)throw Error("Reprise impossible");
 if(snapshot()!==before)throw Error("Combat modifié à la reprise");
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
    for (const [width, height, ids] of [
      [900, 506, [0, 1, 2, 3, 4]],
      [568, 320, [4]],
      [360, 240, [1]],
      [320, 200, [0, 1, 2, 3, 4]],
      [320, 480, [3, 4]],
      [360, 720, [2]],
    ]) {
      await page.setViewportSize({ width, height });
      for (const id of ids) {
        const result = await page.evaluate((id) => teach(id), id);
        const layout = await page.evaluate(() => {
          const rect = (el) => el.getBoundingClientRect();
          const btn = rect(document.querySelector(".demoButton"));
          const card = rect(document.querySelector(".lessonCard"));
          return {
            overlap: btn.right > card.left && btn.bottom > card.top,
            small: btn.height < 48 || btn.width < 48,
            outside: btn.x < 0 || btn.y < 0,
          };
        });
        assert.ok(
          !layout.small && !layout.overlap && !layout.outside,
          JSON.stringify({ width, id, layout }),
        );
        if (process.argv.includes("--galerie"))
          await page.screenshot({
            path: "/tmp/Timi-" + id + "-" + width + ".jpg",
            quality: 93,
          });
        assert.equal(result.shots, [1, 1, 4, 8, 2][id]);
        assert.ok(!result.clipped && result.visible && result.calls < 35,JSON.stringify({width,height,id,result}));
        await page.evaluate(() => leaveLesson());
      }
    }
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.evaluate(() => teach(4));
    assert.ok(await page.evaluate(() => lessonState().still));
    await page.setViewportSize({ width: 640, height: 360 });
    const rotated = await page.evaluate(() => lessonState(true));
    assert.ok(rotated.still && rotated.width === 640);
    const tap = async (name) => {
      const b = await page
        .getByRole("button", { name, exact: true })
        .boundingBox();
      await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2);
    };
    await tap("Lire la démonstration");
    assert.equal(await page.evaluate(() => lessonState().still), false);
    await page.evaluate(() => scrubLesson());
    await tap("Reprendre");
    assert.ok(await page.evaluate(() => lessonState().resumed));
    for(const [width,height] of [[320,200],[360,203],[533,300],[360,640],[900,506]]){
      await page.setViewportSize({width,height});
      await page.evaluate(()=>reviewSavedBattle());
    }
    assert.deepEqual(errors, []);
    console.log(
      "Cinq démonstrations, commandes et reprise sans modification validées",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
