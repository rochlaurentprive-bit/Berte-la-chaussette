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
 const geometry=[],originalCord=cord;
 cord=(parent,color,points,radius)=>{
    if(color===0x904039)geometry.push(points);
    return originalCord(parent,color,points,radius);
 };
 const entries=new Map();storage={getItem:k=>entries.get(k)??null,setItem:(k,v)=>entries.set(k,v)};loadGame(storage,loadReport);window.sounds={};init();play();
 s={step:12,won:[0,1,2,3,4],coins:[],side:false};
 const check=(ok,message)=>{if(!ok)throw Error(message)};
 cord=originalCord;
 check(geometry.length===2,"deux câbles");
 geometry.forEach((points,i)=>points.forEach(([x,y,z],k)=>{
   const expected=railHeight(cables[i],k/(points.length-1))+cableHeight;
   check(Math.abs(y-expected)<1e-6,"écart câble et chariot "+[i,x,z,y-expected]);
 }));
 let crossings=0,rides=0,starts=0;
 const descents=[];
 const launches=[];
 sound=(key,pan,volume,endPan)=>{
   if(key==="descent"){
     check(endPan===0,"Descente décentrée à la réception");
     descents.push(pan);
   }
   if(key==="slide"||key==="swish")launches.push({key,pan,endPan});
 };
 const witnesses=[[0,0],timi.at,...neighbours.map(({mission,at})=>at??missions[mission])];
 for(const [x,z] of witnesses){
   for(let i=0;i<8;i++){
     angle=pi*i/4;
     P.set(x-1.7*Math.cos(angle),.05,z+1.7*Math.sin(angle));
     if(blocked(P.x,P.z))continue;
     positionTwin();
     const p=buddy.position;
     check(!blocked(p.x,p.z)&&Math.abs(dist(p.x,p.z)-1.7)<.001,"Départ de Berte");
     for(const [wx,wz] of witnesses)check(Math.hypot(p.x-wx,p.z-wz)>1,"Berte superposée au témoin "+[wx,wz]);
     starts++;
   }
 }
 check(starts>=32,"Couverture des témoins");
 // La caméra pouvait placer Berte entre Micheline et le gardien dès
 // la première image après une fermeture Android.
 const exploration=s;
 for(const f of foes.slice(1)){
   for(let i=0;i<8;i++){
     const x=f.x+(f.id===4?3:0);
     const z=f.z+(f.id===4?0:f.id===3?-3:3);
     s={step:12,won:[0],coins:[],pos:[x,.05,z],view:{yaw:i*pi/4,pitch:.5},
       fight:{id:f.id,hp:3,hearts:2}};
     place();resumeEncounter(f);menuBack();
     const p=buddy.position,dx=f.x-P.x,dz=f.z-P.z;
     const side=Math.abs((p.x-P.x)*dz-(p.z-P.z)*dx)/Math.hypot(dx,dz);
     check(stageBoss===f&&f.hp===3&&health===2,"Combat non restauré "+f.id);
     check(side>1.6&&!blocked(p.x,p.z)&&!witnessAt(p.x,p.z),"Couloir obstrué "+[f.id,i,side]);
     check(p.y===ground(p.x,p.z)&&!twinWalls.some(w=>crosses(P,p,w)),"Placement de Berte "+[f.id,i]);
     const at=p.clone();move(1/30);
     check(p.distanceTo(at)<.01,"Déplacement brusque à la reprise "+[f.id,i]);
     // La caméra peut faire un demi-tour sans déplacer les deux sœurs.
     angle += pi;
     saveCheckpoint();s=loadGame(storage,loadReport);
     check(s.fight?.id===f.id&&s.fight.hp===3&&s.fight.hearts===2,"Cœurs perdus");
     place();resumeEncounter(f);menuBack();
     check(buddy.position.distanceTo(at)<.01&&P.distanceTo(new V(x,.05,z))<.01,
       "Les jumelles ont changé de côté "+[f.id,i,angle]);
   }
 }
 s=exploration;place();play();
 angle=0;
 // Lorsque Micheline marche vers Berte contre un bord, sa sœur doit
 // pouvoir se décaler au lieu de rester à l’intérieur de sa silhouette.
 let escapes=0;
 for(const hz of [20,30,60,90]){
   const dt=1/hz;
   const escape=(x,z,dx,dz)=>{
     if(blocked(x,z)||blocked(x+dx,z+dz))return;
     P.set(x+dx,ground(x+dx,z+dz),z+dz);
     positionTwin();
     const p=buddy.position;
     p.set(x,ground(x,z),z);
     for(let i=0;i<hz*2;i++){
       const prev=p.clone();
       followTwin(dt);
       check(!blocked(p.x,p.z)&&Math.max(Math.abs(p.x),Math.abs(p.z))<=28,"Sortie du décor");
       check(Math.hypot(prev.x-p.x,prev.z-p.z)<=8*dt+.0001,"Glissade trop rapide");
       check(!twinWalls.some(w=>crosses(prev,p,w)),"Coin traversé");
     }
     check(dist(p.x,p.z)>1.55&&dist(p.x,p.z)<1.75,"Jumelles coincées "+[hz,x,z,dx,dz,p.x,p.z]);
     escapes++;
   };
   for(const sign of [-1,1]){
     escape(28*sign,12,-.4*sign,0);
     escape(28*sign,12,0,0);
     escape(4,28*sign,0,-.4*sign);
     escape(28*sign,28,-.4*sign,-.4);
   }
   for(const wall of twinWalls){
     const z=(wall.top+wall.bottom)/2;
     if(Math.abs(wall.right)<27)escape(wall.right+.001,z,.4,0);
   }
 }
 check(escapes>=32,"Nombre de dégagements "+escapes);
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
   // Traverser la pile de la pince puis revenir en sens inverse.
   for(const sign of [-1,1]){
     s.pos=[-4,.05,4+sign*5];place();
     positionTwin();buddy.position.set(-4,.05,4-sign*5);
     let peak=0,ascending=false,descending=false;
     for(let i=0;i<3*hz;i++){
       const prev=buddy.position.clone();
       followTwin(dt);animateTwin(dt);
       const p=buddy.position;
       check(p.y>=ground(p.x,p.z)-1e-6,"Berte dans les serviettes "+[hz,p.toArray()]);
       check(Math.abs(p.y-prev.y)<10*dt+.14,"variation verticale "+[hz,p.y,prev.y]);
       peak=Math.max(peak,p.y);
       ascending||=twinVy>1;
       descending||=twinVy< -1;
     }
     check(ascending&&descending&&peak>1.6&&dist(buddy.position.x,buddy.position.z)<2&&twinVy===0,"saut de Berte "+[hz,peak,twinVy]);
     draw(dt);
     check(twinShadow.visible&&Math.abs(twinShadow.position.y-.069)<.001,"ombre de Berte");
   }
   for(const rail of rails){
     s.pos=[rail.x+.75,.05,rail.z];place();hud();
     check(focus==="rail","Départ inaccessible");
     check($("prompt").textContent.includes("Vers "+zones[zoneIndex(rail.u,rail.v)]),"Destination manquante");
     if(hz===30){
       angle=0;pitch=.38;draw(dt);
       check(railBadge.visible && railBadge.children.length===1,"Médaillon de départ");
       const view=$("view"), bounds=view.getBoundingClientRect();
       const ndc=railBadge.position.clone().project(cam);
       check(Math.abs(ndc.x)<1 && Math.abs(ndc.y)<1,"Départ hors cadre");
       const point={pointerType:"touch",pointerId:17,button:0,
         clientX:bounds.left+(ndc.x+1)*bounds.width/2,
         clientY:bounds.top+(1-ndc.y)*bounds.height/2};
       const capture=view.setPointerCapture;
       view.setPointerCapture=()=>{};
       view.onpointerdown(point);
       view.onpointerup({...point,clientX:point.clientX+12});
       check(!riding,"Départ en tournant la caméra");
       view.onpointerdown(point);view.onpointercancel(point);
       check(!riding,"Départ après annulation");
       // Deux autres doigts restent appuyés quand les commandes disparaissent.
       const captureStick=stick.setPointerCapture, captured=stick.hasPointerCapture;
       stick.setPointerCapture=()=>{};
       stick.hasPointerCapture=()=>true;
       const rect=stick.getBoundingClientRect();
       const thumb={pointerId:15,clientX:rect.right,clientY:rect.y+rect.height/2};
       stick.onpointerdown(thumb);
       touchActions.hit.onpointerdown({pointerId:16});
       check(sprinting && held.finger===16,"Appuis avant embarquement");
       view.onpointerdown(point);view.onpointerup(point);
       view.setPointerCapture=capture;
       stick.onpointermove(thumb);
       stick.onpointerdown({...thumb,pointerId:18});
       touchActions.hit.onpointerdown({pointerId:19});
       check(!sprinting && !axis[0] && !axis[1] && stickPointer===null &&
         held.finger==null,"Commandes masquées encore actives");
       stick.setPointerCapture=captureStick;stick.hasPointerCapture=captured;
       check(riding?.id===rails.indexOf(rail),"Départ tactile "+rails.indexOf(rail));
       hud();draw(dt);
       check(!railBadge.visible,"Médaillon en vol");
     } else act("use");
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
       if(steps===Math.round(hz*.5/.43)){
         const original=[angle,pitch];
         draw(dt);
         const faces=[P,buddy.position].map(p=>p.clone().add(new V(0,1.25,0)).project(cam));
         check(faces.every(f=>Math.abs(f.x)<.88&&Math.abs(f.y)<.75 && Math.abs(f.z)<1),"Hors cadre");
         check(Math.abs(faces[0].x-faces[1].x)>.18,"Visages superposés");
         const axisYaw=Math.atan2(cam.position.x-(P.x+buddy.position.x)/2,cam.position.z-(P.z+buddy.position.z)/2);
         check(Math.cos(axisYaw-railYaw())>.999,"Orientation du son");
         if(hz===30){
           const view=railYaw();
           drag={id:7,x:40,y:60,startX:40,startY:60};
           $("view").onpointermove({pointerId:7,clientX:43,clientY:62});
           check(!riding.manual,"Tremblement sur la tyrolienne");
           $("view").onpointermove({pointerId:7,clientX:49,clientY:60});
           drag=null;
           check(riding.manual && angle<view && angle>view-.2,"Saut de vue tactile");
         }else check(original[0]===angle&&original[1]===pitch,"Orientation du joueur modifiée");
       }
       if(steps===hz){
         act("jump");act("dash");act("pause");
         check(mode==="menu"&&s.pos.every((n,i)=>n===saved[i]),"Reprise en plein vol");
         check(s.ride?.id===rails.indexOf(rail)&&s.ride.t===riding.t,"Sens du câble");
         const point=P.clone(),fraction=riding.t;
         const wheel=trolley.userData.wheel, second=twinTrolley.userData.wheel;
         const turns=wheel.rotation.x;
         check(turns>second.rotation.x && second.rotation.x>0,"rotation des poulies");
         check(Math.abs(turns*wheelRadius-riding.t*Math.hypot(rail.u-rail.x,rail.v-rail.z))>.1,"courbure du câble");
         check(wheel.children.length===1&&second.children.length===1,"lots des poulies");
         s=loadGame(storage,loadReport);place();start();
         check(mode==="play" && riding?.t===fraction && P.distanceTo(point)<.001,"Reprise sur le câble");
         check(trolley.visible && twinTrolley.visible,"Chariots à la reprise");
         check(wheel.rotation.x===turns,"poulie à la reprise");
       }
     }
     check(!s.ride && !trolley.visible && !twinTrolley.visible && !$("book").hidden && !$("mobile").hidden,"Fin du trajet");
     check(peak>3 && !riding && !jumps && dash<=0,"Descente");
     check(!s.flight && P.y===ground(P.x,P.z),"Faux saut à l’arrivée");
     check(dist(rail.u,rail.v)<.01 && !blocked(P.x,P.z),"Arrivée");
     check(dist(buddy.position.x,buddy.position.z)<2.6,"Berte oubliée au départ");
     check(Math.hypot(s.pos[0]-rail.u,s.pos[2]-rail.v)<.01,"Arrivée non enregistrée");
     rides++;
     check(descents.length===rides&&Math.abs(descents.at(-1))<=.58,"son de descente "+rides);
   }
 }
 // Une caméra tournée après le départ ne doit pas replacer Berte à l’opposé.
 for (const rail of rails){
   s={step:12,pos:[rail.x,.05,rail.z],won:[0,1,2,3,4],coins:[]};
   place();play();hud();act("use");
   const [clip,roll]=launches.slice(-2),launchCount=launches.length;
   check(clip.key==="swish" && clip.endPan===0 &&
     Math.abs(clip.pan-stereoPan(P,dockPoints.get(rail),angle))<1e-6,"Déclic au mât");
   check(roll.key==="slide" && roll.pan===0 &&
     Math.abs(roll.endPan-.68*stereoPan(P,{x:rail.u,z:rail.v},angle))<1e-6,"Panorama du câble");
   // La WebView peut disparaître entre le toucher et la première image.
   const docked=P.clone(),other=buddy.position.clone();
   s=loadGame(storage,loadReport);
   check(s.ride?.t===0 && s.ride.id===rails.indexOf(rail),"Départ perdu avant la première image");
   place();start();
   check(riding?.t===0 && trolley.visible && twinTrolley.visible,"Attache après reprise immédiate");
   check(docked.distanceTo(P)<1e-6 && other.distanceTo(buddy.position)<1e-6,"Position initiale modifiée");
   check(launches.length===launchCount,"Déclic répété au chargement");
   travel(.12);releaseRailCamera();angle+=pi;
   const twin=buddy.position.clone(),player=P.clone();
   saveCheckpoint();s=loadGame(storage,loadReport);place();start();
   check(riding?.manual&&P.distanceTo(player)<1e-6,"reprise manuelle au départ");
   check(buddy.position.distanceTo(twin)<1e-6,"Berte déplacée au départ");
   const startYaw=railYaw();
   $("guide").click();
   check(cameraTurn && railYaw()===startYaw,"saut au recentrage");
   for(let n=0;n<24;n++)move(1/60);
   const heading=Math.atan2(rail.x-rail.u,rail.z-rail.v);
   check(Math.abs(Math.cos(railYaw()-heading)-Math.cos(.65))<1e-6 && !cameraTurn,"cadrage des jumelles");
   travel(1.3);
   const after=descents.length;
   saveCheckpoint();s=loadGame(storage,loadReport);place();start();travel(3);
   check(descents.length===after && launches.length===launchCount,"double son après reprise");
 }
 // La carte tourne avec la caméra. Le mode réduit garde le son du câble.
 const mapContext=$("radar").getContext("2d"),rotateMap=mapContext.rotate;
 let mapRotation;
 mapContext.rotate=function(a){mapRotation=a;rotateMap.call(this,a)};
 for(const rail of rails){
   s={step:12,pos:[rail.x,.05,rail.z],won:[0,1,2,3,4],coins:[]};
   place();play();hud();act("use");travel(1.12);
   radar([rail.u,rail.v]);
   check(mapRotation===railYaw() && Math.abs(mapRotation-angle)>.01,"Radar désaligné sur le câble");
   const view=angle,tilt=pitch;
   cfg.reduceMotion=true;
   draw(.016);radar([rail.u,rail.v]);
   check(railBlend()>.95 && railCameraBlend()===0,"Fondu du câble");
   check(mapRotation===view && railYaw()===view,"Rotation involontaire");
   check(Math.abs(cam.position.distanceTo(P.clone().add(new V(0,1.04,0)))-8.1)<.01,"Zoom involontaire");
   saveCheckpoint();s=loadGame(storage,loadReport);place();start();
   check(Math.cos(railYaw()-view)>.99999,"Rotation à la reprise");
   stepCamera(1);turnCamera(1/120);
   check(!cameraTurn && riding.manual && Math.abs(pitch-tilt)<.0001 && Math.cos(angle-view-pi/4)>.99999,"Rotation directe");
   centerCamera();turnCamera(1/120);
   check(!cameraTurn && Math.abs(pitch-.38)<.001,"Recentrage direct");
   travel(3);cfg.reduceMotion=false;
 }
 mapContext.rotate=rotateMap;
 // Aller vers le témoin puis retour vers le placard en suivant le fil.
 const choose=label=>{const button=[...$("panel").querySelectorAll("button")].find(b=>b.textContent===label);check(button,"Trajet absent "+label);button.click()};
 for(const [step,pos,index] of [[1,[0,.05,20],0],[11,[-14,.05,-13],2]]){
   s.step=step;s.pos=pos;delete s.view;place();play();hud();
   tripMap();choose("Tyrolienne");
   check(shortcut?.rail===rails[index],"Mauvais câble "+step);
   const resume=()=>{s=loadGame(storage,loadReport);place();start();hud()};
   resume();
   check(shortcut?.rail===rails[index]&&guideTarget()===shortcut.via,"Détour perdu à la reprise");
   tripMap();choose("À pied");
   resume();
   check(!s.detour&&!shortcut,"Détour annulé réapparu");
   check(guideTarget()===missions[step],"Annulation du détour");
   tripMap();choose("Tyrolienne");
   cameraTurn=null;angle=0;
   let boarded=false;
   for(let n=0;n<480;n++){
     hud();
     if(focus==="main")break;
     if(focus==="rail" && shortcut){act("use");boarded=true;}
     if(!riding){
       const [x,z]=guideTarget();
       const point=directions(x,z)[0];
       const length=Math.max(.1,dist(point.x,point.z));
       axis=[(point.x-P.x)/length,(point.z-P.z)/length];
     }
     time+=1/30;move(1/30);
   }
   axis=[0,0];
   check(!s.detour,"Détour après arrivée");
   check(boarded && !shortcut && focus==="main" && s.step===step,"Trajet incomplet "+step+" "+P.toArray());
   check(!cableOption(objective(),2),"Câble proposé à destination");
 }
 s.step=0;s.pos=[rails[0].x,.05,rails[0].z];place();hud();
 act("use");move(.03);hud();
 check(riding && trolley.visible && !twinTrolley.visible && !buddy.visible,"Traversée en solo");
 const yaw=angle;pad={axes:[0,0,1,0],buttons:[]};move(.03);
 check(angle!==yaw&&riding.manual,"Caméra manette sur la tyrolienne");
 pad=null;
 const chosen=angle;
 act("pause");s=loadGame(storage,loadReport);place();start();
 check(riding.manual&&Math.abs(angle-chosen)<1e-6,"Caméra manuelle après reprise");
 act("center");
 for(let n=0;n<12;n++)move(1/30);
 check(Math.cos(angle-Math.atan2(riding.x-riding.u,riding.z-riding.v))>.999,"R3 en solo");
 console.log("Dégagements vérifiés",escapes);
 return {crossings,rides,starts};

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
    assert.deepEqual(result, { crossings: 15, rides: 12, starts: 52 });
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
