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
window.checkDuel=()=>{
 window.sounds={};init();
 const entries=new Map();
 storage={getItem:key=>entries.get(key),setItem:(key,value)=>entries.set(key,value)};
 s={step:12,coins:[0,1,2,3,4,5],won:[0,1,2,3,4],power:3,timi:true,gift:"chemise",side:true,costume:0,pos:[0,.05,14]};
 place();play();hud();health=3;
 const origin=P.clone(),dt=1/30;
 const check=(ok,label)=>{if(!ok)throw Error(label)};
 const click=txt=>{
   const b=[...$('panel').querySelectorAll('button')].find(b=>b.textContent.includes(txt));
   check(b,"Bouton "+txt);b.click()
 };
 const tick=()=>{time+=dt;move(dt);hud()};
 const checkButtons=()=>check(stars.every((star,i)=>star.visible===!s.coins.includes(i)),"Collecte restaurée avant le premier déplacement");
 checkButtons();
 const backHome=()=>{
   checkButtons();
   check(!duel&&!stageBoss&&!arena.visible&&!shots.length,"Nettoyage");
   check(P.distanceTo(origin)<.001 && health===3 && buddy.visible,"Retour maison");
   check(s.coins.length===6 && s.won.length===5 && s.step===12,"Progression intacte");
 };
 const diskAtStart=storage;
 storage=null;
 book();click("Défis de Téléplacard");click("Aspirator");
 check(stars.every(star=>!star.visible),"Boutons masqués en duel");
 check(duel && health===1 && stageBoss===foes[1],"Départ");
 axis=[0,1];for(let i=0;i<12;i++)tick();
 check(dist(stageBoss.x,stageBoss.z)<=arenaRadius,"Limite arène");
 saveCheckpoint();act("pause");
 check($("panel").querySelector("[data-save-retry]"),"quota au départ du duel");
 click("Réessayer la sauvegarde");
 check($("panel").querySelector("[role=alert]"),"erreur masquée");
 storage=diskAtStart;
 click("Réessayer la sauvegarde");
 check(!$("panel").querySelector("[role=alert]")&&duel&&health===1,"reprise en duel");
 check(!loadGame(storage).fight,"Combat temporaire dans la sauvegarde");
 check(loadGame(storage).pos.join()===origin.toArray().join(),"Reprise hors du défi");
 click("Quitter le défi");backHome();
 storage=null;
 angle=.92;
 startDuel(foes[0]);
 storage=diskAtStart;
 window.dispatchEvent(new Event("pagehide"));
 const recovered=loadGame(storage);
 check(recovered.view.yaw===.92 && !recovered.fight && recovered.pos.join()===origin.toArray().join(),"fermeture pendant le défi");
 for(let i=0;i<120 && duel;i++)tick();
 check(!s.medals && $("panel").textContent.includes("retenter"),"Défaite");
 backHome();click("Réessayer");check(duel.id===0,"Revanche");act("pause");click("Quitter le défi");
 for(const f of foes){
   startDuel(f);
   const vertices=arena.geometry.attributes.position;
   arena.updateMatrixWorld(true);
   for(let i=arenaSegments+1;i<vertices.count;i++){
     const pt=new V().fromBufferAttribute(vertices,i).applyMatrix4(arena.matrixWorld);
     const radius=Math.hypot(pt.x-f.x,pt.z-f.z);
     const edge=Math.max(Math.abs(pt.x),Math.abs(pt.z));
     check(edge<=28.00001&&radius<=arenaRadius+.00001,"tracé hors de la maison");
     check(edge>27.99999||radius>arenaRadius-.00001,"bord décalé "+f.id);
   }
   // Le cercle doit permettre une esquive tangentielle dans les deux sens.
   const start=P.clone(),yaw=angle;
   let trials=0;
   for(const hz of [20,60,120])for(const sign of [-1,1])for(let j=0;j<8;j++){
     const t=j*pi/4, x=Math.cos(t), z=Math.sin(t);
     const a=f.x+arenaRadius*x,b=f.z+arenaRadius*z;
     const step=walkSpeed/hz;
     if(Math.max(Math.abs(a),Math.abs(b))>28)continue;
     const clipped=Math.max(Math.abs(a-z*sign*step),Math.abs(b+x*sign*step))>28;
     if([0,.5,1].some(k=>blocked(a-k*z*sign*step,b+k*x*sign*step)||ground(a-k*z*sign*step,b+k*x*sign*step)>.1))continue;
     angle=0;axis=[-z*sign,x*sign];P.set(a,.05,b);
     f.timer=10;
     move(1/hz);
     check(edgeMarks.visible,"repères absents au bord");
     const progress=((P.z-b)*x-(P.x-a)*z)*sign;
     check(Math.max(Math.abs(P.x),Math.abs(P.z))<=28&&dist(f.x,f.z)<=arenaRadius+1e-8&&!blocked(P.x,P.z),"sortie de piste "+f.id);
     if(clipped)continue;
     check(progress>.99*step,"glissement "+[f.id,hz,j,sign,progress,step]);
     trials++;
   }
   check(trials>=12,"secteurs libres "+f.id);
   angle=yaw;P.copy(start);axis=[0,0];move(0);
   check(!edgeMarks.visible,"repères encore visibles");
   if(!f.id){
     const cues=[], original=sound;
     sound=(id,pan)=>{if(id==="bump")cues.push(pan)};
     for(const sign of [-1,1]){
       P.set(f.x,.05,f.z+5);angle=-sign*pi/2;axis=[sign,0];dash=0;
       act("dash");
       for(let n=0;n<16;n++)move(1/60);
       check(edgeMarks.visible&&Math.abs(dist(f.x,f.z)-arenaRadius)<.001,"limite d’élan "+[P.x,P.z,sign,dash,edgeMarks.visible,dist(f.x,f.z),blocked(P.x,P.z),mode]);
     }
     check(cues.length===2&&cues[0]<-.6&&cues[1]>.6,"impact stéréo "+cues);
     sound=original;axis=[0,0];angle=yaw;P.copy(start);
   }
   act("pause");click("Conseil de Timi");
   if(f.id===3)check(lesson.result==="Esquivé !"&&!$("panel").textContent.includes("regagner"),"soin proposé en duel");
   menuBack();menuBack();
   endDuel("loss");
   backHome();
   const before=entries.get("berteSave");
   check(advising&&adviceRoom.model===adviceRoom.models[f.id],"mauvaise miniature");
   click("Conseil de Timi");
   check(lesson.id===f.id&&!duel,"leçon après duel");
   if(f.id===3)check(lesson.result==="Esquivé !","soin après le duel");
   menuBack();
   check(advising&&!lesson&&entries.get("berteSave")===before,"retour après démo");
   click("Conseil de Timi");click("Réessayer");
   check(duel.id===f.id&&health===1&&!lesson&&!advising,"revanche à un cœur");
   check(entries.get("berteSave")===before&&!loadGame(storage).fight,"revanche persistante");
   endDuel("quit");backHome();
 }
 for(const f of [...foes,foes[0]]){
   const full=!s.medals, disk=storage;
   if(full)storage=null;
   startDuel(f);
   check(!blocked(P.x,P.z)&&P.y<.1,"Départ "+f.name);
   for(let i=0;i<180 && duel;i++){
     axis=[0,dist(f.x,f.z)>3.3?-1:0];
     if(f.timer<.28 && spell<=0)act("spell");
     if(attack<=0&&dist(f.x,f.z)<4.25)act("hit");
     if(duel)tick();
   }
   backHome();
   if(full){
     check(!loadGame(disk).medals && $("panel").querySelector("[role=alert]"),"quota duel");
     storage=disk;click("Réessayer la sauvegarde");
     check(loadGame(storage).medals.join()==="0" && !$("panel").querySelector("[role=alert]"),"étoile récupérée");
     backHome();
   }
   check(s.medals?.includes(f.id),"Victoire "+f.name);
   menuBack();
 }
 const medalsBefore=entries.get("berteSave");
 book();click("Défis de Téléplacard");click("Mes étoiles");
 click("Retourner");
 check(Math.abs(adviceRoom.targetYaw)===pi,"revers inaccessible");
 const plate=adviceRoom.medal;
 for(const id of [4,0,1,2,3,4]){
   const shot=adviceRoom;
   check(advising&&shot.award&&shot.model===shot.models[id]&&shot.medal===plate,"étoile "+id);
   check(Math.abs(shot.targetYaw)===pi,"revers perdu");
   click("Étoile suivante");
 }
 menuBack();
 check(!advising&&$("panel").textContent.includes("Mes étoiles"),"sortie collection");
 check(entries.get("berteSave")===medalsBefore,"lecture destructive");
 menuBack();menuBack();
 const resumed=loadGame(storage);
 check(resumed.medals.length===5 && resumed.costume===4 && hero.userData.color==="#313268","Récompense persistante");
 check(resumed.gift==="chemise" && resumed.timi && resumed.power===3,"Souvenirs");
 s.side=false;book();click("Changer de tenue");check(s.costume===0,"Retour rose");
 click("Changer de tenue");check(s.costume===4,"Tenues de José encore verrouillées");
 // Entre l’échec et le nouvel essai, une autre fenêtre a terminé un sprint.
 const disk=storage;
 storage=null;
 const misses=[0,1,3].map(i=>({i,startX:0,x:0,jumped:false}));
 raceResult({score:9,misses},true);
 check(s.bestRings===9&&s.bestMisses===misses,"historique du sprint avant conflit");
 check($("panel").querySelector("[role=alert]"),"alerte quota avant conflit");
 const other=JSON.stringify({...resumed,bestRings:12});
 entries.set("berteSave",other);
 storage=disk;click("Réessayer la sauvegarde");
 check(entries.get("berteSave")===other,"record externe remplacé");
 check($("panel").querySelector("[role=alert]")?.textContent.includes("ailleurs"),"conflit masqué");
 check(!$("panel").textContent.includes("Réessayer la sauvegarde"),"écriture encore proposée");
 return resumed.medals;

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
    const result = await p.evaluate(() => window.checkDuel());
    console.log(result);
    assert.deepEqual(result, [0, 1, 2, 3, 4]);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
