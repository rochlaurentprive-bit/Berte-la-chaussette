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
window.checkCamera=()=>{
 init();play();
 function check(ok,message){if(!ok)throw Error(message)}
 check(furniture.length===5,"missing furniture")
 let raw;
 storage={getItem:key=>key==="berteSave"?raw:null,setItem:(key,val)=>{if(key==="berteSave")raw=val}};
 angle=2*pi+.53;pitch=.8;
 for(const n of [1,2]){
   act("jump");move(.05);saveCheckpoint();
   const h=P.y,velocity=vy;
   s=loadGame(storage,loadReport);place();
   check(Math.abs(angle-.53)<1e-6&&pitch===.8,"orientation après reprise");
   check(P.y===h&&jumps===n&&vy===velocity,"saut après reprise "+n);
 }
 act("jump");check(vy<8.6,"troisième saut interdit");
 for(let i=0;i<90;i++)move(1/60);
 saveCheckpoint();
 check(!JSON.parse(raw).flight&&jumps===0,"atterrissage");
 angle=0;pitch=.38;
 for(const {position:p} of stars){
   check(!blocked(p.x,p.z),"inaccessible button "+p.toArray())
   check(Math.abs(p.x)<=28 && Math.abs(p.z)<=28,"out of bounds")
 }
 for(const f of foes) check(!blocked(f.x,f.z),f.name)
 for(const [i,[x,z]] of missions.entries())if(i!==9&&i!==10)
   check(!blocked(x,z),"mission "+i)
 for(const [x,z] of [[-18,-3],[7,24],[-7,24],[0,-23],[18,22]]){
   check(blocked(x,z),"solid")
   P.set(x,.05,z);safeSpawn()
   check(!blocked(P.x,P.z),"invalid corrected spawn")
 }
 // Deux étagères se croisent à une ancienne position de sauvegarde.
 const checkSpawns=walls=>{
   for(const {left,right,top,bottom} of walls)
     for(const x of [left+.01,(left+right)/2,right-.01])
       for(const z of [top+.01,(top+bottom)/2,bottom-.01]){
         const limit=world.visible?houseLimit:23;
         if(Math.max(Math.abs(x),Math.abs(z))>limit)continue;
         P.set(x,4,z);safeSpawn();
         const corrected=P.clone();
         check(!blocked(P.x,P.z)&&P.y===ground(P.x,P.z)&&
           Math.max(Math.abs(P.x),Math.abs(P.z))<=limit,"reprise bloquée "+[x,z]);
         safeSpawn();
         check(P.equals(corrected),"reprise instable");
       }
 };
 checkSpawns(twinWalls);
 const walls=twinWalls.length;
 twinWalls.push({left:-7,right:7,top:18.8,bottom:19.2},
   {left:-.2,right:.2,top:12,bottom:26});
 P.set(0,3,19);safeSpawn();
 check(!blocked(P.x,P.z)&&dist(0,19)<.4&&P.y===ground(P.x,P.z),"sortie en diagonale");
 const restored=P.clone();
 safeSpawn();
 check(P.equals(restored),"reprise stable");
 twinWalls.length=walls;
 for(const x of [13,15.5,18,20.5,23]){
   for(const z of [-24,-25]){
     check(blocked(x,z),"tronc ou bac traversable");
     P.set(x,.05,z);safeSpawn();
     check(!blocked(P.x,P.z)&&dist(x,z)<2,"reprise au jardin");
     check(routeObstacles().some(w=>x>w.left&&x<w.right&&z>w.top&&z<w.bottom),"guidage jardin");
   }
   check(!blocked(x,-27)&&!blocked(x,-23),"passages jardin");
 }
 P.set(4,.05,24);keys={KeyD:true}
 for(let i=0;i<30;i++)move(1/60)
 check(P.x>5 && P.x<=5.1,"shelf collision "+P.x)
 const shelf=twinWalls.find(w=>w.left>4&&w.left<6&&w.top<24&&w.bottom>24);
 for(const offset of [0,.025,.11]){
   P.set(shelf.left-offset,.05,24);
   guidance=null;
   const path=directions(shelf.right+1,24);
   let previous=P;
   for(const next of path){
     check(!crosses(previous,next,shelf),"fil à travers l’étagère "+offset);
     previous=next;
   }
 }
 for(const hz of [20,30,60,120]){
   P.set(shelf.left-.31,.05,24);dash=1;keys={KeyD:true};
   for(let i=0;i<hz/10;i++)move(1/hz);
   check(!blocked(P.x,P.z)&&Math.abs(shelf.left-P.x)<.01,"écart au meuble à "+hz+" Hz : "+P.x);
   const start=P.z;keys.KeyW=true;move(1/hz);
   check(!blocked(P.x,P.z)&&P.z<start,"glissement bloqué "+hz);
 }
 dash=0;keys={}
 let count=0
 for(const x of [-28,0,28])for(const z of [-28,0,28]){
   P.set(x,.05,z)
   const aim=P.clone();aim.y+=1
   for(let i=0;i<72;i++)for(let tilt of [.12,.38,1.15]){
     const yaw=i*pi/36
     positionCamera(aim,yaw,8.1,tilt)
     const v=cam.position.clone().sub(aim)
     check(Math.abs(cam.position.x)<=29.251&&Math.abs(cam.position.z)<=29.251,"wall")
     check(Math.abs(v.x*Math.cos(yaw)-v.z*Math.sin(yaw))<1e-6,"yaw")
     check(v.length()>4.6,"distance")
     count++
   }
 }
 for(const {object,box} of furniture){
   const center=box.getCenter(new V())
   P.set(center.x,.05,box.min.z-1)
   const aim=P.clone();aim.y+=1
   positionCamera(aim,0,8,.2);check(!object.visible,"occlusion")
   positionCamera(aim,pi,8,.2);check(object.visible,"restore")
 }
 check(hanging.length===34&&laundryMeshes.length===2,"linge suspendu");
 for(const z of [-10,11]){
   const aim=new V(0,1.05,z-5);
   P.set(0,.05,z-5);
   positionCamera(aim,0,8,.7);
   check(laundryMeshes.every(o=>o.count===33),"une seule serviette dans le champ");
   const revision=laundryMeshes[0].instanceMatrix.version;
   positionCamera(aim,0,8,.7);
   check(laundryMeshes[0].instanceMatrix.version===revision,"caméra fixe");
   P.z=z+3;
   positionCamera(aim,0,8,.7);
   check(laundryMeshes.every(o=>o.count===34),"Micheline dégagée");
   buddy.visible=true;buddy.position.set(0,.05,z-5);
   positionCamera(aim,0,8,.7);
   check(laundryMeshes.every(o=>o.count===33),"linge devant Berte");
   buddy.visible=false;P.z=z-5;
   positionCamera(aim,0,8,.18);
   check(laundryMeshes.every(o=>o.count===34),"vue sous la corde");
 }
 for(const side of [-1,1]){
   const rack=furniture.find(f=>f.box.containsPoint(new V(side*7,3,24)));
   const size=rack.box.getSize(new V());
   check(size.distanceTo(new V(3,8,9))<.001,"Le rangement dépasse du placard");
   check(rack.object.children.length===2,"Lots de tissu et de bois");
   const faces=rack.object.children.reduce((sum,o)=>sum+o.geometry.index.count/3,0);
   check(faces<6000,"Coût du rangement "+faces);
 }
 const washer=furniture.find(f=>f.box.containsPoint(new V(-18,1,-3)));
 const edge=washer.box.max.x;
 function skim(offset){
   P.set(edge+offset,.05,washer.box.min.z-1);
   positionCamera(P.clone().add(new V(0,1,0)),0,8,.2);
   return washer.object.visible;
 }
 check(!skim(.1),"épaule masquée au bord de Bernadette");
 check(!skim(.31),"clignotement de Bernadette");
 check(skim(.65)&&skim(.31),"retour de Bernadette");
 // L’épaule de Micheline passe, mais le bord du meuble masque encore Berte.
 P.set(edge+.78,.05,washer.box.min.z-1);
 const pairAim=P.clone().add(new V(0,1,0));
 positionCamera(pairAim,0,8,.2);
 check(washer.object.visible,"test initial du bord");
 buddy.position.copy(P);buddy.position.x-=1.64;buddy.visible=true;
 positionCamera(pairAim,0,8,.2);
 check(!washer.object.visible,"Berte cachée derrière Bernadette");
 buddy.visible=false;positionCamera(pairAim,0,8,.2);
 check(washer.object.visible,"meuble absent après départ de Berte");
 stageBoss={a:buddy};positionCamera(pairAim,0,8,.2);
 check(!washer.object.visible,"gardien caché par le meuble");
 stageBoss=null;positionCamera(pairAim,0,8,.2);
 check(washer.object.visible,"meuble absent après combat");
 // La machine peut laisser voir les jumelles et cacher uniquement Timi.
 let blockedTimi=0;
 P.set(-12,.05,2.8);
 const nearShirt=new V(-12,1.05,2.8), testRay=new T.Ray();
 for(const talk of [false,true]){
   mode=talk?"talk":"play";
   buddy.visible=talk;buddy.position.set(-11,.05,3);
   for(let k=0;k<8;k++)for(let turn=0;turn<72;turn++){
     P.set(-13.6+1.6*Math.cos(k*pi/4),.05,2.8+1.6*Math.sin(k*pi/4));
     if(blocked(P.x,P.z))continue;
     nearShirt.set(P.x,1.05,P.z);
     const yaw=turn*pi/36;
     focus=null;positionCamera(nearShirt,yaw,10.2,.2);
     const length=sightLength(testRay,timi.actor.position);
     if(!washer.object.visible||!cutsView(washer.hide,testRay,length))continue;
     blockedTimi++;
     focus=timi;positionCamera(nearShirt,yaw,10.2,.2);
     check(!washer.object.visible,"Timi masqué par la machine");
     positionCamera(nearShirt,0,8,.2);
     check(washer.object.visible,"Machine absente après rotation");
   }
 }
 check(blockedTimi>=2,"Absence de cas de masquage du témoin");
 focus=null;mode="play";buddy.visible=false;
 // En regardant vers le téléphone, la couronne ne doit pas masquer les jumelles.
 const royal=foes[3],body=royal.a.children[0];
 P.set(18,.05,18);cam.position.set(26,2,18);clearView();
 check(royal.a.visible && !body.visible,"couronne au premier plan");
 cam.position.y=14;clearView();
 check(body.visible,"couronne sous la ligne de vue");
 cam.position.set(28.7,2,18);P.z=27;clearView();
 check(body.visible,"couronne hors axe");
 buddy.visible=true;buddy.position.set(18,.05,18);clearView();
 check(!body.visible,"Berte masquée par la couronne");
 buddy.visible=false;P.set(18,.05,18);clearView();
 P.x=19;combat(.01);clearView();
 check(stageBoss===royal && body.visible,"combat invisible après masquage");
 P.set(0,.05,19);combat(.01);
 for(const layers of [1,3]){
   const pile=props.find(o=>o.parent===world&&o.userData.stackHeight===layers*.53);
   const {x,z}=pile.position;
   P.set(x,.05,z-3);cam.position.set(x,1.45,z+3);clearView();
   check(pile.visible===(layers===1),"hauteur de pile "+layers);
   P.set(x,pile.userData.stackHeight,z);clearView();
   check(pile.visible,"pile disparue sous le joueur");
   if(layers===3){
     for(const [offset,visible] of [[1.89,false],[1.94,false],[2.1,true],[1.94,true]]){
       P.set(x+offset,.05,z-3);cam.position.set(x+offset,1.45,z+3);clearView();
       check(pile.visible===visible,"stabilité de la pile "+offset);
     }
     P.set(x+5,.05,z-3);cam.position.set(x,1.45,z+3);
     buddy.position.set(x,.05,z-3);
     clearView();check(pile.visible,"pile hors axe de Micheline");
     buddy.visible=true;clearView();check(!pile.visible,"Berte derrière les serviettes");
     buddy.visible=false;stageBoss={a:buddy};clearView();
     check(!pile.visible,"gardien derrière les serviettes");
     stageBoss=null;clearView();check(pile.visible,"retour après duel");
   }
 }
 ocean.visible=true;world.visible=false
 checkSpawns(beachWalls);
 check(!blocked(7,24),"island")
 check(!blocked(0,20)&&beachWalls.length===20,"arrivée sur la plage");
 for(const [x,z] of [...beachPalms,[0,15],[-3,-12]]){
   check(blocked(x,z),"obstacle de plage");
   P.set(x,.05,z);safeSpawn();
   check(!blocked(P.x,P.z)&&Math.max(Math.abs(P.x),Math.abs(P.z))<=23,"ancienne sauvegarde plage");
 }
 const palm=props.find(o=>o.parent===ocean&&o.userData.palm);
 const {x,z}=palm.position;
 P.set(x,.05,z-3);cam.position.set(x,4,z+3);clearView();
 check(!palm.visible,"palmier au premier plan");
 for (const [offset,visible] of [[1.18,false],[1.48,true],[1.18,true],[1.05,false]]){
   P.x=cam.position.x=x+offset;clearView();
   check(palm.visible===visible,"clignotement du tronc "+offset);
 }
 P.x=x;
 cam.position.set(x,4,z-8);clearView();check(palm.visible,"retour du palmier");
 P.set(0,.05,13);cam.position.set(0,2,19);clearView();
 check(!actors[10].visible,"valise au premier plan");
 for (const [offset,visible] of [[1.42,false],[1.58,true],[1.42,true],[1.35,false]]){
   P.x=cam.position.x=offset;clearView();
   check(actors[10].visible===visible,"stabilité de la valise "+offset);
 }
 P.x=0;cam.position.set(0,2,8);clearView();check(actors[10].visible,"retour de la valise");
 P.set(-5,.05,-16);cam.position.set(-4.35,2.06,-8);clearView();
 check(!suitcaseStand.visible&&!actors[9].visible,"valise sans serviettes");
 cam.position.set(-5,3,-21);clearView();
 check(suitcaseStand.visible&&actors[9].visible,"retour de la pile de Tahiti");
 // La pince doit rester visible même lorsque le rayon vers le joueur
 // passe sous la serviette suspendue.
 play();s.step=2;s.pos=[-4,.05,7.9];place();hud();
 const checkThread=()=>{
   angle=.77;pitch=.55;draw(.02);
   const ray=new T.Ray();
   const length=sightLength(ray,new V(-4,2.24,4),2.24);
   const covers=hanging.filter(item=>cutsView(item.hide,ray,length));
   check(covers.length>0 && covers.every(item=>!item.visible),"pince masquée par le linge");
   const version=laundryMeshes[0].instanceMatrix.version;
   draw(.02);
   check(laundryMeshes[0].instanceMatrix.version===version,"linge instable près de la pince");
   angle=pi;draw(.02);
   check(covers.every(item=>item.visible),"linge non rétabli");
 };
 checkThread();
 // En approchant du bouton à côté du placard, le rayon vers le joueur
 // peut longer le rangement alors que le bouton reste derrière le bois.
 s.step=12;
 let occlusions=0;
 for(const pile of floor.filter(f=>f.p===world)){
  for(let offset=0;offset<12;offset++){
   P.set(pile.x+3.5*Math.sin(offset*pi/6),.05,pile.z+3.5*Math.cos(offset*pi/6));
   if(blocked(P.x,P.z)||Math.max(Math.abs(P.x),Math.abs(P.z))>28)continue;
   guidance=null;
   directions(pile.x,pile.z);
   if(guidance.path.length!==1)continue;
   const aimRack=P.clone().add(new V(0,1,0));
   marker.position.set(pile.x,pile.h+3,pile.z);
   for(let turn=0;turn<72;turn++){
    const yaw=turn*pi/36;
    guidance=null;
    positionCamera(aimRack,yaw,8.1,.38);
    const len=sightLength(testRay,marker.position,pile.h+.54);
    const rack=furniture.find(f=>f.object.visible && cutsView(f.hide,testRay,len));
    if(!rack)continue;
    occlusions++;
    directions(pile.x,pile.z);
    positionCamera(aimRack,yaw,8.1,.38);
    check(!rack.object.visible,"bouton masqué "+[pile.x,pile.z,offset,turn]);
    guidance.path.unshift({x:P.x,z:P.z});
    positionCamera(aimRack,yaw,8.1,.38);
    if(!cutsView(rack.reveal,sight,cam.position.distanceToSquared(sight.origin)))
      check(rack.object.visible,"meuble absent pendant le détour");
   }
  }
 }
 check(occlusions>0,"aucun angle masqué");
 guidance=null;
 window.checkWitnesses=()=>{
   resize();
   for(const [step,x,z,y,tilt] of [[0,0,14,1.65,1.15],[3,-13.6,2.8,.8,.12],[3,-18,1,6.83,1.15]]){
     play();s.step=step;s.pos=[x,.05,z+1.65];place();hud();pitch=tilt;interact();draw(.02);
     const limit=$("panel").getBoundingClientRect().top;
     check(mode==="talk" && cam.view?.enabled, "dialogue "+x);
     for(const point of [new V(x,y,x===-18?-1.3:z), P.clone().add(new V(0,1.14,0))]){
       point.project(cam);
       const pixel=innerHeight*(1-point.y)/2;
       check(pixel>3 && pixel<limit-3 && Math.abs(point.x)<.95,"visage "+x+" "+pixel+"/"+limit);
     }
     if(x===-18)check(cam.position.z<11,"fil à linge au premier plan");
     play();draw(.02);
     check(!cam.view.enabled && cam.zoom===1 && pitch===tilt, "angle après dialogue");
   }
 };
 return [stars.length,foes.length,count]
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
    const result = await p.evaluate(() => window.checkCamera());
    for(const [width,height] of [[533,300],[800,380]]){
      await p.setViewportSize({width,height});
      await p.evaluate(()=>window.checkWitnesses());
    }
    console.log(result);
    assert.deepEqual(result,[24,5,1944]);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
