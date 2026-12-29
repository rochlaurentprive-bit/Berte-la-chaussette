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
window.checkCollection=()=>{
 init();
 // Vérifier chaque pièce et les deux rangées de commandes sans dépendre
 // du nombre de boutons trouvés ni de la présence d’une tyrolienne.
 for (const partial of [false,true]) {
   const coins=partial ? stars.flatMap((_,i)=>i%2 ? [i] : []) : [];
   s=restoreProgress(JSON.stringify({step:12,won:[0,1,2,3,4],coins,side:true,pos:[0,.05,14]}));
   place();play();tripMap();
   const seen=new Set();
   for(let step=1;step<=zones.length;step++){
     const room=(zoneIndex(P.x,P.z)+step)%zones.length;
     cycleRoom(1);
     const ids=stars.flatMap(({position},i)=>!coins.includes(i)&&zoneIndex(position.x,position.z)===room ? [i] : []);
     if(!!cyclePin !== (ids.length>1))throw Error("Sélection pièce "+room);
     if(!ids.length) continue;
     for(let n=0;n<ids.length;n++){
       const id=Number($("panel").querySelector(".tripInfo > b").textContent.split("· ")[1])-1;
       if(!ids.includes(id)||seen.has(id))throw Error("Repère incorrect "+id);
       seen.add(id);
       if(cyclePin){
         $("nextPin").focus();menuKey(13);
         const guide=$("panel").querySelector(".tripChoices button:last-child")||$("panel").querySelector(":scope > button");
         if(guide!==document.activeElement)throw Error("Trajet inaccessible "+id);
         cyclePin(1);
       }
     }
   }
   if(seen.size!==24-coins.length||s.pin!=null)throw Error("Aperçus "+seen.size);
   play();
 }
 // Chaque bouton doit rester accessible depuis le placard, même après
 // une autre collecte en chemin. Le trajet est suivi à pied, sans téléportation.
 for(const [pin,star] of stars.entries()){
   s=restoreProgress(JSON.stringify({step:12,won:[0,1,2,3,4],pin,side:true,pos:[0,.05,14]}));
   place();play();hud();
   const goal=objective();
   if(goal[0]!==star.position.x||goal[1]!==star.position.z)throw Error("Mauvais bouton "+pin);
   for(let frame=0;frame<800 && s.pin!=null;frame++){
     if(objective()!==goal)throw Error("Repère perdu "+pin);
     const node=directions(goal[0],goal[1])[0],l=dist(node.x,node.z);
     axis=[(node.x-P.x)/Math.max(.1,l),(node.z-P.z)/Math.max(.1,l)];
     const cue=touchActions.jump.hasAttribute("data-climb");
     const expected=$("quest").textContent.includes("Saute sur la pile")&&!jumps;
     if(cue!==expected || touchActions.jump.textContent!==(expected?"Saute !":"Saut"))
       throw Error("Aide tactile du bouton "+pin+" · "+$("quest").textContent+" · "+touchActions.jump.textContent);
     if(cue)act("jump");
     time+=1/30;move(1/30);hud();
   }
   if(s.pin!=null||!s.coins.includes(pin))throw Error("Repère inaccessible "+JSON.stringify({pin,goal,P}));
 }
 axis=[0,0];
 s=restoreProgress(JSON.stringify({step:12,won:[0,1,2,3,4],pos:[0,.05,14]}));
 place();play();hud();
 if(focus==="main") throw Error("Interview fantôme");
 const dt=1/30;
 let hints=0;
 for(let frame=0;frame<10000;frame++){
   const target=objective();
   if(!target)break;
   const [x,z,,who]=target;
   if(who==="José" && focus==="jose"){
     interact();menuBack();hud();
     if(!s.side)throw Error("Tenue absente");
     continue;
   }
   const node=directions(x,z)[0],l=dist(node.x,node.z);
   axis=[(node.x-P.x)/Math.max(.1,l),(node.z-P.z)/Math.max(.1,l)];
   if($("quest").textContent.includes("Saute")&&!jumps){
     act("jump");hints++;
   }
   time+=dt;move(dt);hud();
   if(objective() && (guidance.toX!==objective()[0] || guidance.toZ!==objective()[1])) throw Error("Ancienne direction");
   if(s.coins.some(i=>stars[i].visible)) throw Error("Bouton toujours visible");
   if(frame===9999) throw Error(JSON.stringify({target,P,node,coins:s.coins}));
 }
 draw(dt);radar(objective());
 if(!hints||thread.visible||marker.visible||$("guide").textContent||!$("quest").textContent.includes("Tout trouvé")) throw Error("Fin de collecte");
 book();
 if([...$("panel").querySelectorAll("div")].some(el=>el.textContent.includes("★"))||!$("panel").textContent.includes("Tout trouvé")) throw Error("Carnet");
 play();
 // Les conversations actualisent la position et le regard, sans attribuer de récompense.
 const progress=({pos,view,flight,...rest})=>JSON.stringify(rest);
 const before=progress(s);
 const entries=new Map();
 storage={getItem:k=>entries.get(k)??null,setItem:(k,v)=>entries.set(k,v)};
 loadGame(storage,loadReport);
 for(const neighbour of neighbours){
   const [x,z]=neighbour.at??missions[neighbour.mission];
   const actor=actors[neighbour.mission];
   if(neighbour.mission===0 && (!actor.visible||actor.position.x!==x||actor.position.z!==z||blocked(x,z)||ground(x,z)>.1))throw Error("Position Albert");
   P.set(x,ground(x,z+1.6),z+1.6);hud();
   if(focus!==neighbour||$("prompt").hidden)throw Error("Témoin hors de portée "+neighbour.label);
   if(neighbour.mission===0){hero.position.copy(P);positionTwin();pitch=1.15;}
   act("use");
   if(!P.equals(new V(...s.pos))||s.view?.pitch!==pitch||s.view?.yaw!==angle%tau)throw Error("Position de l’entretien "+neighbour.label);
   if(neighbour.mission===0){
     draw(dt);
     const faces=[actor,hero,buddy].map(person=>person.position.clone().add(new V(0,1.3,0)).project(cam));
     if(faces.some(v=>Math.abs(v.x)>.92||v.y<-.12||v.y>.92))throw Error("Cadrage "+JSON.stringify(faces));
     if(Math.cos(buddy.rotation.y-Math.atan2(x-buddy.position.x,z-buddy.position.z))<.99)throw Error("Regard de Berte");
     pitch=.38;
   }
   const lines=neighbour.lines();
   if(lines.length!==visitLength(neighbour.mission,s.bestRings))throw Error("Nombre de répliques");
   for(const [index,[speaker,line]] of lines.entries()){
     const raw=entries.get("berteSave");
     s=loadGame(storage,loadReport);
     if(s.visit?.line!==index || s.visit.mission!==neighbour.mission)throw Error("Reprise "+neighbour.label+" "+index+" "+raw);
     focus=null;play();place();start();
     if(focus!==neighbour || entries.get("berteSave")!==raw)throw Error("Relecture destructive "+neighbour.label);
     if(!resumeInfo().includes(neighbour.label))throw Error("Accueil "+neighbour.label);
     if(neighbour.mission===8){
       draw(dt);
       const recorded=speaker==="Gérard"||line.includes("vagues");
       if(!onAir || studio.guest!==studio.phone || studio.waves.some(w=>w.visible)!==recorded)throw Error("Répondeur "+speaker);
     }
     if(mode!=="talk"||$("panel").querySelector("h2").textContent!==speaker||!$("panel").textContent.includes(line))throw Error("Entretien "+speaker);
     menuBack();
   }
   if(neighbour.mission===8){
     const originalSound=sound,originalRender=r.render;
     let steps=0;
     sound=key=>{if(key==="right")steps++};
     r.render=()=>{};
     for(const hz of [20,60,90]){
       interview(timeoMessage,1,neighbour);
       if(voicemail)throw Error("Ressac dans la maison");
       steps=0;
       for(let i=0;i<2*hz;i++)drawStudio(1/hz);
       if(steps!==3)throw Error("Pas de Timéo "+[hz,steps]);
       finishVisit();
     }
     for(const [index,[name,line]] of timeoMessage.entries()){
       interview(timeoMessage,index,neighbour);
       const raw=entries.get("berteSave");
       s=loadGame(storage,loadReport);play();place();start();
       if(!s.visit?.timeo||s.visit.line!==index||entries.get("berteSave")!==raw||
          !$("panel").textContent.includes(line)||$("panel").querySelector("h2").textContent!==name)
         throw Error("Message perdu "+index);
       steps=0;
       for(let i=0;i<40;i++)drawStudio(.05);
       if(steps||studio.waves.some(w=>w.visible)!==(index<2))throw Error("Reprise du combiné "+index);
     }
     finishVisit();
     sound=originalSound;r.render=originalRender;
   }
   if(loadGame(storage).visit)throw Error("Entretien terminé mais non effacé");
   if(mode!=="play"||progress(s)!==before)throw Error("Progression modifiée "+progress(s)+" "+before);
 }
 // Un aperçu est propre au plateau. L’écusson cousu doit aussi apparaître
 // dans la chambre et le quiz, mais jamais dans le souvenir de l’enquête.
 const shirt=actors[1];
 const hasBadge=(model,motif)=>model.getObjectByName("signature:"+motif)?.visible;
 for(const motif of ["chaton","fleur"]){
   s.signature=motif;
   place();play();
   if(!hasBadge(shirt,motif))throw Error("Tee-shirt sans écusson");
   const other=motif==="chaton"?"fleur":"chaton";
   signShirt(other);draw(dt);
   if(!hasBadge(studio.guest,other)||hasBadge(studio.guest,motif)||hasBadge(shirt,other))
     throw Error("Aperçu du tee-shirt");
   guestRound(play,2);draw(dt);
   if(!hasBadge(studio.guest,motif)||hasBadge(studio.guest,other))throw Error("Écusson du quiz");
   witness("intro",play);draw(dt);
   if(hasBadge(witnessScene.trio[0],motif))throw Error("Écusson avant les retrouvailles");
 }
 delete s.signature;place();play();hud();
 // Le costume du plateau suit le souvenir, sans déplacer José dans le monde.
 const josePosition=companion.position.clone();
 const gift=s.gift;
 let presenter;
 for(const item of ["chemise","lunettes"]){
   s.gift=item;
   joseLive(play,"cadeau");draw(dt);
   if(studio.reporter.visible||!studio.jose.visible||studio.guest!==studio.jose)throw Error("Plateau de José");
   if(presenter&&presenter!==studio.jose)throw Error("Double invité");
   presenter=studio.jose;
   const gifts=presenter.userData.gifts;
   if(!gifts[item].visible || gifts.lunettes.visible===gifts.chemise.visible)throw Error("Costume "+item);
   $("panel").querySelector("button").click();draw(dt);
   if(!$("panel").textContent.includes(item)||presenter.userData.arms[1].rotation.z<.8)throw Error("Réplique "+item);
   menuBack();
   if(mode!=="play"||!companion.position.equals(josePosition))throw Error("Retour du direct");
 }
 if(gift===undefined)delete s.gift;else s.gift=gift;
 if(progress(s)!==before)throw Error("Carnet modifié par le direct");
 const albert=neighbours.find(n=>n.mission===0);
 const drawScene=r.render;
 r.render=()=>cam.updateMatrixWorld();
 for(let i=0;i<16;i++){
   const a=i*pi/8;
   const [x,z]=albert.at;
   P.set(x+2*Math.sin(a),.05,z+2*Math.cos(a));
   hero.position.copy(P);
   buddy.position.set(P.x+1.7*Math.cos(a),.05,P.z-1.7*Math.sin(a));
   hud();act("use");draw(dt);
   if(Math.cos(Math.atan2(cam.position.x-x,cam.position.z-z)-actors[0].rotation.y)<.3)throw Error("Albert de dos");
   const screen=[actors[0],hero,buddy].map(person=>person.position.clone().add(new V(0,1.25,0)).project(cam).x).sort((a,b)=>a-b);
   if(screen[0]<-.92 || screen[2]>.92 || screen[1]-screen[0]<.10 || screen[2]-screen[1]<.10)throw Error("Silhouettes "+i+" "+screen);
   const view=cam.position.clone();menuBack();draw(dt);
   if(Math.abs(Math.atan2(cam.position.x-(x+P.x)/2,cam.position.z-(z+P.z)/2)-Math.atan2(view.x-(x+P.x)/2,view.z-(z+P.z)/2))>.001)throw Error("Changement de côté");
   finishVisit();
   if(s.visit || loadGame(storage).visit)throw Error("Entretien d’Albert non clôturé");
 }
 r.render=drawScene;
 if(!albert.lines()[0][1].includes("caddie"))throw Error("Souvenir du caddie");
 s.medals=[0,1,2,3,4];
 if(!albert.lines()[4][1].includes("cinq étoiles"))throw Error("Réaction aux étoiles");
 delete s.medals;
 P.set(0,3,1.6);hud();
 if(focus==="jose")throw Error("José en plein saut");
 P.y=.05;hero.position.copy(P);positionTwin();hud();
 for(const gift of ["chemise","lunettes"]){
   s.gift=gift;showGift();const snapshot=progress(s);
   act("use");draw(dt);
   const click=(label)=>{
     const button=[...$("panel").querySelectorAll("button")].find(b=>b.textContent===label);
     if(!button)throw Error("Choix manquant "+label);
     button.click();
   };
   if(!$("panel").textContent.includes(gift))throw Error("Cadeau de José");
   click("La carte de Tahiti");draw(dt);
   if(!viewingCard||postcardSet.gift!==gift)throw Error("Carte de José");
   const cardSave=entries.get("berteSave");
   click("Retourner");draw(dt);
   const sheet=postcardSet.sheet;
   if(!sheet?.visible||postcardSet.luggage.visible||postcardSet.guest.visible||postcardSet.shade.visible||
      Object.values(postcardSet.gifts).some(g=>g.visible))throw Error("Verso encombré");
   flipNote(-1);draw(dt);
   if(sheet.visible||!postcardSet.luggage.visible||!postcardSet.guest.visible||!postcardSet.gifts[gift].visible)
     throw Error("Cadeau perdu au recto");
   flipNote(1);draw(dt);
   if(sheet!==postcardSet.sheet||entries.get("berteSave")!==cardSave)throw Error("Verso recréé ou enregistré");
   click("Retour chez José");draw(dt);
   if(viewingCard||focus!=="jose")throw Error("Retour de Tahiti");
   click("Faire la paire ?");
   for(const voice of ["Micheline","José","Micheline","Berte","José"]){
     draw(dt);
     if($("panel").querySelector("h2").textContent!==voice)throw Error("Réplique de "+voice);
     if(voice==="Berte"){
       if(!joseSpeaking)throw Error("Plateau de José absent");
       for(let i=0;i<18;i++)draw(dt);
       if(joseScene.twins[1].userData.arms[1].rotation.z<1.2)throw Error("Invitation de Berte absente");
     }
     menuBack();
   }
   if(mode!=="play"||progress(s)!==snapshot)throw Error("Progrès après la visite");
 }
 const reporter=neighbours.find(n=>n.mission===6);
 for(const gift of ["lunettes","chemise"]){
   s.gift=gift;
   const lines=reporter.lines();
   if(!lines[1][1].includes(gift)||!lines[2][1].includes("vingt-quatre"))throw Error("Souvenir de Tahiti");
 }
 delete s.gift;
 s.bestRings=11;
 if(reporter.lines().length!==3)throw Error("Interview prématurée");
 s.bestRings=12;
 const extra=reporter.lines();
 if(extra.length!==7||!extra[3][1].includes("hublot")||!extra.at(-1)[1].includes("vingt-quatre"))throw Error("Interview du sprint");
 delete s.bestRings;
 s.won=[0,1,2,4];place();play();hud();
 if(objective()[3]!==foes[3].name)throw Error("Gardien absent");
 s.timi=true;s.apology="delivered";P.set(timi.at[0],.05,timi.at[1]+1.5);positionTwin();hud();
 if(focus!==timi)throw Error("Timi absent");
 const snapshot=progress(s);
 const chooseTimi=label=>[...$("panel").querySelectorAll("button")].find(b=>b.textContent===label).click();
 act("use");chooseTimi("Un conseil ?");
 if(!$("panel").textContent.includes(guardians[3].tip))throw Error("Conseil du dernier gardien");
 menuBack();act("use");chooseTimi("Le micro de Timi");
 for(const [line,name] of ["Timi","Berte","Micheline","Berte","Timi"].entries()){
   const saved=loadGame(storage);
   if(saved.visit?.mission!=="timi"||saved.visit.line!==line)throw Error("Micro perdu "+line);
   if(mode!=="talk"||$("panel").firstElementChild.textContent!==name)throw Error("Micro "+name);
   menuBack();
 }
 if(mode!=="play"||progress(s)!==snapshot)throw Error("L’entretien a changé l’enquête");
 s.won.push(3);act("use");
 if($("panel").textContent.includes("Un conseil ?"))throw Error("Conseil après victoire");
 menuBack();
 window.visitLayouts=()=>{
   resize();
   const check=()=>{
     const panel=$("panel"),top=panel.getBoundingClientRect().top;
     if(top<Math.min(60,innerHeight*.28)||panel.scrollHeight>panel.clientHeight+1||
       panel.scrollWidth>panel.clientWidth+1||[...panel.querySelectorAll("button")].some(b=>b.offsetHeight<48))
       throw Error(JSON.stringify([innerWidth,innerHeight,top,panel.scrollHeight-panel.clientHeight,panel.innerText]));
   };
   s.bestRings=12;
   const render=r.render;
   r.render=()=>cam.updateMatrixWorld();
   for(const visitor of [...neighbours,timiMicro]){
     const [x,z]=visitor.at??missions[visitor.mission];
     P.set(x,.05,z+1.6);focus=visitor===timiMicro?timi:visitor;
     hero.position.copy(P);positionTwin();
     const lines=visitor.lines();
     for(let i=0;i<lines.length;i++){
       interview(lines,i,visitor,true);check();
       if(!onAir){
         draw(dt);
         const top=$("panel").getBoundingClientRect().top;
         const face=visitor.mission===3 ? new V(-18,6.83,-1.3) : new V(x,visitor === timiMicro ? .8 : 1.35,z);
         for(const v of [face,hero.position.clone().add(new V(0,1.2,0)),buddy.position.clone().add(new V(0,1.2,0))]){
           v.project(cam);
           const pixel=innerHeight*(1-v.y)/2;
           if(Math.abs(v.x)>.95||pixel<2||pixel>top-2)
             throw Error("Visage masqué "+JSON.stringify([innerWidth,visitor.label,i,v.x,pixel,top]));
         }
       }
     }
     menuBack();
     if(!onAir){
       draw(dt);
       if(cam.zoom!==1||cam.view?.enabled)throw Error("Zoom de visite encore actif");
     }
   }
   r.render=render;
 };
 window.portraitAlbert=()=>{
   resize();
   const visitor=neighbours.find(n=>n.mission===0);
   P.set(visitor.at[0],.05,visitor.at[1]+1.6);
   hero.position.copy(P);positionTwin();focus=visitor;
   interview(visitor.lines(),0,visitor,true);
   draw(dt);
 };
 return {coins:s.coins.length,side:s.side};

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
    const result = await p.evaluate(() => window.checkCollection());
    for(const [width,height] of [[320,200],[360,203],[533,300],[360,640],[320,720]]){
      await p.setViewportSize({width,height});
      await p.evaluate(()=>window.visitLayouts());
    }
    await p.setViewportSize({width:360,height:640});
    await p.evaluate(()=>window.portraitAlbert());
    if(process.argv.includes("--galerie")){
      await p.screenshot({path:"/tmp/Berte-Albert-portrait.jpg",quality:95});
    }
    const session=await p.context().newCDPSession(p);
    const swipe=async (from,to)=>{
      const box=await p.locator("#panel p").boundingBox();
      const y=Math.round(box.y+box.height/2);
      for(const [type,touchPoints] of [["touchStart",[{x:from,y}]],["touchMove",[{x:to,y}]],["touchEnd",[]]])
        await session.send("Input.dispatchTouchEvent",{type,touchPoints});
    };
    await swipe(245,115);
    assert.equal(await p.innerText("#panel h2"),"Berte");
    await swipe(115,245);
    assert.equal(await p.innerText("#panel h2"),"Albert");
    await swipe(115,245);
    assert.equal(await p.innerText("#panel h2"),"Albert");
    console.log(result);
    assert.deepEqual(result, { coins: 24, side: true });
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
