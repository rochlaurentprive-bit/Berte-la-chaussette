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
window.checkAnimation=()=>{
 window.sounds={};init();play()
 function check(ok,label){if(!ok)throw Error(label)}
 const snapshot=P.clone();
 const initialState=JSON.stringify(s);
 const renderPortrait=r.render;
 let portraitFrames=0;
 r.render=(room,eye)=>{portraitFrames++;room.updateMatrixWorld();eye.updateMatrixWorld()};
 opening(play);
 const answer=i=>$("panel").querySelectorAll("button")[i].click();
 answer(1);answer(1);
 const measure=morning.measure;
 check(measure.root.visible&&!morning.reporter.visible,"Plateau du souvenir de Timi");
 for(const hz of [20,30,60,90]){
   for(const expected of [.54,1]) {
     let previous=measure.size;
     for(let i=0;i<hz*1.3;i++){
       draw(1/hz);
       check((measure.size-previous)*(expected-previous)>=-1e-8,"Sens du lavage");
       check(Math.abs(measure.marker.position.y-2.09*measure.size)<1e-6,"Hauteur du repère");
       previous=measure.size;
     }
     check(Math.abs(measure.size-expected)<1e-5,"Taille de Timi "+hz);
     const top=$("panel").getBoundingClientRect().top;
     for(const y of [0,2.42]){
       const pt=measure.root.localToWorld(new V(-2.12,y,.53)).project(morning.eye);
       const sy=(1-pt.y)*innerHeight/2;
       check(Math.abs(pt.x)<1 && sy>0 && sy<top,"Toise hors champ "+sy+"/"+top);
     }
     flipNote(1);
   }
 }
 for(let i=0;i<8;i++)draw(1/30);
 const partial=measure.size;
 flipNote(-1);draw(0);
 check(partial>.54&&partial<1&&measure.size===partial,"Inversion sans saut");
 answer(0);
 check(!measure.root.visible&&morning.reporter.visible,"Retour au flash");
 answer(1);
 for(const [part,choice] of [["portrait",0],["fly",0],["portrait",1],["kitten",0]]){
   check(portraitPart===part,"portrait "+part);
   for(let i=0;i<40;i++)draw(1/60);
   const fixed=portraitFrames;
   draw(.05);
   check(fixed===portraitFrames,"rendu du portrait au repos");
   invalidateStillScenes();draw(.05);
   check(portraitFrames===fixed+1,"réveil du portrait");
   const top=$("panel").getBoundingClientRect().top;
   for(const hoop of portraitStudio.hoops){
     for(const y of [-1.1,1.2]){
       const pt=hoop.localToWorld(new V(0,y,0)).project(portraitStudio.eye);
       const sy=(1-pt.y)*innerHeight/2;
       check(sy>0 && sy<top,"tambour masqué "+part+" "+sy+"/"+top);
     }
   }
   answer(choice);
 }
 check(!portraitPart&&mode==="play"&&JSON.stringify(s)===initialState,"portrait dans le carnet");
 const [fly,kitten]=portraitStudio.hoops;
 broadcast("question",play);draw(.03);
 const sprig=portraitStudio.hoops[0],halo=portraitStudio.highlight;
 check(!fly.visible&&sprig.visible&&kitten===portraitStudio.hoops[1],"Changement de broderie");
 const options=$("panel").querySelectorAll("button");
 for(const [index,side] of [[0,-1],[1,1],[2,0]]){
   options[index].focus();draw(.03);
   check(side?halo.visible&&halo.position.x*side>0:!halo.visible,"Sélection du direct "+index);
   const idle=portraitFrames;draw(.04);check(idle===portraitFrames,"Direct au repos");
 }
 answer(0);for(let i=0;i<12;i++)draw(.05);
 check(!halo.visible&&sprig.position.z>0,"Réponse lavande");
 answer(0);answer(1);for(let i=0;i<12;i++)draw(.05);
 check(kitten.position.z>0,"Réponse chaton");
 answer(0);answer(0);
 check(mode==="play"&&JSON.stringify(s)===initialState,"Direct dans le carnet");
 opening(play);answer(0);answer(1);draw(.02);
 check(fly.visible&&!sprig.visible&&portraitStudio.hoops[0]===fly,"Retour au portrait");
 answer(1);answer(0);
 check(mode==="play"&&JSON.stringify(s)===initialState,"Retour du portrait");
 r.render=renderPortrait;
 P.set(timi.at[0],.05,timi.at[1]+1.6);hud();
 check(focus===timi && !blocked(...timi.at),"Timi accessible");
 act("use");$("panel").querySelector("button").onclick();menuBack();
 check(mode==="play" && s.step===0 && s.timi,"Témoignage facultatif");
 book();check($("panel").textContent.includes("petit mot de Timi"),"mot dans le carnet");
 timiNote();check($("panel").textContent.includes("nounours"),"relecture du mot");
 play();P.copy(snapshot);hud();
 P.set(0,.05,15);hud();act("use");draw(.03);check(mode==="talk" && Math.cos(hero.rotation.y)<-.99,"entretien Albert");play();P.copy(snapshot);hud();
 for(const stage of [2,7]){
   s.step=stage;
   const [x,z]=missions[stage];
   P.set(x,ground(x,z),z+.8);
   hud();act("use");draw(.03);
   check(mode==="talk","inspection "+stage);
   if(stage===2){
     // La distance varie avec la hauteur des choix. Contrôler ce que le joueur voit.
     function size(){
       const top=$("panel").getBoundingClientRect().top;
       const points=[];
       for(let n=0;n<24;n++){
         const theta=n*Math.PI/12;
         const point=actors[2].localToWorld(new V(.4*Math.cos(theta),.65+.4*Math.sin(theta),.16)).project(cam);
         const y=(1-point.y)*innerHeight/2;
         check(Math.abs(point.x)<1&&y>0&&y<top&&Math.abs(point.z)<1,"élastique masqué "+[y,top]);
         points.push(y);
       }
       return Math.max(...points)-Math.min(...points);
     }
     const initial=size();
     $("panel").querySelectorAll("button")[1].click();draw(.03);
     check(size()>initial*1.3,"agrandissement du fil");
     const render=r.render;
     r.render=()=>{scene.updateMatrixWorld();cam.updateMatrixWorld()};
     for(let n=0;n<8;n++){
       const yaw=n*Math.PI/4;
       P.set(x+.8*Math.sin(yaw),ground(x,z),z+.8*Math.cos(yaw));
       draw(.03);check(size()>initial*1.3,"approche du fil "+n);
     }
     r.render=render;
   }else{
     for(const side of [1,-1]){
       const top=$("panel").getBoundingClientRect().top;
       const tag=actors[stage];
       for(const u of [-.5,.5])for(const v of [0,1.75]){
         const point=tag.localToWorld(new V(u,v,side*.1)).project(cam);
         const y=(1-point.y)*innerHeight/2;
         check(Math.abs(point.x)<1 && y>0 && y<top && Math.abs(point.z)<1,"étiquette masquée "+[y,top]);
       }
       check(tag.worldToLocal(cam.position.clone()).z*side>0,"face de l’étiquette");
       $("panel").querySelectorAll("button")[1].click();
       const initialAngle=tag.rotation.y;
       draw(.03);
       check((tag.rotation.y-initialAngle)*side>0 && Math.abs(tag.rotation.y-initialAngle)<.2,"départ du pivot");
       const savedRender=r.render;
       r.render=()=>{scene.updateMatrixWorld();cam.updateMatrixWorld()};
       for(let n=0;n<12;n++)draw(.03);
       r.render=savedRender;
     }
     const savedRender=r.render;
     r.render=()=>{scene.updateMatrixWorld();cam.updateMatrixWorld()};
     for(const hz of [20,30,60,120]){
       flipNote(1);
       for(let n=0;n<hz/10;n++)draw(1/hz);
       const angle=actors[7].rotation.y;
       check(tagTurn>0 && tagTurn<.5,"pivot en cours");
       flipNote(-1);
       check(actors[7].rotation.y===angle,"inversion sans saut");
       for(let n=0;n<hz/10+1;n++)draw(1/hz);
       check(tagTurn===0&&!tagBack,"retour au code");
     }
     r.render=savedRender;
   }
   check(hero.visible && shadow.visible,"restauration après inspection");
   play();draw(.03);
   check(cam.zoom===1 && !cam.view?.enabled && !comparingThread,"fin du gros plan "+stage);
 }
 s.step=0;P.copy(snapshot);hud();
 for(const power of [0,2]){
   s.power=power;
   const speed=power===2?10:8.6;
   for(const hz of [20,30,60,90,120]){
     const floorY=ground(P.x,P.z);
     P.y=floorY;vy=jumps=0;
     for(let jump=1;jump<=2;jump++){
       act("jump");
       for(let n=0;n<hz*.4;n++)move(1/hz);
       const expected=floorY+jump*(speed*.4-10.5*.4*.4);
       check(Math.abs(P.y-expected)<1e-6,"hauteur "+[jump,hz,power,P.y,expected]);
     }
     for(let n=0;n<hz;n++)move(1/hz);
     check(P.y===floorY && jumps===0 && vy===0,"réception "+hz);
   }
 }
 s.power=0;
 const body=hero.children[0],{arms,eyes}=body.userData
 const initial=hero.children.length
 const checkPosition=P.clone()
 time=3.44;animateHero(.05,false)
 check(eyes.scale.y<.1,"blink")
 time=4;animateHero(.05,false)
 check(eyes.scale.y>.99,"open eyes")
 keys={KeyW:true}
 for(let i=0;i<10;i++){time+=1/60;move(1/60);animateHero(1/60,false)}
 check(arms[0].rotation.x*arms[1].rotation.x<0,"opposing arm swing")
 check(P.distanceTo(checkPosition)>.5,"walking")
 keys={};act('jump')
 let impact=false
 for(let i=0;i<90;i++){
   move(1/60);animateHero(1/60,false)
   if(landing>0)impact=true
 }
 check(impact && landing===0,"landing recovery")
 costume();check(hero.children[0]===body,"reuse unchanged rig")
 for(let i=0;i<4;i++){s.costume=i;costume();check(hero.children.length===initial,"costume accumulation")}
 s.step=9;place();check(ocean.visible&&!world.visible,"island")
 animateLagoon();const y=sailboat.position.y;time+=.6;animateLagoon()
 check(y!==sailboat.position.y,"wave")
 check(foam.children.length===1,"batched foam")
 const verts=flock.geometry.attributes.position;
 check(verts.count===70 && flock.geometry.index.count===210,"volée compacte");
 const startTime=time;
 const track=verts.array.slice();
 for(let i=1;i<=300;i++){
   time=startTime+i/10;animateLagoon();
   check(flock.geometry.attributes.position===verts,"tampon recréé");
   for(let k=0;k<70;k++){
     check(Number.isFinite(verts.getX(k)+verts.getY(k)+verts.getZ(k))&&verts.getY(k)>5,"trajectoire de sterne");
   }
 }
 check(Math.abs(verts.getX(0)-track[0])>.05,"volée figée");
 time=startTime;animateLagoon();
 check(verts.array.every((value,i)=>value===track[i]),"dérive du vol");
 P.set(-5,.05,-16);angle=.08;pitch=.12;hud();draw(.02);
 check(!suitcaseStand.visible&&!actors[9].visible&&!marker.visible&&!thread.visible,"indice flottant au-dessus de la plage");
 angle=pi;hud();draw(.02);
 check(suitcaseStand.visible&&actors[9].visible&&marker.visible&&thread.visible,"retour de la piste de Tahiti");
 angle=0;pitch=.38;
 P.set(-3,.05,-8);hud();
 check($("quest").textContent.includes("Saute !"),"aide à la montée");
 P.set(-3,1.59,-10.95);hud();
 check(focus==="main"&&$("prompt").textContent.includes("Carte postale"),"carte de Tahiti");
 s.step=10;P.set(0,.05,13.5);hud();draw(.02);
 check(focus==="main"&&!marker.visible,"embarquement dégagé");
 const rotation=propeller.rotation.x;
 act("use");time+=.5;draw(.02);
 check(mode==="talk"&&propeller.rotation.x!==rotation,"hélice en mouvement");
 check($("panel").textContent.includes("Gérard"),"poche de Gérard");
 const originalRender=r.render;
 r.render=()=>{floatplane.updateMatrixWorld();cam.updateMatrixWorld()};
 const top=$("panel").getBoundingClientRect().top;
 for(const seconds of [0,.5,1.5,2,3,4,5,6,7,8,9,12,17,21,26,31,42,100]){
   time=departureTime+seconds;
   draw(.02);
   const {x,y,z}=floatplane.position;
   check(planeShade.visible===(seconds<8.5),"Ombre au décollage");
   if(planeShade.visible)check(planeShade.position.y===-.24&&Math.abs(planeShade.rotation.y-floatplane.rotation.y)<1e-6,"Ombre sur l’eau");
   check(wake.visible===(seconds>0&&seconds<4.2),"sillage "+seconds);
   check(wake.count%2===0&&wake.count<=96,"deux flotteurs");
   for(let n=0;n<wake.count;n+=2){
     const m=wake.instanceMatrix.array;
     const radius=k=>Math.hypot(m[k*16+12],m[k*16+14]);
     check(radius(n)<31&&radius(n+1)>31&&Math.abs(m[n*16+13]+.236)<.001,"remous sur le lagon");
   }
   check(Math.abs(Math.hypot(x,z)-31)<1e-6,"route au-dessus du lagon");
   if(seconds<1.5)check(Math.abs(y)<.08,"flotteurs");
   if(seconds>9)check(Math.abs(y-9)<.01,"altitude de croisière");
   for(const point of [new V(3.6,1.4,0),new V(-3,3,0),new V(.25,-.2,-1.21),new V(.6,2.49,4.82),new V(.6,2.49,-4.82)]){
     point.applyMatrix4(floatplane.matrixWorld).project(cam);
     const screenY=innerHeight*(1-point.y)/2;
     check(Math.abs(point.x)<.96&&screenY<top-1&&screenY>1,"hydravion dans le cadre "+[seconds,screenY,top]);
   }
 }
 const flightSave=JSON.stringify(s);
 for(const hz of [20,60,90]){
   time=departureTime+1;
   for(const direction of [-1,1,1,-1]){
     flipNote(direction);
     for(let i=0;i<hz;i++){
       time+=1/hz;draw(1/hz);
       for(const point of [new V(3.6,1.4,0),new V(-3,3,0),new V(.25,-.2,-1.21),new V(.6,2.49,4.82),new V(.6,2.49,-4.82)]){
         point.applyMatrix4(floatplane.matrixWorld).project(cam);
         const y=innerHeight*(1-point.y)/2;
         check(Math.abs(point.x)<.96&&y<top-1&&y>1,"Changement de vue "+[hz,flightOrbit,y,top]);
       }
     }
     check(Math.abs(flightView-flightOrbit)<.004,"Stabilisation caméra");
   }
 }
 check(JSON.stringify(s)===flightSave&&watchingFlight,"Caméra sans progression");
 r.render=originalRender;
 play();draw(.02);
 check(!planeShade.visible && !cam.view?.enabled && floatplane.position.x===0,"sortie de la vue de vol");
 s.gift="lunettes";s.step=11;place();check(actors[11].visible&&!buddy.visible,"waiting twin")
 next();check(!actors[11].visible&&buddy.visible,"single following twin")
 check(dist(buddy.position.x,buddy.position.z)>1.4,"separate twins")
 place();check(dist(buddy.position.x,buddy.position.z)>1.4,"resume with twin")
 const stored=JSON.stringify(s),locationBefore=P.clone();
 const visibleBefore=scene.children.map(o=>o.visible);
 returnFlight(play);
 draw(.02);
 check(watchingFlight&&!ocean.visible&&world.visible&&buddy.visible,"relecture du voyage");
 check(scene.children.every((o,i)=>o.visible===visibleBefore[i]),"décor restauré");
 menuBack();draw(.02);
 check(!watchingFlight && !cam.view?.enabled && P.equals(locationBefore) && JSON.stringify(s)===stored,"aucune téléportation");
 const trioRender=r.render;
 r.render=()=>{witnessScene.room.updateMatrixWorld();witnessScene.eye.updateMatrixWorld()};
 const npcBefore=[actors[0].position.clone(),actors[1].position.clone()];
 for(const hz of [20,30,60,120]){
   witness("intro",play);
   $("panel").querySelectorAll("button")[1].click();
   for(const part of ["tease","albert","reply","clue"]){
     check(witnessPart===part,"ordre du témoignage");
     const top=$("panel").getBoundingClientRect().top;
     let peak=0;
     for(let frame=0;frame<hz;frame++){
       draw(1/hz);
       const {eye,trio}=witnessScene;
       for(let i=0;i<3;i++){
         const person=trio[i];
         const face=person.localToWorld(new V(0,i===1?1.2:1.5,.4)).project(eye);
         const y=innerHeight*(1-face.y)/2;
         check(Math.abs(face.x)<.95 && y>4 && y<top-4,"visage du témoin "+[part,i,y,top,face.x,person.position.toArray(),person.rotation.toArray(),eye.position.toArray(),person.matrixAutoUpdate]);
         peak=Math.max(peak,person.position.y);
       }
     }
     check((peak>.32)===(part==="albert"||part==="reply"),"bond de surprise "+part);
     menuBack();
   }
   check(mode==="play"&&!witnessPart&&JSON.stringify(s)===stored,"relecture sans sauvegarde");
 }
 for(const hz of [20,30,60,120]){
   witness("thread",play);
   const {stitches,eye,trio}=witnessScene;
   const top=$("panel").getBoundingClientRect().top;
   check(stitches.visible && trio.every(a=>!a.visible),"motif masqué");
   for(let n=0;n<hz;n++){
     draw(1/hz);
     for(const x of [-2.4,2.4]) for(const y of [-.97,.97]){
       const p=stitches.localToWorld(new V(x,y,.13)).project(eye);
       const screenY=innerHeight*(1-p.y)/2;
       check(Math.abs(p.x)<1 && screenY>0 && screenY<top,"cadrage des mailles "+[hz,n,x,y,screenY,top]);
     }
   }
   check(!stitches.rotation.y,"rotation persistante");
   $("panel").querySelectorAll("button")[1].click();
   check(witnessPart==="match"&&!stitches.visible&&trio.every(a=>a.visible),"retour au plateau");
   menuBack();menuBack();
   check(mode==="play"&&!witnessPart&&JSON.stringify(s)===stored,"relecture du fil");
 }
 check(npcBefore.every((p,i)=>p.equals(actors[i].position)),"témoins déplacés");
 r.render=trioRender;
 const tagPos=actors[7].position.clone(),tagYaw=actors[7].rotation.y;
 inspectTag("code",false,play);
 draw(.02);
 check(reviewingTag && tagStudio.tag!==actors[7],"étiquette isolée");
 const renderTag=r.render;
 let tagFrames=0;
 r.render=()=>{tagFrames++;tagStudio.room.updateMatrixWorld();tagStudio.eye.updateMatrixWorld()};
 for(const hz of [20,60,120]){
   flipNote(1);
   for(let i=0;i<hz/2;i++)draw(1/hz);
   check(Math.abs(tagStudio.tag.rotation.y-Math.PI)<1e-6,"verso dans le carnet");
   const atRest=tagFrames;
   draw(.02);check(tagFrames===atRest,"Étiquette au repos");
   invalidateStillScenes();draw(.02);
   check(tagFrames===atRest+1,"Réveil après changement de format");
   menuBack();
   for(let i=0;i<hz/2;i++)draw(1/hz);
   check(tagStudio.tag.rotation.y===0,"recto dans le carnet");
 }
 r.render=renderTag;
 menuBack();draw(.02);
 check(!reviewingTag && !flipNote && actors[7].position.equals(tagPos) && actors[7].rotation.y===tagYaw && JSON.stringify(s)===stored,"retour du dessin");
 // Un indice caché ne laisse ni couleur ni silhouette de la réponse.
 const renderLoom=r.render;
 let loomFrames=0;
 r.render=()=>{loomFrames++;sewingRoom.room.updateMatrixWorld();sewingRoom.eye.updateMatrixWorld()};
 const loomAction=n=>$("panel").querySelectorAll("button")[n].click();
 for(let level=0;level<3;level++){
   stitchRound(level,play);
   const model=stitchPatterns[level];
   draw(.02);
   const initialFrames=loomFrames;
   for(let i=0;i<120;i++) draw(1/60);
   check(loomFrames===initialFrames,"modèle immobile redessiné");
   resize();
   draw(.02);
   draw(.02);
   check(loomFrames===initialFrames+1,"rafraîchissement après redimensionnement");
   const {slots,eye}=sewingRoom;
   const top=$("panel").getBoundingClientRect().top;
   for(const [i,slot] of slots.entries()){
     check(slot.pivot.visible===(i<model.length),"nombre de mailles");
     if(!slot.pivot.visible)continue;
     check(slot.rose.visible===(model[i]==="R")&&slot.white.visible===(model[i]==="B"),"motif");
     for(const side of [-1,1]){
       const point=slot.pivot.localToWorld(new V(side*.45,side*.6,0)).project(eye);
       const screenY=innerHeight*(1-point.y)/2;
       check(Math.abs(point.x)<.99&&screenY>0&&screenY<top,"maille hors champ");
     }
   }
   loomAction(0);
   loomAction(2);
   check(!stitchButtons && slots.every(a=>!a.cursor.visible),"revoir avant la première maille");
   loomAction(0);
   draw(.02);draw(.02);
   check(loomFrames===initialFrames+3,"animation du curseur interrompue");
   for(let i=0;i<60;i++)draw(1/60);
   const rest=loomFrames;
   for(let i=0;i<120;i++)draw(1/60);
   check(loomFrames===rest&&slots[0].cursor.visible,"le curseur doit se stabiliser");
   check(slots.every(a=>!a.rose.visible&&!a.white.visible&&a.blank.visible),"réponses cachées");
   for(let n=0;n<model.length-1;n++){
     loomAction(model[n]==="R"?0:1);
     draw(.04);
     check(slots[n].pivot.scale.x>1&&slots[n+1].cursor.visible,"pose et repère");
     check(slots.filter(a=>a.cursor.visible).length===1,"repère unique");
   }
   loomAction(model.at(-1)==="R"?1:0);
   draw(.04);
   const errorSlot=slots[model.length-1];
   check(!stitchButtons&&errorSlot.cursor.visible&&errorSlot.pivot.scale.x>1,"maille à corriger");
   check(slots.filter(a=>a.cursor.visible).length===1,"erreur unique");
   loomAction(0);
   check(sewingRoom.slots===slots&&slots.every(a=>!a.cursor.visible),"réutilisation du cadre");
   menuBack();
   check(!sewing&&mode==="play"&&JSON.stringify(s)===stored,"sortie sans gain indu");
 }
 check(!hero.children[0].userData.bow && !buddy.userData.bow,"nœud prématuré");
 stitchRound(2,play);
 loomAction(0);
 for(const c of stitchPatterns[2])loomAction(c==="R"?0:1);
 check(s.stitches===3 && $("panel").textContent.includes("Modèle réussi"),"récompense annoncée");
 for(const body of [hero.children[0],buddy]){
   const bow=body.userData.bow;
   check(bow.visible && bow.children.length===1 && bow.parent===body,"broderie fusionnée");
   dressSatchel(body);
   check(body.userData.bow===bow,"pas de doublon");
 }
 [...$("panel").querySelectorAll("button")].find(b=>b.innerText==="Voir le nœud").click();
 check(showingBow && !sewing && !stitchButtons,"présentation du nœud");
 r.render=(room,eye)=>{room.updateMatrixWorld();eye.updateMatrixWorld()};
 const model=bowStudio.model;
 const bows=[model,hero.children[0],buddy].map(body=>body.userData.bow.children[0]);
 const original=bows.map(mesh=>mesh.geometry);
 const originalColors=original.map(g=>g.attributes.color.array.slice());
 for(const n of [1,2,3,0]){
   flipNote(1);
   for(const [i,mesh] of bows.entries()){
     check(mesh.geometry===original[i],"maillage recréé");
     const colors=mesh.geometry.attributes.color;
     const hex=new Set();
     for(let k=0;k<colors.count;k++)hex.add(new T.Color().fromBufferAttribute(colors,k).getHex());
     check(bowTones[n].every(c=>hex.has(c)) && hex.has(cream)&&hex.has(gold),"couleurs du nœud "+n);
     if(!n)check(colors.array.every((v,k)=>v===originalColors[i][k]),"retour à la teinte d’origine");
   }
 }
 for(let i=0;i<120;i++){
   draw(1/30);
   const point=model.userData.bow.getWorldPosition(new V()).project(bowStudio.eye);
   const y=innerHeight*(1-point.y)/2;
   check(Math.abs(point.x)<.95 && y>0 && y<$("panel").getBoundingClientRect().top,"nœud hors champ");
 }
 menuBack();
 check(!showingBow && mode==="play","retour du nœud");
 showBow(play);
 check(bowStudio.model===model,"réemploi du modèle");
 menuBack();
 r.render=renderLoom;
 const gifts=companion.userData.gifts
 check(gifts.lunettes.visible&&!gifts.chemise.visible,"glasses")
 s.gift="chemise";showGift()
 check(!gifts.lunettes.visible&&gifts.chemise.visible,"shirt")
 const realRender=r.render;
 r.render=(scene,camera)=>{scene.updateMatrixWorld();camera.updateMatrixWorld()};
 for(const [hz,gift,color] of [[20,"chemise",0],[30,"lunettes",1],[60,"chemise",1],[120,"lunettes",2]]){
   s.stitches=hz===60?2:3;
   s.gift=gift;s.costume=color;s.bestRings=gift==="lunettes"?12:0;costume();
   const saved=JSON.stringify(s);
   reunite("micheline",play);
   const shot=reunionScene;
   check(shot.color===hero.userData.color&&shot.gifts[gift].visible,"tenue et cadeau");
   for(const body of [hero.children[0],...shot.twins])
     check(!!body.userData.bow?.visible===(s.stitches===3),"nœud assorti");
   check(!!shot.twins[1].userData.tiare?.visible===(s.bestRings===12),"couronne");
   for(let n=0;n<2*hz;n++){
     if(n===hz){const t=shot.t;menuBack();check(shot.t===t,"raccord du bond")}
     draw(1/hz);
     const limit=$("panel").getBoundingClientRect().top;
     for(const [i,twin] of shot.twins.entries()){
       const face=twin.userData.eyes.getWorldPosition(new V()).project(shot.eye);
       const y=innerHeight*(1-face.y)/2;
       check(y>4&&y<limit-4&&Math.abs(face.x)<.9,"visage hors cadre "+hz);
       check(twin.position.y>=.019&&shot.shades[i].position.x===twin.position.x,"contact au sol");
     }
   }
   check(Math.abs(shot.twins[0].position.x+.79)<1e-6,"position des retrouvailles");
   const settled=shot.t;
   flipNote(-1);draw(0);
   check(shot.t===settled&&reunionPart==="micheline","Recul sans saut");
   flipNote(1);flipNote(1);
   check(shot.t===settled&&reunionPart==="berte","Fin sur confirmation");
   menuBack();check(!reunionPart&&mode==="play"&&JSON.stringify(s)===saved,"fin de relecture");
 }
 // Relecture au calme. Changer de réplique ou restaurer le contexte doit
 // rafraîchir le plan, sans mouvements ni appels de rendu supplémentaires.
 cfg.reduceMotion=true;
 let twinFrames=0;
 r.render=()=>twinFrames++;
 const quietLine=()=>{
   const start=twinFrames;
   for(let i=0;i<30;i++)draw(.05);
   check(twinFrames===start+1,"rendu continu en mode réduit");
   invalidateStillScenes();draw(.04);
   check(twinFrames===start+2,"réveil du plateau");
   resize();draw(.04);
   check(twinFrames===start+3,"rotation du plateau");
 };
 const storedTwins=JSON.stringify(s);
 const originalState=s;
 s={...s,step:12,side:true};
 for(const gift of ["lunettes","chemise"]){
   s.gift=gift;
   for(let i=0;i<7;i++){
     s.joseLine=i;
     joseTalk(i,true);
     quietLine();
     check((joseScene.twins[1].userData.arms[1].rotation.z>1.2)===(i===3),"Invitation fixe "+i);
     check(joseScene.gifts[gift].visible && joseScene.flies.length===6,"Cadeau et mouches");
   }
   check(joseScene.pairs===1,"trois paires au réveil");
 }
 cfg.reduceMotion=false;
 const ambientSound=sound;
 for(const hz of [20,30,60,90]){
   const cues=[];
   sound=k=>cues.push(k);
   s.joseLine=5;joseTalk(5,true);drawJoseVisit(.05);
   s.joseLine=6;joseTalk(6,false);
   for(let i=0;i<hz*2;i++)drawJoseVisit(1/hz);
   check(cues.filter(k=>k==="wings").length===1,"battements "+hz);
   const matrix=new T.Matrix4();
   let wings=0;
   for(const {instances,meshes} of joseScene.swarms){
     check(instances.parent===joseScene.room && instances.count===meshes.length,"lot de José");
     meshes.forEach((part,i)=>{
       instances.getMatrixAt(i,matrix);
       check(matrix.elements.every((x,j)=>Math.abs(x-part.matrixWorld.elements[j])<1e-5),
         "pose des mouches sur le GPU "+hz);
       if(joseScene.flies.includes(part.parent.parent))wings++;
     });
   }
   check(wings===12,"deux ailes par mouche");
   const flies=joseScene.flies.map(f=>f.position.x).sort((a,b)=>a-b);
   for(let i=0;i<3;i++){
     const mid=(flies[2*i]+flies[2*i+1])/2;
     check(Math.abs(mid-1.92*(i-1))<.01,"paires au-dessus du trio");
   }
   for(const sign of [-1,1]){
     const twin=joseScene.twins[sign<0?0:1];
     const hand=twin.userData.arms[sign<0?1:0].localToWorld(new V(-sign*.246,-.525,.01));
     const glove=joseScene.host.userData.arms[sign<0?0:1].localToWorld(new V(sign*.246,-.525,.01));
     const gap=hand.distanceTo(glove);
     check(gap>.19 && gap<=.216,"mains du trio "+[hz,sign,gap]);
   }
   joseTalk(6,true);drawJoseVisit(.05);
   check(cues.filter(k=>k==="wings").length===1,"répétition des ailes");
 }
 sound=ambientSound;
 s=originalState;
 play();
 cfg.reduceMotion=true;
 const savedSound=sound,cartSounds=[];
 sound=k=>{if(k==="swish"||k==="bump")cartSounds.push(k)};
 cartMemory("cart",play);
 quietLine();
 check(cartScene.grip.rotation.z>1,"Albert suspendu");
 flipNote(1);
 quietLine();
 check(cartScene.grip.rotation.z===0,"Albert debout");
 check(!cartSounds.length,"geste sonore en mode réduit");
 sound=savedSound;
 menuBack();
 check(JSON.stringify(s)===storedTwins,"relecture du caddie");
 s={...s,step:3,enquiry:"retort"};
 enquiry("retort",true);
 quietLine();
 check(interviewing && morning.reporter.visible && morning.guest.userData.arms[0].rotation.z < -1,"Réplique de Micheline");
 s={...s,enquiry:"signoff"};
 enquiry("signoff",true);
 quietLine();
 check(interviewing && !morning.answer && morning.guest.userData.arms[0].rotation.z > -.2,"Retour au journaliste");
 s=originalState;
 callGerard("question",play);
 for(const shot of ["receiver","receiver","lagoon","reply","closet"]){
   check(phoneScene===shot,"Plan sonore "+shot);
   quietLine();
   flipNote(1);
 }
 menuBack();
 check(phoneScene===null&&mode==="play","Sortie du combiné");
 for(const [answer,call,albert] of [[false,false,false],[true,false,false],[false,true,false],[true,true,false],[false,false,true]]){
   say("Micheline","Essai");
   frameInterview(answer,call,albert);
   quietLine();
   check(morning.phone.visible===call&&morning.albert.visible===albert,"Invité du matin");
 }
 inspectTag("code",false,play);
 quietLine();flipNote(1);quietLine();
 check(tagStudio.tag.rotation.y===pi,"Verso immédiat");
 menuBack();quietLine();
 check(tagStudio.tag.rotation.y===0,"Recto immédiat");
 menuBack();
 for(const speaker of [0,1,2]){
   livePanel(speaker,"Direct","Essai",[["Retour",play]],play);
   quietLine();
   check(studio.rim.position.x===(speaker?studio.twins[speaker-1].position.x:0),"Repère du micro");
 }
 play();
 reunite("micheline",play);
 quietLine();
 check(Math.abs(reunionScene.twins[0].position.x+.79)<.001,"retrouvailles sans bond");
 menuBack();quietLine();menuBack();
 listenToShell(0,play);
 for(let i=0;i<4;i++){
   quietLine();
   const handed=reunionScene.shells[0].position.x<0;
   check(handed===(i>0),"côté du coquillage "+i);
   menuBack();
 }
 check(mode==="play"&&!reunionPart&&JSON.stringify(s)===storedTwins,"souvenirs modifiés");
 cfg.reduceMotion=false;
 for(const hz of [20,30,60,90]){
   cartMemory("cart",play);
   drawCart(.05);
   cartSounds.length=0;
   sound=k=>cartSounds.push(k);
   const startAngle=cartScene.grip.rotation.z;
   flipNote(1);
   drawCart(0);
   check(cartScene.grip.rotation.z===startAngle,"saut au début du sauvetage");
   const {grip,albert,berte}=cartScene;
   for(let i=0;i<hz*1.5;i++){
     drawCart(1/hz);
     const palm=berte.userData.arms[1].localToWorld(new T.Vector3(.246,-.525,.01));
     const loop=albert.localToWorld(new T.Vector3(-.54,2.14,.45));
     check(palm.distanceTo(loop)<1e-5,"ceinture lâchée à "+hz+" Hz");
   }
   check(Math.abs(grip.rotation.z)<1e-5,"fin du sauvetage à "+hz+" Hz");
   const endFrames=twinFrames;
   drawCart(.05);drawCart(.05);
   check(twinFrames===endFrames,"rendu continu après le sauvetage");
   invalidateStillScenes();drawCart(.05);
   check(twinFrames===endFrames+1,"réveil après le sauvetage");
   check(cartSounds.join(",")==="swish,bump","sons du sauvetage à "+hz+" Hz");
   cartSounds.length=0;
   cartMemory("belt",play,true);
   drawCart(.05);
   check(!cartSounds.length,"reprise sonore du caddie");
   sound=savedSound;
   menuBack();
 }
 // Les motifs du jeu de José doivent rester secrets avant le premier choix.
 const beforePairs=JSON.stringify(s);
 let pairFrames=0;
 r.render=(room,eye)=>{pairFrames++;room.updateMatrixWorld();eye.updateMatrixWorld()};
 for(let round=0;round<4;round++){
   playPairs();
   const {deck}=pairRound;
   for(let id=0;id<3;id++)check(deck.filter(n=>n===id).length===2,"paire manquante");
   const first=pairFrames;
   for(let i=0;i<60;i++)draw(1/60);
   check(pairFrames===first+1,"plateau immobile redessiné");
   const slots=pairStudio.tiles;
   check(slots.every(tile=>tile.lid.visible&&!tile.badge.visible&&tile.faces.every(face=>!face.visible)),"réponse visible au départ");
   const choose=i=>$("panel").querySelectorAll("button")[i].click();
   choose(0);
   for(let i=0;i<30;i++)draw(1/60);
   check(!slots[0].lid.visible && slots[0].faces[deck[0]].visible,"première carte");
   const other=deck.indexOf(deck[0],1);
   choose(other);
   for(let i=0;i<30;i++)draw(1/60);
   check(slots[0].badge.visible && slots[other].badge.visible,"paire confirmée");
   const frames=pairFrames;
   for(let i=0;i<60;i++)draw(1/60);
   check(pairFrames===frames,"animation non terminée");
   menuBack();
   check(!pairRound&&JSON.stringify(s)===beforePairs,"abandon sans gain");
 }
 r.render=realRender;
 return true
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
    const result = await p.evaluate(() => window.checkAnimation());
    console.log(result);
    assert.equal(result, true);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
