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
  const gallery = process.argv.includes("--galerie");
  try {
    const p = await browser.newPage({
      viewport: gallery
        ? { width: 1190, height: 265 }
        : { width: 640, height: 360 },
      hasTouch: true,
      isMobile: true,
    });
    const js = require("esbuild").buildSync({
      stdin: {
        contents:
          fs.readFileSync("game.js", "utf8") +
          `
import {restoreProgress} from "./progress.mjs";
window.checkCombat=(gallery)=>{
 const entries=new Map();
 storage={getItem:k=>entries.get(k)??null,setItem:(k,v)=>entries.set(k,v)};
 loadGame(storage,loadReport);
 init();play()
 function check(ok,label){if(!ok)throw Error(label)}
 s.step=4;place()
 // Une esquive sans direction s’arrête à 3,36 m, même entre deux images.
 for(const hz of [20,24,30,60,90,120])for(const heldAxis of [0,.08,.24,.6,1]){
   P.set(0,.05,19);angle=0;axis=[heldAxis,0];dash=0;inv=.83;
   act("dash");
   check(inv===.83,"protection raccourcie");
   for(let n=0;n<hz/2;n++)move(1/hz);
   const expected=16*.21+.29*walkSpeed*heldAxis;
   check(Math.abs(dist(0,19)-expected)<1e-6,"distance esquive "+[hz,heldAxis,dist(0,19),expected]);
 }
 axis=[0,0];dash=inv=0;P.set(0,.05,19);
 act("dash");check(inv===.32,"protection de base");
 dash=inv=0;
 const counts=[];const projectiles=new Set()
 const cues=[];sound=(name,pan,volume,endPan)=>cues.push({name,pan,volume,endPan})
 let triangles=0;
 const silhouettes=new Set();
 for(const {a} of foes){
   check(a.children.length===1,"un seul maillage par gardien");
   const g=a.children[0].geometry;
   const posed=g.morphAttributes.position[0],rest=g.attributes.position;
   check(posed.count===rest.count&&g.morphAttributes.normal[0].count===rest.count,"pose incomplète");
   let moving=0;
   for(let i=0;i<posed.count;i++){
     const offset=new V().fromBufferAttribute(posed,i).distanceTo(new V().fromBufferAttribute(rest,i));
     check(Number.isFinite(offset)&&offset<2.5,"articulation hors limites");
     if(offset>.05)moving++;
   }
   check(moving>100&&moving<rest.count*.65,"articulation absente ou corps déplacé");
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
   pause();
   const hint=[...$("panel").querySelectorAll("button")].find(b=>b.textContent==="Conseil de Timi");
   check(hint,"conseil absent");hint.click();
   const tip = f.id===2 ? "Trois mites !" : f.id===3 && health===5 ? duelDodge : guardians[f.id].tip;
   check(mode==="menu"&&lesson?.id===f.id&&$("panel").textContent.includes(tip),"mauvais gardien "+f.id);
   if(f.id===3 && health===5)check(lesson.result==="Esquivé !","soin à pleine vie");
   if(f.id===4)check($("panel").textContent.includes("Petites boucles"),"premières boucles");
   menuBack();menuBack();
   check(mode==="play"&&stageBoss===f,"sortie conseil");
   const yaw=angle,tilt=pitch;
   for(let i=0;i<60;i++)updateCombatView(1/60,P.clone());
   const aim=P.clone(),rise=updateCombatView(1/60,aim);
   check(rise>.56 && dist(aim.x,aim.z)>.5 && angle===yaw && pitch===tilt,"cadrage combat");
   hud()
   check($('quest').hidden && !$('guide').textContent,'combat priority')
   check(!$('quest').hasAttribute("role"),"Raccourci actif pendant le duel");
   const timerBefore=f.timer;
   act("map");
   check(mode==="menu" && !$("panel").classList.contains("tripMap"),"Plan en pleine arène");
   menuBack();
   check(mode==="play" && stageBoss===f && f.timer===timerBefore,"Combat perdu à la fermeture");
   hud();
   check($('boss').textContent.includes("À portée"),'reach')
   P.z=f.z+Math.sign(dz)*5;hud()
   check($('boss').textContent.includes("Approche-toi"),'far')
   P.z=f.z+dz
   cues.length=0;f.timer=.7;combat(.01);hud()
   check(warningMarks.visible&&warningMarks.count>0&&warningMarks.count<=80,"trajectoire visible")
   const countdown=()=>Number($("boss").style.getPropertyValue("--warning"));
   const track=$("boss").querySelector("strong");
   check(countdown()>.9 && getComputedStyle(track,"::after").height==="4px","repère de salve absent");
   const pose=()=>f.a.children[0].morphTargetInfluences[0];
   const initial=countdown(),early=pose();
   f.timer=.36;combat(.01);hud();
   check(countdown()<initial && countdown()<=.5 && $("boss").querySelector("strong")===track,"décompte sans recréer le texte");
   check(pose()>early&&pose()<1,"préparation du geste "+f.id);
   const locked=pendingVolley.direction;
   P.x+=1.5;combat(.01);
   check(pendingVolley.direction===locked,"cible verrouillée")
   const parryCount=f.id===1 ? 1 : 0;
   if(parryCount)check(cues[1]?.name==="beacon","Signal de parade distinct");
   check(cues.length===1+parryCount&&cues[0].name===["swish","slide","beacon","ring","leap"][f.id]&&Number.isFinite(cues[0].pan),"alerte sonore unique")
   P.x=f.x;
   check($('boss').textContent.includes(guardians[f.id].warning),'warning')
   f.timer=.001;combat(.01)
   check(pose()===1,"pose au départ "+f.id);
   guardianPose(f,0,.09);const half=pose();
   guardianPose(f,0,.18);check(half<1&&half>pose(),"relâchement "+f.id);
   hud();check(!$("boss").querySelector("strong"),"décompte persistant");
   check(!pendingVolley&&!warningMarks.visible,"alerte retirée")
   check(cues.length===2+parryCount && cues[1+parryCount].name===["foam","button","wings","spokes","curl"][f.id],"départ unique "+f.id);
   counts.push(shots.length)
   if(f.id){
     const shape=projectileShape(f.id);
     check(shape.geometry.index.count/3<3000,"budget projectile "+f.id);
     check(shots.every(a=>a.geometry===shape.geometry&&a.material===shape.material&&Number.isFinite(a.quaternion.w)),"géométrie partagée");
     projectiles.add(shape.geometry);
   }
   const before=health
   act('spell')
   for(let i=0;i<50;i++)combat(1/60)
   check(health===before,'shield')
   spell=0;inv=0
   P.set(0,.05,19);combat(.01)
   for(let i=0;i<60;i++)updateCombatView(1/60,P.clone());
   check(combatView<.002&&combatOffset.length()<.003,"retour caméra")
   check(!stageBoss && shots.length===0,'exit');hud();check(!$('quest').hidden && !$('boss').textContent && $("quest").getAttribute("role")==="button",'quest restored')
 }
 check(projectiles.size===4,"silhouettes des tirs");
 // Les huit rayons simultanés ne doivent pas saturer le son du bouclier.
 const royal=foes[3];
 P.set(royal.x,.05,royal.z);combat(.01);royal.timer=.001;
 act("spell");cues.length=0;combat(.01);
 check(shieldPulse===1&&shots.length===0&&health===5,"parade de proximité");
 check(cues.filter(c=>c.name==="ring"&&c.volume===.58).length===1,"doublon parade");
 move(.01);
 check(shield.scale.x>1.5&&shield.material.opacity>.4,"réaction visuelle");
 for(let i=0;i<18;i++)move(1/60);
 check(shield.scale.x===1.38&&shield.material.opacity===.28,"fin de parade");
 spell=0;P.set(0,.05,19);combat(.01);
 // Une esquive commencée après l’annonce doit laisser passer le tir.
 for(const hz of [20,30,60]){
   const f=foes[1];
   P.set(f.x,.05,f.z+3.8);combat(.01);
   f.timer=.65;combat(.01);
   const initialHp=health;
   axis=[1,0];
   for(let frame=0;frame<Math.round(.36*hz);frame++)move(1/hz);
   axis=[0,0];
   for(let frame=0;frame<Math.round(1.2*hz);frame++)move(1/hz);
   check(health===initialHp&&P.x>f.x+1.5,"esquive "+hz);
   P.set(0,.05,19);combat(.01);
 }
 // Un bouton qui frôle la chaussette doit passer du bon côté du casque.
 for(const hz of [20,30,60,120])for(const offset of [-2.2,-1.1,0,1.1,2.2]){
   const f=foes[1];
   angle=0;P.set(f.x,.05,f.z+4);combat(.01);
   f.timer=.001;spell=5;recharge=3;combat(.01);
   P.x+=offset;cues.length=0;
   for(let n=0;n<hz;n++)combat(1/hz);
   const sounds=cues.filter(c=>c.name==="flyby");
   if(Math.abs(offset)===1.1)check(sounds.length===1&&sounds[0].pan*offset<0&&sounds[0].volume<.33,"frôlement "+[hz,offset]);
   else check(!sounds.length,"frôlement parasite "+[hz,offset]);
   P.set(0,.05,19);combat(.01);
 }
 // De profil, un bouton passe d’une oreille à l’autre sans second départ.
 for(const hz of [20,30,60,120])for(const side of [-1,1]){
   const f=foes[1];
   angle=side*Math.PI/2;P.set(f.x,.05,f.z+4);combat(.01);
   f.timer=.001;spell=5;recharge=3;combat(.01);
   P.x+=1.1;cues.length=0;
   for(let n=0;n<hz;n++)combat(1/hz);
   const pass=cues.filter(c=>c.name==="flyby");
   check(pass.length===1&&pass[0].pan*side>0&&pass[0].endPan*side<0,"stéréo "+[hz,side]);
   P.set(0,.05,19);combat(.01);
 }
 angle=0;
 // Un bouclier déclenché au signal bloque Aspirator après le délai humain.
 for(const hz of [20,30,60,90,120])for(const range of [1.7,3,4.5,5.6]){
   const f=foes[1],dt=1/hz;
   P.set(0,.05,19);combat(dt);
   P.set(f.x,.05,f.z+range);spell=dash=inv=vy=jumps=0;
   const hearts=health;
   cues.length=0;
   let signal=-1;
   for(let n=0;n<hz*2&&!shots[0]?.returning;n++){
     move(dt);hud();
     if(signal<0 && touchActions.spell.hasAttribute("data-parry")){
       check($("boss").textContent.includes("Bouclier !"),"Signal de renvoi");
       signal=n;
     }
     if(signal>=0&&n===signal+Math.round(hz*.2))act("spell");
   }
   check(signal>=0 && health===hearts && shots[0]?.returning,"Signal Aspirator "+[hz,range,signal,health]);
   check(cues.filter(c=>c.name==="beacon").length===1&&!parryCueActive,"Un seul son de parade");
   f.timer=0;
 }
 P.set(0,.05,19);combat(.01);
 const aspirator=foes[1];
 P.set(aspirator.x,.05,aspirator.z+3);spell=0;combat(.01);aspirator.timer=.3;combat(.01);
 P.x+=2;hud();
 check(!parryCueActive,"Esquive latérale");
 P.x-=2;spell=.5;hud();check(!parryCueActive&&$("boss").textContent.includes("Décale-toi !"),"Bouclier indisponible");
 spell=0;lastPad=true;hud();check($("boss").textContent.includes("LT · Renvoie !")&&!$("boss").textContent.includes("Décale-toi"),"Manette");
 lastPad=false;P.set(0,.05,19);combat(.01);
 // Un bouton renvoyé repart dans le tuyau, même si le bouclier expire.
 for(const hz of [20,30,60,120]){
   const f=foes[1],dt=1/hz;
   P.set(f.x,.05,f.z+4);combat(dt);
   spell=5;recharge=3;f.timer=.001;cues.length=0;
   const hearts=health;
   for(let i=0;i<hz && !shots[0]?.returning;i++)combat(dt);
   check(shots[0]?.returning && !pendingVolley,"renvoi "+hz);
   check(loadGame(storage).fight?.jammed===jamPeriod,"parade sauvegardée");
   const button=shots[0],start=button.position.z;
   hud();check($("boss").textContent.includes("Tuyau bouché"),"tuyau "+hz);
   spell=0;combat(dt);
   check(!stitchesInFlight.visible || stitchesInFlight.count<=2,"Traînée au-delà du bouclier");
   check(button.position.z<start && health===hearts,"trajet retour");
   for(let i=1;i<hz;i++)combat(dt);
   hud();
   check(!stitchesInFlight.visible && !shots.length && !button.parent && health===hearts,"nettoyage après parade");
   check(!$("boss").textContent.includes("Tuyau bouché") && Math.abs(f.timer-1.8)<1e-6,"délai "+f.timer);
   check(cues.filter(c=>c.name==="clog" && c.volume===.52).length===1,"choc unique");
   P.set(0,.05,19);combat(dt);
 }
 // La bobine ne récompense que le passage central sans impact.
 for(const hz of [20,30,60,120])for(const test of ["centre","intérieur","extérieur","écart","impact","saut","protégé","presque prêt","sortie","trois"]){
   const f=foes[2],dt=1/hz;
   P.set(f.x,.05,f.z+4);combat(dt);f.turn=test==="trois"?0:1;
   f.timer=.001;spell=test==="protégé"?5:test==="presque prêt"?.25:2;recharge=3;
   inv=1;cues.length=0;combat(dt);
   hud();
   const offered=!["trois","protégé","presque prêt"].includes(test);
   check($("boss").textContent.includes("Bobine")===offered,"signal bobine "+test);
   if(offered)check(silk.children.length===1 && $("boss").textContent.includes("Recharge"),"bobine fusionnée");
   check(!!silkTrail?.visible===offered,"fil de recharge "+test);
   if(offered){
     const stitch=new T.Matrix4();
     check(silkTrail.count===34,"longueur du fil");
     for(let i=0;i<silkTrail.count;i++){
       silkTrail.getMatrixAt(silkTrail.count-1-i,stitch);
       const [x,y,z]=stitch.elements.slice(12,15);
       check(Math.abs(x-f.x-(i%2?-1:1)*.64)<.001 && Math.abs(z-f.z-2.5-Math.floor(i/2)*.2)<.001 && y>.05,"axe du fil");
     }
     P.z=f.z+1.4;hud();
     check($("bossAction").textContent==="Recule !","invitation à reculer");
     P.z=f.z+4;
   }
   if(test==="écart"){
     P.x+=2.6;hud();
     check($("bossAction").textContent==="Suis le fil !","retour au centre");
   }
   // Au bord de la couture, le contact dure moins d’une image.
   if(test==="intérieur")P.x+=.63999;
   if(test==="extérieur")P.x+=.64001;
   if(test==="impact")P.x+=1.5;
   if(test==="saut")P.y=2;
   if(test==="sortie")P.set(0,.05,19);
   const version=silkTrail?.instanceMatrix.version;
   let remaining=silkTrail?.count;
   for(let i=0;i<hz;i++){
     combat(dt);
     if(offered){
       check(silkTrail.instanceMatrix.version===version,"réécriture du fil");
       check(silkTrail.count<=remaining,"fil rallongé");
       remaining=silkTrail.count;
     }
   }
   const won=test==="centre" || test==="intérieur";
   if(won||test==="impact"||test==="sortie")check(!silkTrail.visible,"fil persistant");
   check((spell===0)===won,"bobine "+[test,hz,spell]);
   check(cues.filter(c=>c.name==="ring"&&c.volume===.62).length===Number(won),"son bobine");
   if(won)check(!loadGame(storage).fight.spell,"recharge perdue");
   if(test==="impact"||test==="sortie")check(!silk.visible,"bobine persistante");
   P.set(0,.05,19);combat(dt);check(!silk.visible,"nettoyage bobine");
 }
 inv=spell=0;
 // Les deux extrémités sont hors de portée, le mouvement coupe le bord
 // entre les deux. Une réception après le passage ne doit pas compter.
 for(const late of [false,true]){
   const f=foes[2],dt=.05;
   P.set(f.x,.05,f.z+4);combat(dt);
   f.timer=.001;f.turn=1;spell=2;recharge=3;
   combat(dt);
   const speed=silk.volley.specs[0].speed;
   f.timer=guardians[2].period-4/speed-dt/2;
   P.set(f.x+.642,late?1.21:.05,f.z+4);
   updateSilk(f,dt,f.x+.637,f.z+4,late?1.42:.05);
   check((spell===0)===!late,"hauteur pendant la traversée "+late);
   P.set(0,.05,19);combat(dt);
 }
 inv=spell=0;
 // Deux rayons passent à la même distance, une seule réponse sonore.
 for(const hz of [20,60,120]){
   P.set(royal.x,.05,royal.z-3);combat(.01);
   royal.turn=1;royal.timer=.001;spell=5;recharge=3;
   cues.length=0;
   for(let n=0;n<hz*1.3;n++)combat(1/hz);
   const sounds=cues.filter(c=>c.name==="flyby");
   check(sounds.length===1&&sounds[0].volume>.18,"rayons superposés "+[hz,sounds.length]);
   P.set(0,.05,19);combat(.01);
 }
 spell=0;
 // Le conseil de soin dépend de la trajectoire réelle, même avec un stick faible.
 for(const hz of [20,30,60,120])for(const strength of [0,.13,1]){
   const dt=1/hz;
   P.set(royal.x,.05,royal.z-4);
   combat(dt);
   royal.turn=0;royal.timer=dt;combat(dt);
   health=3;dash=inv=spell=jumps=0;axis=[0,0];angle=0;
   check(!royalDashCue(),"Élan en sens inverse");
   angle=Math.PI;
   for (const blocked of ["duel","plein","charge","bouclier","saut"]) {
     duel=blocked==="duel"?{id:3}:null;
     health=blocked==="plein"?5:3;
     dash=blocked==="charge"?.5:0;
     spell=blocked==="bouclier"?5:0;
     jumps=blocked==="saut"?1:0;
     check(!royalDashCue(),"Soin impossible "+blocked);
   }
   jumps=0;axis=[0,-strength];cues.length=0;
   hud();hud();
   check(touchActions.dash.hasAttribute("data-heal"),"Élan sans signal "+hz);
   check(healCueActive&&touchActions.dash.textContent==="Soin +1","Libellé de soin");
   check($("bossAction").textContent.includes("Soin"),"Consigne de soin");
   const wasPad=lastPad;
   lastPad=true;hud();
   check($("bossAction").textContent==="B / ○ · Soin","Consigne manette");
   lastPad=wasPad;
   axis=[1,0];hud();
   check(!healCueActive&&touchActions.dash.textContent==="Élan","Retour à l’élan");
   check(!touchActions.dash.hasAttribute("data-heal"),"Signal en quittant la trajectoire");
   axis=[0,-strength];hud();
   check(cues.filter(c=>c.name==="beacon").length===1,"Signal de soin répété");
   act("dash");hud();
   check(!touchActions.dash.hasAttribute("data-heal"),"Signal maintenu pendant la recharge");
   for(let i=0;i<hz*.24;i++)move(dt);
   check(health===4,"Soin annoncé manqué "+[hz,strength]);
   axis=[0,0];angle=0;health=5;dash=inv=0;
   P.set(0,.05,19);combat(.01);
 }
 // Traverser la salve pendant la poussée soigne une seule fois.
 for(const hz of [20,30,60,120])for(const kind of ["dash","limite","plein","inv","reprise","bouclier","duel","immobile"]){
   const dt=1/hz;
   P.set(royal.x,.05,royal.z-(kind==="limite"?4.82:4));combat(dt);
   if(kind==="immobile"){P.set(28,.05,royal.z);combat(dt)}
   royal.turn=0;royal.timer=dt;combat(dt);
   if(kind==="immobile")for(let i=0;i<Math.floor(.77*hz);i++)combat(dt);
   health=kind==="plein"?5:kind==="duel"?1:2;
   const before=health;
   if(kind==="duel")duel={id:3};
   angle=kind==="immobile"?-Math.PI/2:Math.PI;axis=[0,0];inv=dash=spell=0;
   act("dash");
   if(kind==="bouclier")spell=5;
   if(kind==="inv"||kind==="reprise"||kind==="duel"){
     dashStopped=kind==="reprise";
     if(kind==="inv")dash=0;
     P.set(royal.x,.05,royal.z-.3);
   }
   cues.length=0;
   for(let i=0;i<hz*.24;i++){
     if(kind==="duel")combat(dt,true);
     else move(dt);
   }
   if(kind==="immobile")check(P.x===28&&shots.length<8,"rayon intercepté au bord");
   const success=kind==="dash"||kind==="limite";
   check(health===before+Number(success),"cœur royal "+[hz,kind,health]);
   if(success){
     hud();check($("boss").textContent.includes("Soin +1"),"signe de soin");
     check(loadGame(storage).fight.hearts===3,"soin sauvegardé");
     check(cues.filter(c=>c.name==="ring").length===1,"double soin");
   }
   duel=null;health=5;inv=spell=dash=0;dashStopped=false;angle=0;
   P.set(0,.05,19);combat(.01);
 }
 // Les deux peluches doivent revenir au même mouton dans la même salve.
 const sheep=foes[4];
 for(const hz of [20,30,60,120])for(const phase of [0,1]){
   for(const kind of ["double","simple","près","dernier","sortie","duel"]){
     const dt=1/hz;
     P.set(sheep.x,.05,sheep.z+(kind==="près"?.4:phase?4:3.2));
     combat(dt);
     const initial=kind==="dernier"?2:sheep.max;
     sheep.turn=phase;sheep.hp=initial;sheep.timer=dt;
     if(kind==="duel")duel={id:4};
     const checkpoint=entries.get("berteSave");
     spell=5;recharge=3;inv=0;cues.length=0;combat(dt);
     if(kind==="simple"){P.x+=phase?1:.55;P.z=sheep.z+2.45}
     let reflected=0,feedback=false;
     for(let i=0;i<Math.ceil(1.98*hz);i++){
       combat(dt);
       if(counterTime>0&&!feedback){
         hud();feedback=$("boss").textContent.includes("Renvoi −"+(kind==="dernier"?1:2));
       }
       reflected=Math.max(reflected,shots.filter(a=>a.returning).length);
       if(reflected===2 && sheep.hp===initial && kind!=="duel" && kind!=="sortie"){
         const after=loadGame(storage).fight;
         check(after?.id===4&&after.hp===Math.max(1,initial-2),"Renvoi acquis perdu en vol");
         saveCheckpoint();
         check(loadGame(storage).fight.hp===after.hp,"Double décompte des peluches");
       }
       if(kind==="sortie"&&reflected){P.set(0,.05,19);combat(dt);break}
     }
     const success=["double","dernier","duel"].includes(kind);
     const label=[kind,phase,hz,reflected,sheep.hp].join("/");
     check(success===feedback,"retour visuel "+label);
     check(reflected===(kind==="près"?0:kind==="simple"?1:2),"renvoi "+label);
     check(sheep.hp===(success?Math.max(1,initial-2):initial),"double parade "+label);
     check(cues.filter(c=>c.name==="pop").length===Number(success),"réponse sonore "+label);
     if(kind==="duel")check(entries.get("berteSave")===checkpoint,"sauvegarde en duel");
     else if(success)check(loadGame(storage).fight.hp===sheep.hp,"parade en mémoire");
     duel=null;spell=0;sheep.hp=sheep.max;
     P.set(0,.05,19);combat(dt);
   }
 }
 const previousYaw=angle;angle=pi/2;
 const controller={index:0,connected:true,mapping:"standard",axes:[0,0,0,0],
   buttons:Array.from({length:17},()=>({pressed:false,value:0}))};
 Object.defineProperty(navigator,"getGamepads",{configurable:true,value:()=>[controller]});
 // Viser le point réellement commun aux courbes et réagir 220 ms après le signal.
 for(const hz of [20,30,60,90,120])for(const phase of [0,1]){
   const dt=1/hz;
   P.set(sheep.x+3.5,.05,sheep.z);spell=inv=vy=jumps=dash=0;
   combat(dt);sheep.turn=phase;sheep.timer=.73;sheep.hp=sheep.max;
   cues.length=0;combat(dt);
   check(crossing?.visible,"Cercle absent "+[phase,ground(sheep.x+3.18,sheep.z)]);
   spell=recharge+.12;updateCrossing(sheep);hud();
   check(!crossing.visible && $("boss").textContent.includes("Décale-toi !"),"Fin de protection avant le croisement");
   spell=.2;updateCrossing(sheep);
   check(crossing.visible,"Recharge possible avant le croisement");
   spell=0;
   for(const spec of pendingVolley.specs){
     const point=new V();
     trajectory(point,sheep,pendingVolley.direction+spec.angle,spec,pendingVolley.crossingAt);
     check(Math.hypot(point.x-crossing.position.x,point.z-crossing.position.z)<1e-6,"Cercle hors trajectoire");
   }
   P.x=crossing.position.x;P.z=crossing.position.z;
   let signal=-1, announced=false;
   const hearts=health;
   for(let n=0;n<3*hz&&sheep.hp===sheep.max;n++){
     move(dt);hud();
     if(parryCueActive&&signal<0){
       signal=n;
       P.x+=.9;hud();check(!parryCueActive,"Signal hors du cercle");
       P.x-=.9;hud();check(parryCueActive,"Retour au cercle");
     }
     if(signal>=0&&n===signal+Math.round(.22*hz)){
       if(phase===0)act("spell");
       else {
         controller.buttons[6]={pressed:true,value:1};gamepad();
         check(shieldTime()>0,"Gâchette gauche sans effet");
         controller.buttons[6]={pressed:false,value:0};gamepad();
       }
     }
     if($("boss").textContent.includes("Double renvoi !"))announced=true;
   }
   check(signal>=0&&announced&&health===hearts&&sheep.hp===sheep.max-2,"Cercle manqué "+[hz,phase,signal]);
   check(cues.filter(c=>c.name==="beacon").length===1,"Annonce répétée");
   const winds=cues.filter(c=>c.name==="curlLow"||c.name==="curlHigh");
   check(winds.length===2 && winds[0].pan*winds[1].pan<0 &&
     winds.every(c=>Math.abs(c.endPan)<.001),"Convergence des deux sons "+JSON.stringify(winds));
   sheep.hp=sheep.max;spell=0;P.set(0,.05,19);combat(dt);
   check(!crossing.visible,"Cercle après sortie");
 }
 delete navigator.getGamepads;takeTouch();angle=previousYaw;
 P.set(sheep.x,.05,sheep.z+3.5);combat(.01);
 sheep.turn=0;sheep.timer=.7;combat(.01);
 check(!crossing.visible && !pendingVolley.crossingAt,"Pas de cercle sur les serviettes");
 P.set(0,.05,19);combat(.01);
 // À la fin de l’esquive, seule la fraction restante subit l’aspiration.
 for(const hz of [20,24,30,60,90,120]){
   const f=foes[1];P.set(f.x,.05,f.z+4);combat(.01);f.timer=.75;prepareWarning(f);
   dash=.9;spell=0;vy=jumps=0;
   let drift=0;
   for(let n=0;n<hz;n++){
     drift+=suction(1/hz)*4;
     dash-=1/hz;f.timer-=1/hz;
   }
   check(Math.abs(drift-2.4*(.75**2-.21**2))<1e-6,"aspiration en sortie "+hz+" "+drift);
   P.set(0,.05,19);combat(.01);
 }
 // L’aspiration ne traverse ni le bouclier ni l’esquive et s’arrête au tir.
 for(const hz of [20,30,60]){
   const f=foes[1];
   for(const defense of ["none","shield","jump","side"]){
     P.set(f.x,.05,f.z+4);vy=jumps=spell=dash=0;
     combat(.01);f.timer=.75;combat(.001);
     check(dustFlow.visible&&dustFlow.count===24,"poussière");
     if(defense==="shield")act("spell");
     if(defense==="jump")act("jump");
     if(defense==="side")P.x+=2.5;
     const start=P.clone();
     for(let i=0;i<Math.ceil(hz*.75);i++)move(1/hz);
     check(!dustFlow.visible,"aspiration persistante");
     const drift=Math.hypot(P.x-start.x,P.z-start.z);
     check(Math.abs(drift-(defense==="none"?1.35:0))<.025,"aspiration "+defense+" "+hz+" "+drift);
     P.set(0,.05,19);combat(.01);
   }
 }
 vy=jumps=spell=0;
 const kraken=foes[0]
 P.set(kraken.x,.05,kraken.z-3)
 combat(.01)
 kraken.timer=.01
 for(let i=0;i<50;i++)combat(1/60)
 check(health===4,'wave damage')
 check(loadGame(storage).fight?.hearts===4,"cœur perdu non enregistré");
 act("hit");
 const checkpointFight=loadGame(storage).fight;
 check(checkpointFight?.hp===4 && checkpointFight.hearts===4 && checkpointFight.id===0,"frappe non enregistrée");
 attack=0;
 P.y=1.5;inv=0;kraken.timer=.01
 for(let i=0;i<50;i++)combat(1/60)
 check(health===4&&!foamStrike,'pas de bonus en hauteur sans saut')
 // Le front arrive après 2 ms, ou le bord arrière quitte les pieds après 4 ms.
 for(const hz of [20,30,60,90,120])for(const [edge,y,v,damage] of [
   [1,.54,7,1],[1,.56,7,0],[-1,.578,-4,1],[-1,.60,-4,0]
 ]){
   clearAttacks();kraken.timer=1.4;health=4;
   P.set(kraken.x,y,kraken.z-3);vy=v;jumps=1;attack=inv=spell=0;
   fireVolley(kraken);
   const wave=shots[0];
   wave.radius=3-edge*waveMargin-wave.spec.speed*(edge===1 ? .002 : .004);
   wave.jumped=edge===-1;
   move(1/hz);
   check(health===4-damage && foamStrike===(edge===-1&&!damage),
     "bord de vague "+[hz,edge,y,health,foamStrike]);
 }
 // À 20 Hz l’esquive et la vague peuvent parcourir 0,995 m en sens opposés.
 for(const high of [false,true])for(const hz of [20,30,60,90,120]){
   clearAttacks();kraken.timer=1.4;health=4;
   P.set(kraken.x,high?1.4:.05,kraken.z-3);
   jumps=Number(high);vy=attack=inv=spell=dash=0;angle=pi;
   fireVolley(kraken);
   shots[0].radius=3-.49;
   act("dash");
   for(let n=0;n<Math.ceil(hz*.05);n++)move(1/hz);
   check(health===4 && foamStrike===high && shots.length===Number(high),
     "esquive de vague "+[hz,high,health,foamStrike,shots.length]);
 }
 health=4;dash=inv=0;
 for(const hz of [20,30,60,90,120])for(const range of [1.7,3,4.3,5.1]){
   clearAttacks();kraken.hp=5;kraken.timer=.74;
   P.set(kraken.x,.05,kraken.z-range);vy=jumps=attack=inv=spell=0;
   cues.length=0;
   let cue=-1;
   for(let n=0;n<3*hz&&!foamStrike;n++){
     move(1/hz);hud();
     if(cue<0&&touchActions.jump.hasAttribute("data-wave")){
       check($("boss").textContent.includes("Saute !"),"signal de saut");
       check(touchActions.jump.textContent==="Saute !","Libellé de vague");
       cue=n;
     }
     if(n===cue+Math.round(.16*hz)&&cue>=0)act("jump");
   }
   const signals=cues.filter(c=>c.name==="beacon");
   check(signals.length===1 && signals[0].pan===0 && !waveCueActive,"signal sonore "+[range,hz,signals.length]);
   check(touchActions.jump.textContent==="Saut","Fin du signal de vague");
   check(cue>=0 && foamStrike && health===4 && !touchActions.jump.hasAttribute("data-wave"),"signal "+[range,hz,cue,health,P.y]);
 }
 for(const hz of [20,30,60,90,120]){
   clearAttacks();kraken.hp=5;kraken.timer=.01;
   P.set(kraken.x,.05,kraken.z-3);vy=jumps=attack=inv=spell=0;
   for(let n=0;n<hz;n++){
     if(n===Math.floor(hz*.26))act("jump");
     move(1/hz);
   }
   hud();
   check(foamStrike&&health===4&&halo.visible&&$("boss").textContent.includes("Frappe +1"),"saut de vague "+hz);
   check(loadGame(storage).fight.foam===true,"bonus non enregistré");
   s=loadGame(storage,loadReport);place();start();
   $("panel").querySelector("button").click();
   check(foamStrike,"bonus perdu au retour");
   P.z=kraken.z-5;act("hit");check(foamStrike&&kraken.hp===5,"frappe à vide");
   attack=0;P.z=kraken.z-3;act("hit");
   check(!foamStrike&&kraken.hp===3&&!loadGame(storage).fight.foam,"frappe renforcée "+hz);
   attack=0;act("hit");check(kraken.hp===2,"bonus répété");
 }
 attack=vy=jumps=0;
 P.y=.05;kraken.timer=.01;combat(.02)
 check(shots.length>0,'active wave')
 kraken.hp=1;act('hit')
 check(!stageBoss && !shots.length && !kraken.a.visible,'victory cleanup')
 const victorySave=loadGame(storage);
 check(victorySave.victory===0 && victorySave.step===5,"indice sauvegardé au dernier coup");
 menuBack();
 check(s.step===5 && loadGame(storage).victory==null,"validation du Kraken");
 for(const foe of foes){
   s={step:foe.id?12:4,coins:[2],won:foe.id?[0]:[],pos:[foe.x,.05,foe.z+2.5]};
   place();play();attack=0;combat(0);
   check(stageBoss===foe,"gardien introuvable "+foe.id);
   foe.hp=1;
   act("hit");
   const saved=entries.get("berteSave");
   const message=$("panel").textContent;
   check(s.victory===foe.id && mode==="talk","victoire "+foe.id);
   s=loadGame(storage,loadReport);place();start();
   check(!foe.a.visible && !stageBoss && mode==="talk" && $("panel").textContent===message,"reprise victoire "+foe.id);
   check(entries.get("berteSave")===saved,"réécriture à la reprise");
   if(foe.id%2)menuBack();else $("panel").querySelector("button").click();
   const after=loadGame(storage);
   check(mode==="play" && after.victory==null && after.step===(foe.id?12:5) &&
     after.won.filter(id=>id===foe.id).length===1,"victoire doublée "+foe.id);
 }
 play();s.step=12;s.pos=[18,.05,3];place();
 health=1;attack=spell=inv=0;
 combat(.01);foes[1].timer=.005;
 for(let frame=0;frame<45&&mode==="play";frame++)combat(1/60);
 check(mode==="talk"&&s.pos[0]===0&&s.pos[2]===19,"point de retour");
 check(dist(buddy.position.x,buddy.position.z)<2&&!warningMarks.visible,"retour des jumelles");
 check(!s.fight,"défaite encore en mémoire");
 // Retenter depuis la démo ou le bilan replace les deux partenaires hors du tir.
 for (const f of foes) {
   s={step:f.id ? 12 : 4, pos:[f.x,.05,f.z+1],coins:[2],won:f.id?[0]:[]};
   place();play();combat(0);
   f.hp=1;health=1;dash=.73;attack=.34;inv=.16;
   angle=2.1;pitch=.85;combatView=.8;combatOffset.set(1,0,1);
   loseEncounter(f);
   check(angle===0&&pitch===.38&&!combatView&&!combatOffset.lengthSq(),"caméra de retour "+f.id);
   check(s.view.yaw===0&&s.view.pitch===.38,"vue enregistrée au placard");
   const home=loadGame(storage);
   check(!home.fight&&home.pos[2]===19&&health===5&&dash===0&&attack===0,"repli propre");
   const press=label=>{
     const b=[...$("panel").querySelectorAll("button")].find(b=>b.textContent===label);
     check(b,"Bouton absent "+label);b.click();
   };
   press("Conseil de Timi");
   check(lesson&&!loadGame(storage).fight,"démo au placard");
   if(f.id%2) menuBack();
   press("Retenter");
   const again=loadGame(storage);
   check(mode==="play"&&stageBoss===f&&f.timer===reactionTime&&f.turn===0,"relance "+f.id);
   check(!blocked(P.x,P.z)&&Math.abs(dist(f.x,f.z)-5)<.001,"placement "+f.id);
   check(!shots.length&&!pendingVolley&&health===5&&f.hp===f.max,"début équitable");
   check(again.fight.id===f.id&&again.fight.hearts===5&&again.fight.hp===f.max,"reprise "+f.id);
   check(again.coins[0]===2&&JSON.stringify(again.won)===JSON.stringify(home.won),"butin intact");
   if(buddy.visible)check(dist(buddy.position.x,buddy.position.z)<2,"jumelle éloignée");
   loseEncounter(f);menuBack();
   check(mode==="play"&&!stageBoss&&!loadGame(storage).fight,"rester au placard");
 }
 for(const f of foes){
   s={step:4,pos:[f.x,.05,f.z+(f.id===3?-3:3)],coins:[],won:[]};
   place();play();combat(.01);
   dash=inv=0;
   act("dash");
   const instant=loadGame(storage).fight;
   check(instant?.id===f.id&&instant.dash===.9&&instant.inv===.32,"esquive non enregistrée "+f.id);
   f.hp-=2;health=2;f.timer=.01;combat(.02);
   if(f.id===1)f.timer=2.53;
   const beforeReload=f.timer;
   recharge=f.id%2?2:3;spell=f.id%2?1.5:4.25;inv=.21;attack=.31;dash=.79;
   rememberPosition();
   check(s.fight?.id===f.id,"identité du gardien "+f.id);
   s=restoreProgress(JSON.stringify(s));
   spell=inv=attack=dash=0;recharge=3;
   place();resumeEncounter(f);
   $("panel").querySelector("button").click();
   check(f.timer===beforeReload,"riposte raccourcie "+f.id);
   check(inv===.21&&spell===(f.id%2?1.5:4.25)&&shieldTime()===(f.id%2?0:1.25),"bouclier restauré "+f.id);
   const before=P.clone();
   act("hit");act("dash");
   check(attack===.31&&dash===.79&&dashSlice(.05)===0,"délais restaurés "+f.id);
   move(.05);
   check(P.distanceTo(before)<1e-6&&attack<.31&&dash<.79,"impulsion rejouée "+f.id);
   attack=spell=inv=dash=0;
   act("dash");check(dashSlice(.05)===.05,"esquive suivante "+f.id);
   inv=dash=0;
   check(health===2 && f.hp===f.max-2 && stageBoss===f,"reprise "+f.id);
   check(!shots.length&&!pendingVolley&&f.timer>=1,"temps de réaction "+f.id);
   if(f.id>=2){
     check(f.turn===1,"phase après reprise "+f.id);
     f.timer=.6;combat(.01);hud();
     check($("boss").textContent.includes(warningFor(f.id,1)),"annonce de phase");
     const specs=pendingVolley.specs;
     if(f.id===2)check(specs.length===4&&specs.every(a=>Math.abs(a.angle)>.3),"passage central");
     if(f.id===3)check(specs[0].angle>0,"rayons décalés");
     if(f.id===4)check(Math.abs(specs[0].angle)>1,"grandes courbes");
     f.timer=.001;combat(.01);
     check(shots.every(a=>specs.includes(a.spec))&&shots.length===specs.length,"annonce fidèle");
     rememberPosition();check(!s.fight.phase,"nouveau cycle");
   }
   P.set(0,.05,19);combat(.01);rememberPosition();
   check(!s.fight,"sortie de zone "+f.id);
 }
 // Hors déplacement, pivoter sans modifier l’angle de vue ni la position.
 for(const hz of [20,30,60,120]){
   const f=foes[1];
   s={step:4,coins:[],won:[],pos:[f.x,.05,f.z+4]};place();play();
   hero.rotation.y=-Math.PI+.36;angle=.73;axis=[0,0];dash=attack=0;combat(0);
   for(let i=0;i<hz/2;i++)move(1/hz);
   if(Math.abs(hero.rotation.y+Math.PI-.36*Math.exp(-6))>1e-6 || angle!==.73)throw Error("Pivot "+hz);
   axis=[1,0];move(1/hz);axis=[0,0];
   check(Math.cos(hero.rotation.y-angle-Math.PI/2)>.9999,"Priorité du mouvement");
 }
 // Les salves conservent la même horloge, même quand la cadence
 // ne divise ni la période de tir ni les 1,15 s de préparation.
 for(const f of foes){
   for(const hz of [20,24,30,60,90]){
     s={step:4,coins:[],won:[]};place();play();
     P.set(f.x,2,f.z+(f.id===3?-3:3));
     const period=guardians[f.id].period;
     let volleys=0;
     for(let n=1;n<=Math.ceil((1.15+5*period)*hz);n++){
       combat(1/hz);
       if(f.turn===volleys)continue;
       const elapsed=n/hz-1.15-volleys*period;
       check(elapsed>=-1e-8 && elapsed<1/hz+1e-8,"dérive salve "+[f.id,hz,n,elapsed]);
       check(shots.length>0,"salve absente");
       for(const shot of shots){
         const flight=f.id===0?(shot.radius-.7)/shot.spec.speed:shot.elapsed;
         check(Math.abs(flight-elapsed)<1e-8,"avance du tir "+[f.id,hz,flight,elapsed]);
       }
       volleys++;
     }
     check(volleys===6,"six salves "+[f.id,hz,volleys]);
   }
 }
 // Le septième coup doit tomber à 2,76 s, à une image près.
 for(const hz of [20,24,30,60,90,120])for(const input of ["touch","trigger","key"]){
   const f=foes[4];
   s={step:4,coins:[],won:[],pos:[f.x,.05,f.z+3]};
   place();play();combat(0);
   f.timer=10;attack=0;
   if(input==="touch")held.finger=8;
   if(input==="trigger"){held.trigger=true;pad={axes:[0,0,0,0],buttons:[]};pad.buttons[7]={pressed:true}}
   if(input==="key")keys[defaults.hit]=true;
   act("hit");
   let frames=0;
   while(f.hp>2 && frames<4*hz){move(1/hz);frames++}
   check(Math.abs(loadGame(storage).fight.attack-attack)<1e-8,"Délai sauvegardé après maintien "+[hz,input,attack,loadGame(storage).fight.attack]);
   check(frames===Math.ceil(2.76*hz),"frappes décalées "+[hz,input,frames]);
   held={};keys={};pad=null;
   for(let n=0;n<hz;n++)move(1/hz);
   check(f.hp===2,"frappe après relâchement");
   held.finger=8;move(1/hz);
   check(f.hp===1&&Math.abs(attack-.46)<1e-6,"coup stocké au repos");
   held={};
 }
 // Un appui bref au terme de la recharge vaut un seul coup à portée.
 for(const hz of [20,30,60,90,120])for(const kind of ["bref","tôt","pause","annulé","rotation","loin","sortie","flou"]){
   const f=foes[4];
   s={step:4,coins:[],won:[],pos:[f.x,.05,f.z+3]};
   place();play();combat(0);f.timer=2;
   attack=kind==="tôt"?.121:.119;
   if(kind==="loin")P.z=f.z+5;
   touchFeedback();
   check(touchActions.hit.hasAttribute("data-chain")===(kind!=="tôt"&&kind!=="loin"),"Contour de frappe "+kind);
   const tap=type=>touchActions.hit.dispatchEvent(new PointerEvent(type,{pointerType:"touch",pointerId:11}));
   tap("pointerdown");tap(kind==="annulé"?"pointercancel":"pointerup");
   if(kind==="pause"){pause();play()}
   if(kind==="rotation")window.dispatchEvent(new Event("resize"));
   if(kind==="flou")window.onblur();
   if(kind==="sortie"){P.z=f.z+5;move(1/hz)}
   P.z=f.z+3;
   for(let n=0;n<hz;n++){
     move(1/hz);
     const landed=kind==="bref"&&(n+1)/hz>=.119;
     check(f.hp===f.max-Number(landed),"Frappe anticipée "+[hz,kind,n,f.hp]);
     if(landed&&n===Math.ceil(.119*hz)-1)
       check(Math.abs(loadGame(storage).fight.attack-(.46+.119-(n+1)/hz))<1e-8,"Reprise frappe anticipée");
   }
 }
 // Refus de copie, puis écriture concurrente pendant le bilan.
 const write=storage.setItem;
 for(const key of ["berteBackup","berteSave"]){
   s={step:4,pos:[-18,.05,19],coins:[0],won:[]};
   place();play();combat(0);saveCheckpoint();
   const previous=entries.get("berteSave");
   storage.setItem=(k,v)=>{if(k===key)throw Error("Quota");write(k,v)};
   loseEncounter(foes[0]);
   const retry=$("panel").querySelector("[data-save-retry]");
   check(retry,"reprise manquante "+key);
   storage.setItem=write;
   if(key==="berteBackup"){
     check(!loadGame(storage).fight,"combat encore actif");
     retry.click();
     check(advising&&entries.get(key)===previous,"restauration de la copie");
   }else{
     const other=JSON.stringify({step:12,pos:[0,.05,19],coins:[2],won:[0]});
     entries.set(key,other);
     retry.click();
     check(entries.get(key)===other&&saveStatus.conflict,"écrasement concurrent");
     check($("panel").textContent.includes("Recharger la partie")&&!advising,"conflit invisible");
   }
 }
 if(!gallery)return {counts};
 const studio=new T.Scene();
 studio.background=new T.Color(0x96c1ce);
 studio.add(new T.HemisphereLight(0xfff7ef,0x8078a3,2.1));
 const light=new T.DirectionalLight(0xffe7c1,2.25);
 light.position.set(-3,7,5);studio.add(light);
 for(const f of foes){studio.add(f.a);f.a.position.set((f.id-2)*5,0,0);f.a.visible=true;f.a.scale.setScalar(1);f.a.rotation.set(0,0,0);}
 const lens=new T.OrthographicCamera(-12.5,12.5,2.78,-2.78,.1,100);
 lens.position.set(0,5,19);lens.lookAt(0,1.5,0);
 r.render(studio,lens);
 const photo=$("view").toDataURL("image/jpeg",.94),calls=r.info.render.calls;
 const frames=[];
 if(gallery==="motion")for(let n=0;n<48;n++){
   time=n/24;
   for(const f of foes){
     const t=(time+2-f.id*.12)%2;
     guardianPose(f,clamp((t-.45)/.75,0,1)*(t<=1.2),t>=1.2?t-1.2:Infinity);
   }
   r.render(studio,lens);
   frames.push($("view").toDataURL("image/jpeg",.94));
 }
 for(const f of foes) studio.remove(f.a);
 studio.background=new T.Color(0x302049);
 for(const id of [1,2,3,4]){
   const a=projectileShape(id).clone();
   a.position.set((id-2.5)*6,1.5,0);a.scale.setScalar(id===1?4:7);
   studio.add(a);
 }
 r.render(studio,lens);
 check(r.info.render.calls===4,"un appel par projectile");
 return {counts,photo,calls,frames,ammo:$("view").toDataURL("image/jpeg",.94)};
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
    const { counts, photo, calls, frames, ammo } = await p.evaluate(
      (show) => window.checkCombat(show),
      process.argv.includes("--motion") && gallery ? "motion" : gallery,
    );
    console.log(counts);
    assert.deepEqual(counts, [1, 1, 3, 8, 2]);
    if (gallery) {
      assert.equal(calls, 5);
      frames.forEach((frame,n)=>fs.writeFileSync("/tmp/berte-pose-"+n+".jpg",Buffer.from(frame.split(",")[1],"base64")));
      fs.writeFileSync("/tmp/tirs-berte.jpg", Buffer.from(ammo.split(",")[1],"base64"));
      fs.writeFileSync(
        "/tmp/gardiens-berte.jpg",
        Buffer.from(photo.split(",")[1], "base64"),
      );
      console.log("Galerie 3D dans /tmp/gardiens-berte.jpg");
    }
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
