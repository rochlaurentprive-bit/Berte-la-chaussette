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
 const quest=$("quest");
 for(const code of ["Enter","Space"]){
   quest.focus();
   quest.dispatchEvent(new KeyboardEvent("keydown",{code,bubbles:true,cancelable:true}));
   if(mode!=="menu" || !$("panel").classList.contains("tripMap"))throw Error("Plan au clavier "+code);
   menuBack();
   if(mode!=="play" || jumps || document.activeElement===quest)throw Error("Retour du plan "+code);
 }
 const tab = new KeyboardEvent("keydown",{code:"Tab",bubbles:true,cancelable:true});
 quest.dispatchEvent(tab);
 if(tab.defaultPrevented)throw Error("Tabulation interceptée");
 const guide=$("guide");
 if(guide.tabIndex!==0 || guide.getAttribute("role")!=="button")throw Error("Flèche inaccessible");
 for(const code of ["Space","Enter"]){
   guide.dispatchEvent(new KeyboardEvent("keydown",{code,bubbles:true,cancelable:true}));
   if(!cameraTurn || jumps)throw Error("Recentrage "+code);
   cameraTurn=null;
 }
 const action=touchActions.jump;
 action.dispatchEvent(new PointerEvent("pointerdown",{bubbles:true,pointerType:"touch"}));
 action.dispatchEvent(new MouseEvent("click",{detail:1,bubbles:true}));
 if(jumps!==1)throw Error("Saut tactile doublé");
 action.click();
 if(jumps!==2)throw Error("Activation sans contact");
 jumps=vy=0;
 action.dispatchEvent(new KeyboardEvent("keydown",{code:"Enter",bubbles:true,cancelable:true}));
 if(jumps!==1)throw Error("Saut par Entrée");
 jumps=vy=0;
 touchActions.hit.click();
 if(!attack || held.finger!=null)throw Error("Frappe maintenue sans doigt");
 attack=0;
 const pointer={pointerId:7,clientX:20,clientY:25,pointerType:"touch",button:0};
 const capture=quest.setPointerCapture;
 quest.setPointerCapture=()=>{};
 quest.dispatchEvent(new PointerEvent("pointerdown",pointer));
 quest.dispatchEvent(new PointerEvent("pointercancel",pointer));
 quest.dispatchEvent(new PointerEvent("pointerup",pointer));
 quest.setPointerCapture=capture;
 if(drag || mode!=="play" || attack>0)throw Error("Annulation tactile du plan");
 P.z=15;hud()
 const near=!$('prompt').hidden && $('guide').textContent===''
 lastPad=true;hud();
 if(!$("mobile").hidden||!$("prompt").textContent.startsWith("X / □")||$("tip").textContent)
   throw Error("Invite manette doublée");
 P.z=20;hud();
 if(!$("prompt").hidden||!$("tip").textContent.includes("Saut"))throw Error("Rappel manette absent");
 lastPad=false;health=3;hud()
 const far=$('prompt').hidden&&$('guide').textContent.includes('6 m')&&$('life').textContent.startsWith('♥♥♥　')
 window.sounds={};
 const jump=touchActions.jump;
 const pips=()=>{
   const filled=side=>getComputedStyle(jump,side).backgroundColor==="rgb(255, 206, 114)";
   return Number(filled("::before"))+Number(filled("::after"));
 };
 for(const n of [2,1,0,0]){
   if(n!==2)act("jump");
   hud();
   if(pips()!==n || Number(jump.dataset.jumps)!==n)throw Error("Repères de saut "+n);
 }
 for(let n=0;n<60;n++)move(1/30);
 hud();
 if(pips()!==2 || !jump.getAttribute("aria-description").includes("Deux"))throw Error("Sauts après réception");
 for(const power of [0,1]){
   s.power=power;
   act("spell");act("hit");act("dash");hud();
   const {spell:b,hit,dash:d}=touchActions;
   if(b.textContent!=="Actif 2 s"||b.dataset.state!=="active"||hit.dataset.state!=="charging"||d.dataset.state!=="active")throw Error("Début de protection");
   dash=.74;hud();
   if(d.style.getPropertyValue("--level")!=="0.5")throw Error("Milieu de protection");
   dash=.29;hud();
   if(d.dataset.state!=="charging"||d.style.getPropertyValue("--level")!=="0.5")throw Error("Recharge de l’esquive");
   s.power=1-power;spell-=1.5;hud();
   if(b.textContent!=="Actif 1 s"||shieldTime()!==.5)throw Error("Changement de pouvoir en cours de protection");
   spell-=.5;attack=dash=0;hud();
   if(b.textContent!==(power?2:3)+" s"||b.dataset.state!=="charging"||hit.dataset.state!=="ready")throw Error("Recharge");
   spell=0;hud();
   if(b.textContent!=="Bouclier"||b.dataset.state!=="ready")throw Error("Bouclier prêt");
 }
 const hit=touchActions.hit;
 stageBoss=foes[0];
 for(const [gap,bonus,reach] of [[4.5,false,"far"],[4.3,false,"near"],[3,true,"bonus"]]){
   P.set(stageBoss.x,.05,stageBoss.z+gap);foamStrike=bonus;hud();
   if(hit.dataset.reach!==reach || !hit.getAttribute("aria-description"))throw Error("Portée "+reach);
   const plus=getComputedStyle(hit,"::after").content.includes("+1");
   if(plus!==bonus)throw Error("Indicateur de bonus");
 }
 stageBoss=null;foamStrike=false;hud();
 if(hit.dataset.reach!=="free" || hit.hasAttribute("aria-description"))throw Error("Portée après combat");
 Object.assign(s,{step:3,timi:true,apology:"message",followTimi:true});
 P.set(-18,.05,2.6);hud();
 if(focus!=="main" || !$("prompt").textContent.includes("Bernadette") || marker.position.x!==timi.at[0])throw Error("Témoin déplacé par le guidage");
 P.set(-13.6,.05,3);hud();
 if(focus!==timi || !$("prompt").textContent.includes("Timi"))throw Error("Guidage vers Timi");
 timiNote();$("panel").querySelectorAll("button")[1].click();hud();
 if(s.followTimi || marker.position.x!==-18 || mode!=="play")throw Error("Retour à l’enquête");
 const originalSound=sound;
 let cues=0;
 sound=(name,pan,level)=>{if(name==="beacon" && pan===0 && level===.32)cues++};
 for(const step of [2,9])for(const power of [0,2])for(const hz of [20,30,60,90,120]){
   cues=0;
   const [x,z]=missions[step];
   s={step,power,coins:[0,1,2,3],won:step===9?[0]:[],pos:[x,.05,z+5]};
   place();play();hud();
   const checkCue=expected=>{
     if(jump.textContent!==(expected||"Saut") || jump.hasAttribute("data-climb")!==!!expected ||
       (expected && !quest.textContent.includes(expected)))throw Error("Indication de saut "+[step,power,hz,expected,jump.textContent,P.y,vy]);
   };
   checkCue("");
   const stitch=new T.Matrix4();
   for(const distance of [3,1.36]){
     P.z=z+distance;hud();checkCue("Saute !");
     let last=new V(P.x,.18,P.z), raised=0;
     for(let i=0;i<thread.count;i++){
       thread.getMatrixAt(i,stitch);
       const next=new V().setFromMatrixPosition(stitch);
       if(!stitch.elements.every(Number.isFinite) || next.distanceTo(last)>.23 ||
          next.y<ground(next.x,next.z))throw Error("Fil interrompu "+[step,distance,i,next.y,last.y]);
       if(next.y>.4 && next.y<1.5)raised++;
       last=next;
     }
     if(raised<6 || last.y<1.59)throw Error("Montée du fil absente");
   }
   P.z=z+3;hud();checkCue("Saute !");
   act("jump");hud();checkCue("");
   if(cues)throw Error("Signal trop tôt");
   for(let n=0;n<hz*.35;n++){
     move(1/hz);hud();
     if(jump.dataset.climb!=null) break;
   }
   checkCue("Encore !");
   hud();hud();
   if(cues!==1)throw Error("Signal deuxième saut "+cues);
   rememberPosition();
   const raw=JSON.stringify(s);
   s=loadGame({getItem:key=>key==="berteSave"?raw:null});
   place();play();hud();
   checkCue("Encore !");
   hud();hud();
   if(cues!==2)throw Error("Signal après reprise "+cues);
   if(jumps!==1 || jump.dataset.jumps!=="1")throw Error("Saut perdu après reprise");
   act("jump");hud();checkCue("");
   if(jump.dataset.jumps!=="0")throw Error("Troisième saut proposé");
   P.z=z+1.15;
   for(let n=0;n<2*hz;n++)move(1/hz);
   hud();checkCue("");
   if(P.y!==ground(x,z)||jumps)throw Error("Réception");
 }
 sound=originalSound;
 touch=false;lastPad=false;
 s={step:2,coins:[],won:[],pos:[-4,.05,7]};
 place();play();
 for(const [code,name] of [["Space","Espace"],["KeyV","V"],["Digit7","7"],["ControlLeft","Ctrl gauche"]]){
   cfg.keys.jump=code;hud();
   if(!quest.textContent.includes(name+" · Saute !") || !$("tip").textContent.includes(name+" × 2"))
     throw Error("Saut clavier "+[code,quest.textContent,$("tip").textContent]);
 }
 lastPad=true;hud();
 if(!quest.textContent.includes("A / ✕ · Saute !"))throw Error("Retour à la manette");
 lastPad=false;cfg.keys.jump="KeyV";
 prepareSpin();
 if(!$("panel").textContent.includes("sur V pour sauter"))throw Error("Touche du tambour");
 raceRules();
 if(!$("panel").textContent.includes("V pour sauter"))throw Error("Touche du sprint");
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
