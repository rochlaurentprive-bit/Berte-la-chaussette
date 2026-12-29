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
window.walkBeach=()=>{
 const entries=new Map();
 const soundsAtPickup=[];
 const emit=sound;
 sound=(...args)=>{
   if(args[0]==="ring"||args[0]==="treasure")soundsAtPickup.push(args);
   emit(...args);
 };
 storage={getItem:k=>entries.get(k)??null,setItem:(k,v)=>entries.set(k,v)};
 loadGame(storage,loadReport);
 init();
 const check=(ok,message)=>{if(!ok)throw Error(message)};
 const click=label=>{
   const button=[...$("panel").querySelectorAll("button")].find(b=>b.textContent===label);
   check(button,"Absent "+label);
   button.click();
 };
 for(const hz of [20,30,60,90]){
   s=restoreProgress(JSON.stringify({step:12,coins:[2],won:[0,1,2,3,4],pin:23,
      gift:"chemise",signature:"chaton",pos:[0,.05,20],view:{yaw:.52,pitch:.46}}));
   place();play();hud();
   const dest=objective(), option=cableOption(dest,pathLength(directions(...dest)));
   check(option,"Tyrolienne du retour");
   chooseRoute(option);
   const home=P.clone(), detour=JSON.stringify(s.detour);
   book();click("Épilogue");click("Tahiti");click("Partir avec Berte");
   check(!buddy.visible&&ocean.visible&&!world.visible,"Berte seule sur la plage");
   // La valise se trouve sur le trajet. Un appui ne doit pas effacer le repère.
   const departure=P.clone();
   P.set(0,.05,15);hud();
   check(focus===beachReturn,"valise absente");
   act("use");
   check(s.beachTrip && mode==="menu" && $("panel").textContent.includes("Gérard"),"départ involontaire");
   check(loadGame(storage).beachTrip.pos[2]===15,"position de la valise");
   menuBack();
   check(mode==="play" && P.z===15 && !s.shells,"annulation du retour");
   P.copy(departure);hud();
   book();click("Voir le plan");
   cycleRoom(1);
   click("Retour");click("Continuer");
   check(objective()[2].startsWith("Corail"),"Aperçu modifié sans validation");
   book();click("Voir le plan");
   const alternate = hz >= 60;
   if (alternate) {
     const box=$("trip").getBoundingClientRect();
     $("trip").onclick({clientX:box.left+box.width*(.5+12*12/640),clientY:box.top+box.height*(.5-15*12/640)});
   }
   click("Me guider");
   s=loadGame(storage,loadReport);
   check(s.beachTrip.pin===(alternate ? 2 : undefined)&&s.pin===23,"Repères indépendants");
   place();start();hud();
   const startPoint=P.clone(), initialYaw=angle, initialPitch=pitch;
   const routeBefore=JSON.stringify([s,objective()]);
   P.set(-10.5,.05,0);hud();
   check(focus===pickups[1] && shellAction()==="Cadrer","coquillage hors itinéraire");
   for(const key of ["center","hit"]){
     angle=.4;act(key);
     for(let frame=0;frame<hz/2;frame++)turnCamera(1/hz);
     check(Math.abs(angle-(pi/2-1.26))<1e-6,"cadrage de Lavande "+key);
     check(JSON.stringify([s,objective()])===routeBefore,"repère de la carte modifié");
     $("guide").click();
     for(let frame=0;frame<hz/2;frame++)turnCamera(1/hz);
     const node=directions(...objective())[0];
     check(Math.cos(angle-Math.atan2(P.x-node.x,P.z-node.z))>.999,"retour au cap");
   }
   P.copy(startPoint);angle=initialYaw;pitch=initialPitch;hud();
   check(shellAction()==="Suivant","fin du détour");
   let count=0;
   for(const id of (alternate ? [2,0,1,-1] : [0,1,2,-1])){
     const goal=objective();
     const from=P.clone(), yaw=angle, tilt=pitch;
     P.set(goal[0]+2.1,.05,goal[1]);
     hud();
     check(!shellCircle.visible,"repère hors de portée");
     check(!focus && $("guide").textContent.includes("m"),"Guidage interrompu avant "+id);
     centerCamera();
     for(let frame=0;frame<hz/2;frame++)turnCamera(1/hz);
     check(Math.sin(angle)>.99,"Visée latérale prématurée "+id);
     angle=yaw; pitch=tilt; P.copy(from); hud();
     for(let n=0;n<16*hz;n++){
       const node=directions(goal[0],goal[1])[0];
       const x=node.x-P.x,z=node.z-P.z, length=Math.max(.1,Math.hypot(x,z));
       axis=[(x*Math.cos(angle)-z*Math.sin(angle))/length,(z*Math.cos(angle)+x*Math.sin(angle))/length];
       time+=1/hz;move(1/hz);hud();
       check(!blocked(P.x,P.z)&&!stageBoss,"Obstacle ou combat");
       if(focus?.shell===id)break;
     }
     axis=[0,0];
     check(focus?.shell===id,JSON.stringify({hz,id,goal,P,focus}));
     check(shellCircle.visible===(id>=0),"couronne sur la valise");
     if(id>=0){
       check($("prompt").textContent.includes("Ramasser "+shellSpots[id][2]),"nom de la trouvaille");
       check(shellCircle.children.length===1 && shellCircle.position.x===goal[0] &&
         shellCircle.position.z===goal[1],"couronne déplacée");
     }
     centerCamera();
     for(let frame=0;frame<hz/2;frame++)turnCamera(1/hz);
     const side = Math.abs(Math.sin(angle - Math.atan2(P.x-goal[0],P.z-goal[1])));
     check(side>.85,"Cadrage latéral");
     soundsAtPickup.length=0;
     const quota=hz===60 && id>=0;
     const write=storage.setItem;
     if(quota) storage.setItem=(k,v)=>{if(k==="berteSave")throw Error("Quota");write(k,v)};
     const pan=id>=0?stereoPan(P,shellModels[id].position,angle):0;
     if (id>=0 && hz===30) {
       draw(.016);
       const aim=shellModels[id].position.clone();
       aim.y+=.42;
       aim.project(cam);
       const rect=$("view").getBoundingClientRect();
       const e={clientX:rect.x+rect.width*(1+aim.x)/2,clientY:rect.y+rect.height*(1-aim.y)/2};
       // Placer un accessoire entre le doigt et la cible. Quand il est
       // rangé, sa géométrie existe encore mais ne doit plus capter le geste.
       const accessory = new T.Group();
       const blocker = new T.Mesh(new T.BoxGeometry(.5,.5,.5),new T.MeshBasicMaterial());
       accessory.add(blocker);
       hero.add(accessory);
       accessory.position.copy(hero.worldToLocal(aim.clone().unproject(cam).lerp(cam.position,.5)));
       accessory.updateMatrixWorld(true);
       check(!tapNearbyActor(e),"Accessoire visible traversé");
       const contact={object:blocker};
       blocker.material.visible=false;
       check(!visibleContact(contact),"Matériau masqué");
       blocker.material.visible=true;
       blocker.material.transparent=true;
       blocker.material.opacity=0;
       check(!visibleContact(contact),"Matériau transparent");
       blocker.material.opacity=1;
       check(visibleContact(contact),"Matériau opaque");
       accessory.visible=false;
       check(tapNearbyActor(e),"Accessoire caché bloque le coquillage "+id);
       hero.remove(accessory);
       blocker.geometry.dispose();
       blocker.material.dispose();
     } else act("use");
     if(id===-1)break;
     check(!shellCircle.visible,"repère après collecte");
     check(!shellModels[id].visible && s.shells.length===++count,"Collecte "+id);
     if(quota){
       const notice=$("panel").querySelector("[data-pending-progress]");
       check(notice && !saveStatus.progress,"Avertissement absent");
       drawShellGallery(.016);
       const model=shellGallery.model;
       storage.setItem=write;
       retryPendingSave();
       check(saveStatus.progress&&!notice.isConnected&&model===shellGallery.model&&shellGallery.width===0,
         "Reprise après quota");
     }
     const [cue]=soundsAtPickup;
     check(soundsAtPickup.length===1 && cue[0]===(count===3?"treasure":"ring") &&
       cue[1]===pan && cue[3]===0,"panoramique de collecte "+[id,hz,cue,pan]);
     const point=P.clone();
     s=loadGame(storage,loadReport);
     check(s.beachTrip&&s.beachTrip.pin===undefined&&s.pos[2]===20&&s.pin===23&&s.gift==="chemise","Sauvegarde distincte");
     place();start();hud();
     check(P.distanceTo(point)<.001&&!shellModels[id].visible,"Reprise "+id);
     check(mode==="talk"&&inspectingShell&&s.beachTrip.found===id&&soundsAtPickup.length===1,"Dialogue restauré "+id);
     check(shellGallery.model===shellGallery.models[id],"Modèle de la trouvaille");
     if(count===2) menuBack(); else click("Continuer");
     check(mode==="play"&&!inspectingShell&&loadGame(storage).beachTrip.found===undefined,"Dialogue terminé");
     if(count===1 && hz===30){
       P.set(0,.05,15);hud();act("use");
       check($("panel").textContent.includes("1 / 3"),"compteur du retour");
       click("Rentrer");
       check(mode==="play"&&!s.beachTrip&&home.distanceTo(P)<.001,"Retour anticipé");
       s=loadGame(storage,loadReport);
       check(s.shells.length===1&&!s.beachTrip&&s.pin===23,"Collecte partielle conservée");
       place();start();hud();
       book();click("Épilogue");click("Tahiti");click("Partir avec Berte");
       check(!shellCircle.visible,"repère après collecte");
     check(!shellModels[id].visible,"Coquillage déjà trouvé au premier voyage");
     }
   }
   check(world.visible&&buddy.visible&&!s.beachTrip&&home.distanceTo(P)<.001,"Retour à la maison");
   check(Math.abs(angle-.52)<.001&&pitch===.46,"Caméra du retour");
   check(JSON.stringify(s.detour)===detour && shortcut && s.pin===23,"Trajet perdu");
   check(loadGame(storage).shells.length===3&&s.signature==="chaton","Souvenirs");
   const choice=hz===20 ? 0 : hz===30 ? 1 : 2;
   if(choice) flipNote(choice===1 ? 1 : -1);
   drawShellScene(3);
   check(reunionScene.inHand.position.x>0,"Passage avant confirmation");
   for(let line=0;line<4;line++){
     check(reunionPart==="shell" && reunionScene.line===line,"Dialogue "+line);
     s=loadGame(storage,loadReport);
     check(s.shellLine===line && (s.shellGift??0)===choice,"Réplique et modèle enregistrés");
     if(line===1){
       drawShellScene(.6);
       check(Math.abs(reunionScene.inHand.position.x)<.12,"Trajectoire après confirmation");
     }
     play();place();start();
     check(reunionPart==="shell"&&reunionScene.line===line&&Number.isFinite(reunionScene.t),"Réplique restaurée");
     drawShellScene(.05);
     check(reunionScene.inHand===reunionScene.shells[choice]&&
       (reunionScene.inHand.position.x<0)===(line>0),"Reprise du modèle offert "+choice);
     menuBack();
   }
   check(mode==="play"&&!reunionPart&&loadGame(storage).shellHeard,"Fin du dialogue");
   book();click("Épilogue");click("Tahiti");click("Mes coquillages");
   const savedShells=JSON.stringify(s);
   const oldPad=pad, render=r.render;
   let calls=0;
   r.render=()=>calls++;
   for (const id of s.shells) {
     const shot=shellGallery;
     check(shot.model===shot.models[id],"ordre de collecte");
     const model=shot.model;
     check(model!==shellModels[id] && model.children.length===1 &&
       model.children[0].geometry===shellModels[id].children[0].geometry,"géométrie partagée");
     const bounds=new T.Box3().setFromObject(model);
     check(Math.abs(bounds.min.y-.29)<.001,"contact du socle");
     pad={axes:[0,0,.6,0],buttons:[]};
     for(let n=0;n<hz;n++)drawShellGallery(1/hz);
     check(Math.abs(shot.yaw-1.5)<.0001,"rotation au stick "+hz);
     pad=null;
     const before=calls;
     drawShellGallery(1/hz);
     check(calls===before,"rendu immobile");
     flipNote(1);
   }
   r.render=render;pad=oldPad;
   menuBack();
   check(!inspectingShell && JSON.stringify(s)===savedShells,"collection altérée");
   click("Partir avec Berte");
   book();click("Rentrer à la maison");
   check(mode==="play"&&!reunionPart,"Ne pas imposer la relecture");
 }
 // Sur la même page, les vrais modèles de la maison reprennent la main.
 const view=$("view");
 view.setPointerCapture=()=>{};
 const tap=(x,y,z,slide=0)=>{
   const aim=new V(x,y,z).project(cam);
   const rect=view.getBoundingClientRect();
   const e={pointerId:2,pointerType:"touch",clientX:rect.x+rect.width*(1+aim.x)/2,
     clientY:rect.y+rect.height*(1-aim.y)/2};
   view.onpointerdown(e);
   view.onpointerup({...e,clientX:e.clientX+slide});
 };
 for(const [step,pos,point,title] of [
   [0,[1.6,.05,15],[.38,1.6,14],"Albert le pantalon"],
   [3,[-16.5,.05,2],[-18,3,-1.1],"Bernadette"],
 ]){
   s=restoreProgress(JSON.stringify({step,pos}));
   place();play();hud();draw(.016);
   check(focus==="main"&&washerModel.rotation.y===0,"Interlocuteur proche et machine fixe");
   tap(...point,21);
   check(mode==="play","Glissement sans dialogue");
   angle=0;pitch=.38;draw(.016);
   tap(...point);
   check(mode!=="play"&&$("panel").textContent.includes(title),"Contact "+title);
 }
 return shellModels.length;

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
    const result = await p.evaluate(() => window.walkBeach());
    console.log("Tahiti à 20, 30, 60 et 90 Hz, deux ordres de collecte, retour anticipé et reprise validés");
    assert.equal(result, 3);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
