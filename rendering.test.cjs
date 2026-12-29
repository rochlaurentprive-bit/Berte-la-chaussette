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
window.sample=()=>{
 init();play();time=1;move(1/60);hud();draw(1/60)
 const frame=()=>({calls:r.info.render.calls,triangles:r.info.render.triangles})
 const calm=frame()
 // Les quatre trous doivent être traversants et le centre plein.
 const model=new T.Mesh(buttonBatch.geometry,buttonBatch.material);
 const through=(x,y)=>new T.Raycaster(new V(x,y,1),new V(0,0,-1)).intersectObject(model).length===0;
 if(through(0,0))throw Error("Centre du bouton absent");
 for(const x of [-.104,.104])for(const y of [-.104,.104])
   if(!through(x,y))throw Error("Trou de bouton bouché");
 const inView=stars.filter((a,i)=>a.visible && floor[i].stack.visible && buttonView.containsPoint(a.position));
 if(!inView.length||buttonBatch.count<inView.length||buttonBatch.count>=24)
   throw Error("Filtrage des boutons");
 const size=buttonBatch.count;
 const pin=stars.indexOf(inView[0]);
 s.pin=pin;
 drawButtons();
 const M=new T.Matrix4();
 let scaled=0;
 for(let i=0;i<size;i++){
   buttonBatch.getMatrixAt(i,M);
   if(M.getMaxScaleOnAxis()>1.04){
     if(new V().setFromMatrixPosition(M).distanceTo(stars[pin].position)>.001)
       throw Error("Position du bouton épinglé");
     scaled++;
   }
 }
 if(scaled!==1)throw Error("Le repère doit distinguer un seul bouton");
 const support=floor[pin].stack;
 support.visible=false;
 drawButtons();
 if(buttonBatch.count!==size-1 || !stars[pin].visible || s.pin!==pin)
   throw Error("Bouton flottant ou repère perdu");
 support.visible=true;
 drawButtons();
 if(buttonBatch.count!==size)throw Error("Bouton disparu après rotation");
 delete s.pin;
 stars[pin].visible=false;
 drawButtons();
 if(buttonBatch.count!==size-1)throw Error("Bouton caché encore dessiné");
 stars[pin].visible=true;
 drawButtons();
 const patches=[];
 world.traverse(o=>{if(o.material===badges)patches.push(o)});
 if(patches.length!==1)throw Error("Regroupement des écussons");
 const {position,uv}=patches[0].geometry.attributes;
 const perZone=zones.map(()=>0);
 for(let i=0;i<position.count;i+=4){
   const zone=zoneIndex(position.getX(i),position.getZ(i));
   const col=Math.round((uv.getX(i)+uv.getX(i+3))*1.5-.5);
   const row=Math.round((2-uv.getY(i)-uv.getY(i+3))*1.5-.5);
   if(col+row*3!==zone)throw Error("Écusson de "+zones[zone]);
   perZone[zone]++;
 }
 if(perZone.some(n=>n!==2))throw Error("Tapis incomplet");
 const initial=P.clone();
 const render=r.render;
 r.render=()=>{};
 for(const t of [0,Math.PI/.029,Math.PI/.058]){
   time=t;
   draw(1/60);
   const expected=new T.Object3D(),actual=new T.Matrix4();
   for(let i=0;i<42;i++){
     bubbles.getMatrixAt(i,actual);
     expected.position.set(Math.sin(i*123)*24,(i*1.6+t*.49)%10,Math.cos(i*3)*24);
     expected.scale.setScalar(.09+.31*(i%7)/7);
     expected.updateMatrix();
     if(actual.elements.some((v,k)=>v!==Math.fround(expected.matrix.elements[k])))throw Error("Bulle "+i+" à "+t);
   }
   const day=.5+.5*Math.cos(t*.029);
   const fog=new T.Color(0x504877).lerp(new T.Color(0xffe4cf),day);
   const skyLight=new T.Color(0x9898ff).lerp(new T.Color(0xfff0db),day);
   if(!scene.fog.color.equals(fog)||!sky.color.equals(skyLight))throw Error("Éclairage jour/nuit");
   if(!P.equals(initial)||!sun.position.equals(P.clone().add(new V(-9,15,7))))throw Error("Décalage du personnage");
 }
 r.render=render;time=1;
 const canvas=$("view"),button=$("stick");
 const original=canvas.width,stickSize=button.getBoundingClientRect().width;
 for(let i=0;i<90;i++)if(quality.sample(.05))resize();
 if(canvas.width!==Math.floor(original*.76)||button.getBoundingClientRect().width!==stickSize||cam.aspect!==innerWidth/innerHeight)throw Error("Rendu mobile réduit");
 draw(1/60);
 for(let i=0;i<780;i++)if(quality.sample(1/60))resize();
 if(canvas.width!==original)throw Error("Retour à la définition initiale");
 burst(P);move(1/60);hud();draw(1/60)
 const action=frame()
 thread.visible=false;r.render(scene,cam)
 const trailCalls=action.calls-frame().calls
 for(const particle of spark)particle.visible=false;
 s.step=9;s.pos=[0,.05,15];place();move(1/60);hud();draw(1/60);
 const lagoon=frame();
 if(scene.fog.color.getHex()!==0x9fe5ff)throw Error("Couleur du lagon");
 s.step=12;s.won=[0,1];place();startDuel(foes[1]);move(1/60);hud();draw(1/60);
 const battle=frame();
 endDuel("quit");
 s.step=3;s.pos=[-18,.05,2.6];place();play();hud();
 inspectPorthole();
 const tapPocket=(index,slide=false)=>{
   draw(.05);
   const shot=washPanel?washScene:portholeScene;
   const point=new V(0,1.08,.24).applyAxisAngle(new V(0,0,1),shot.wheel.rotation.z-index*tau/3);
   point.project(shot.eye);
   const event={isPrimary:true,pointerType:"touch",pointerId:4,button:0,
     clientX:(point.x+1)*innerWidth/2,clientY:(1-point.y)*innerHeight/2};
   const emit=type=>$("overlay").dispatchEvent(new PointerEvent(type,event));
   emit("pointerdown");
   if(slide){
     event.clientX+=32;emit("pointermove");
     event.clientX-=32;
   }
   emit("pointerup");
 };
 const stableFrame=(drawShot=drawPorthole)=>{
   const render=r.render;
   let draws=0;
   r.render=()=>draws++;
   for(let n=0;n<120;n++)drawShot(1/60);
   r.render=render;
   return draws;
 };
 draw(.05);
 if(stableFrame()!==0)throw Error("Hublot redessiné à l’arrêt");
 invalidateStillScenes();
 if(stableFrame()!==1)throw Error("Reprise du hublot");
 resize();
 if(stableFrame()!==1)throw Error("Format du hublot");
 invalidateStillScenes();draw(.05);
 tapPocket(1,true);
 if(s.pocket!==0)throw Error("Accrochage pendant un glissement");
 const wheelGesture=(angle,end="pointerup",coalesced=false)=>{
   const shot=portholeScene;
   const send=(type,a)=>{
     const point=new V(-2.25*Math.sin(a),2.25*Math.cos(a),.24).project(shot.eye);
     $("overlay").dispatchEvent(new PointerEvent(type,{
       isPrimary:true,pointerType:"touch",pointerId:6,button:0,
       clientX:(point.x+1)*innerWidth/2,clientY:(1-point.y)*innerHeight/2
     }));
   };
   const before=s.pocket, initial=shot.wheel.rotation.z;
   send("pointerdown",0);
   if(!coalesced) {
     send("pointermove",angle);
     if(Math.abs(shot.wheel.rotation.z-initial-angle)>.002||s.pocket!==before)
       throw Error("La rotation ne suit pas le doigt ou enregistre trop tôt");
   }
   if(end==="sleep")invalidateStillScenes();
   send(end==="sleep"?"pointerup":end,angle);
   stableFrame();
 };
 for(const end of ["pointercancel","lostpointercapture","sleep"]){
   wheelGesture(1,end);
   if(s.pocket!==0||studioPress)throw Error("Annulation du tambour "+end);
 }
 wheelGesture(.35);
 if(s.pocket!==0)throw Error("Petit mouvement validé");
 wheelGesture(-1.1);
 if(s.pocket!==2)throw Error("Rotation horaire");
 wheelGesture(1.1,"pointerup",true);
 if(s.pocket!==0)throw Error("Rotation inverse sans mouvement intermédiaire");
 for(const i of [2,0,1]){
   tapPocket(i);
   if(s.pocket!==i)throw Error("Choix du logement "+i);
   const shot=portholeScene;
   const render=r.render;r.render=()=>{};
   for(let n=0;n<65;n++)drawPorthole(1/60);
   r.render=render;
   if(stableFrame()!==0)throw Error("Rotation non terminée");
   if(Math.abs(Math.sin(shot.wheel.rotation.z-i*tau/3))>.002)throw Error("Arrêt du tambour");
   tapPocket(i);
   if(!s.examinedPocket)throw Error("Inspection directe "+i);
 }
 if(!s.coldWash)throw Error("Étiquette perdue");
 menuBack();
 if(insideWasher||s.pocket!=null||s.step!==3)throw Error("Quitter le hublot");
 s.step=5;play();puzzle();draw(.05);
 if(!washPanel || mode!=="talk" || stableFrame(drawWash)!==0)throw Error("Mémoire du lavage");
 for(const button of $("panel").querySelectorAll("button")){
   button.focus();stableFrame(drawWash);
   const target=washScene.tokens[button.dataset.wash];
   if(washScene.cursor.visible!==!!target || target && washScene.cursor.position.distanceTo(target.position)>.001)
     throw Error("Curseur du programme");
 }
 tapPocket(0,true);
 if(s.program)throw Error("Un balayage a choisi le savon");
 for(const i of [0,1]){
   tapPocket(i);
   if(s.program!==i+1)throw Error("Choix du symbole "+i);
   stableFrame(drawWash);
   if(!washScene.checks[i].visible || stableFrame(drawWash)!==0)throw Error("Fin de rotation");
   invalidateStillScenes();if(stableFrame(drawWash)!==1)throw Error("Réveil du lavage");
   resize();if(stableFrame(drawWash)!==1)throw Error("Format du lavage");
   tapPocket(i);
   if(!washPanel || s.program!==i+1)throw Error("Symbole déjà validé");
 }
 tapPocket(2);
 if(washPanel || s.program!==3)throw Error("Trois symboles");
 delete s.program;play();s.step=3;
 teddyVisit("thanks",play);
 const frames=stableFrame(drawTeddy);
 if(frames<84||frames>85||stableFrame(drawTeddy)!==0)throw Error("Repos de Nounours");
 if(teddyStudio.timiEyes.scale.y>.1||teddyStudio.eyes.scale.y>.1)throw Error("Yeux ouverts");
 invalidateStillScenes();
 if(stableFrame(drawTeddy)!==1)throw Error("Réveil de Nounours");
 resize();
 if(stableFrame(drawTeddy)!==1)throw Error("Recadrage de Nounours");
 teddyVisit("question",play);
 draw(.02);
 if(teddyStudio.timiEyes.scale.y<.99||teddyStudio.badge.visible)throw Error("Nouvelle visite");
 // Le cadre se déplace sans réanimer les cartes ni faire tourner le GPU au repos.
 play();s.step=12;s.side=true;playPairs();
 const picks=$("panel").querySelectorAll("button");
 for(const index of [0,2,5,6,3]){
   picks[index].focus();
   if(stableFrame(drawPairs)!==1)throw Error("Nombre de rendus du curseur "+index);
   const cursor=pairStudio.cursor;
   if(cursor.visible!==(index<6)||index<6&&cursor.position.x!==pairStudio.tiles[index].pivot.position.x)
     throw Error("Position du curseur "+index);
   if(stableFrame(drawPairs)!==0)throw Error("Curseur redessiné au repos");
 }
 menuBack();
 // Le défilé ne change ni la tenue ni la progression avant validation.
 play();s.step=12;s.side=true;s.costume=0;s.stitches=3;focus="jose";
 const outfitBefore=JSON.stringify(s);
 tryOutfit();draw(.05);
 const rack=fittingRoom;
 const turn=(type,x,id=10)=>$("overlay").dispatchEvent(new PointerEvent(type,{
   isPrimary:true,pointerId:id,button:0,clientX:x,clientY:55,pointerType:"touch"
 }));
 turn("pointerdown",100);turn("pointermove",356);
 if(Math.abs(rack.yaw-pi)>.01)throw Error("Demi-tour au doigt");
 turn("pointercancel",356);
 if(studioPress||rack.target!==0)throw Error("Rotation annulée");
 turn("pointerdown",100);turn("pointerup",356);
 if(Math.abs(rack.target-pi)>.01)throw Error("Déplacement groupé");
 turn("pointerdown",100);turn("pointermove",175);
 invalidateStillScenes();turn("pointerup",175);
 if(studioPress||Math.abs(rack.target-pi)>.01)throw Error("Veille pendant l’essayage");
 const oldPad=pad;
 pad={axes:[0,0,.19,0]};
 drawFitting(.05);
 if(Math.abs(rack.target-pi)>.01)throw Error("Dérive du défilé");
 pad.axes[2]=1;
 const previousYaw=rack.yaw;
 drawFitting(.05);
 if(Math.abs(rack.target-previousYaw-.15)>.0001)throw Error("Stick droit du défilé");
 pad=oldPad;
 for(let i=0;i<12;i++)flipNote(1);
 if(rack.models.length!==4||rack.model!==rack.models[0]||rack.models.filter(o=>o.visible).length!==1)
   throw Error("Réutilisation des tenues");
 if(JSON.stringify(s)!==outfitBefore)throw Error("Essai enregistré sans validation");
 menuBack();
 if(fitting)throw Error("Sortie du défilé");
 s.medals=[0,1,2,3,4];
 tryOutfit();flipNote(-1);draw(.05);
 if(rack.models.length!==5||rack.model!==rack.models[4]||!rack.model.userData.bow.visible)
   throw Error("Tenue étoilée ou nœud absent");
 menuBack();cartMemory("cart",play);draw(.05);
 const cart=frame();
 menuBack();
 s.joseLine=6;s.gift="lunettes";joseTalk(6,true);draw(.05);
 const trio=frame();
 return {calm,action,trailCalls,lagoon,battle,cart,trio}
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
    const result = await p.evaluate(() => sample());
    console.log(result);
    // Marges pour les décors sans revenir au coût initial des trois scènes.
    for (const [scene, draws, faces] of [
      ["calm", 89, 350000],
      ["lagoon", 52, 155000],
      ["battle", 45, 265000],
      ["cart", 16, 55000],
      ["trio", 35, 95000],
    ]) {
      assert.ok(result[scene].calls <= draws, scene + " trop de lots");
      assert.ok(result[scene].triangles <= faces, scene + " trop de triangles");
      assert.ok(result[scene].triangles > (scene==="cart" ? 35000 : 80000), scene + " décor absent");
    }
    assert.equal(result.trailCalls, 1);
    assert.ok(
      result.action.calls > result.calm.calls &&
        result.action.calls - result.calm.calls <= 2,
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
