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
    const page = await browser.newPage({
      viewport: { width: 568, height: 320 },
      isMobile: true,
      hasTouch: true,
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const src =
      fs
        .readFileSync("game.js", "utf8")
        .replaceAll("requestAnimationFrame(frame);", "")
        .replace(
          "pad = Array.from(navigator.getGamepads",
          "pad = nativePad || Array.from(navigator.getGamepads",
        ) +
      "\n" +
      fs.readFileSync("android/bridge.js", "utf8") +
      `
window.sounds={};

window.verifyRace=()=>{
 const beats=[];
 const playSound=sound;
 sound=(name,pan,level,...rest)=>{
   if(["tock","tick","beacon"].includes(name))beats.push({name,pan,level});
   playSound(name,pan,level,...rest);
 };
 const check=(ok,label)=>{if(!ok)throw Error(label)};
 const choose=label=>{
   const b=[...$("panel").querySelectorAll("button")].find(n=>n.textContent.trim()===label || (label!=="Réessayer" && n.textContent.includes(label)));
   check(b,label);b.click();
 };
 init();play();hud();
 s={step:12,timi:true,coins:[0,1,2],won:[0,1,2],medals:[1],gift:"chemise",pos:[0,.05,14]};
 place();play();hud();
 const origin=P.clone();
 const render=r.render;
 r.render=()=>{};
 const saved=()=>JSON.parse(localStorage.berteSave);
 const enter=()=>{book();choose("Défis de Téléplacard");choose("sprint de Berte");choose("Lancer le sprint")};
 const view=$("view");
 view.setPointerCapture=()=>{};
 const swipe=(dx,dy=0)=>{
   const point=(x,y)=>({pointerId:20,pointerType:"touch",clientX:200+x,clientY:160+y});
   view.onpointerdown(point(0,0));
   window.dispatchEvent(new PointerEvent("pointerdown",point(0,0)));
   view.onpointermove(point(dx*.6,dy*.6));
   view.onpointermove(point(dx,dy));
   view.onpointerup(point(dx,dy));
 };
 const homeYaw=angle,homePitch=pitch;
 const steer=(lane,touch)=>{
   if(touch==="swipe"){
     const delta=lane-(drum.target??Math.round(drum.x/2));
     for(let i=0;i<Math.abs(delta);i++)swipe(100*Math.sign(delta));
     return;
   }
   if(touch){
     laneButtons[lane+1].dispatchEvent(new PointerEvent("pointerdown",{pointerId:3,pointerType:"touch",bubbles:true}));
   }else{
     const delta=lane-(drum.target??Math.round(drum.x/2));
     for(let i=0;i<Math.abs(delta);i++){
       const key=touch===null?(delta>0?5:4):(delta>0?15:14);
       berteKey(key,true,9);berteKey(key,false,9);
     }
   }
 };
 act("jump");move(.033);
 const start=P.clone(),jump=vy;
 storage=null;
 enter();
 pause();
 check($("panel").querySelector("[role=alert]"),"alerte manquante au départ");
 storage=localStorage;
 choose("Réessayer la sauvegarde");
 check(!$("panel").querySelector("[role=alert]")&&drum.race,"réparation du sprint");
 const snapshot=saved();
 check(snapshot.flight.vy===jump && snapshot.pos.join()===start.toArray().join()&&!snapshot.spin,"saut de départ perdu");
 check($("panel").querySelector(".goldLane")?.textContent==="Gauche","piste inversée du sprint");
 const countdown=drum.ready;
 check($("panel").querySelector(".ringPreview strong").textContent==="2 sauts","saut de la maison importé");
 const jumpState=()=>ringPreview(drum);
 jumps=2;vy=-2;
 check(jumpState().includes("Descente. Attends le sol"),"double saut en descente");
 jumps=1;vy=3;
 check(jumpState().includes("Montée. Encore 1 saut"),"premier saut en montée");
 jumps=vy=0;
 $("panel").querySelector(".goldLane").click();
 check(drum.target===-1 && drum.t===0,"viser le premier anneau en pause");
 berteKey(5,true,9);
 check(drum.target===0 && drum.ready===countdown,"R1 pendant la pause du sprint");
 check(JSON.stringify(snapshot)===JSON.stringify(saved()),"la pause du sprint a écrasé la maison");
 berteKey(0,true,9);berteKey(0,false,9);
 check(mode==="play" && drum.target===0,"R1 maintenu ne doit pas changer deux fois de piste");
 berteKey(5,false,9);
 check(drum.ready===countdown,"compte à rebours modifié");
 check(drum.body===drum.berte && !spinSet.body.visible,"Berte absente");
 berteKey(5,true,9);berteKey(5,false,9);
 spinFrame(.01);
 check($("tip").textContent==="Direction choisie · Droite","direction choisie à la manette");
 pause();
 check($("panel").querySelector(".chosen")?.textContent==="Droite","direction en pause");
 berteKey(4,true,9);
 berteKey(14,true,9);
 check(drum.target===0,"L1 et croix gauche cumulés");
 berteKey(14,false,9);
 choose("Reprendre");
 gamepad();
 check(drum.target===0,"L1 maintenu lors de la reprise tactile");
 berteKey(4,false,9);
 // La dernière image du décompte peut chevaucher le départ.
 for(const hz of [20,25,30,59,60,90,120]){
   cfg.reduceMotion=hz%2===1;
   drum.ready=1.5;drum.t=drum.x=drum.y=0;vy=jumps=0;
   drum.target=1;drum.jumpQueued=true;
   beats.length=0;
   spinFrame(0);
   check(!beats.length,"son sans progression");
   const frames=Math.floor(1.5*hz);
   for(let i=0;i<frames;i++)spinFrame(1/hz);
   check(drum.t===0&&drum.x===0,"départ anticipé "+hz);
   spinFrame(1/hz);
   check(beats.map(b=>b.name).join()==="tock,tock,tock,tick" &&
     beats.every(b=>b.pan===0) && beats[3].level>beats[0].level,"décompte "+hz);
   const elapsed=(frames+1)/hz-1.5;
   check(jumps===1 && Math.abs(drum.y-elapsed*(8.6-10.5*elapsed))<1e-8,
     "saut au premier pas "+[hz,jumps,drum.y]);
   check(Math.abs(drum.t-elapsed)<1e-8 && Math.abs(drum.x-6.7*elapsed)<1e-8,
     "durée du départ "+[hz,drum.t,elapsed,drum.x]);
 }
 cfg.reduceMotion=false;
 drum.ready=1.5;drum.t=drum.x=drum.y=vy=jumps=0;drum.target=null;
 act("jump");act("jump");
 check(jumps===0&&vy===0,"double saut consommé avant le départ");
 for(let n=0;n<28;n++)spinFrame(1/20);
 swipe(0,-100);
 check(drum.jumpQueued&&!jumps&&!vy,"anticipation tactile");
 pause();choose("Reprendre");
 check(!drum.jumpQueued,"saut conservé en pause");
 for(let n=0;n<28;n++)spinFrame(1/20);
 for(let n=0;n<2;n++){berteKey(0,true,9);berteKey(0,false,9)}
 check(!jumps && !vy && drum.jumpQueued,"saut prématuré");
 for(let n=0;n<3;n++)spinFrame(1/20);
 check(jumps===1 && drum.y>0 && !drum.jumpQueued,"saut au départ");
 for(let n=0;n<20;n++)spinFrame(1/20);
 check(drum.quietFor>0,"signal sans atténuation");
 pause();choose("Reprendre");
 beats.length=0;
 const before=drum.t;
 for(let n=0;n<16;n++)spinFrame(1/20);
 check(drum.quietFor>0&&drum.t===before,"rappel absent");
 for(let n=0;n<10;n++)spinFrame(1/20);
 check(drum.quietFor===0&&drum.t===before,"atténuation prolongée");
 check(beats.map(b=>b.name).join()==="tock,tock,beacon,tock" &&
   beats[2].pan<0 && beats[2].level>beats[1].level,"priorité au rappel latéral");
 for(let n=0;n<5;n++)spinFrame(1/20);
 swipe(12,5);swipe(0,90);swipe(-75,-74);
 check(drum.target===null&&jumps===0,"geste ambigu");
 swipe(3,-100);check(jumps===1,"saut tactile");
 spinFrame(1/20);
 check(touchActions.jump.dataset.jumps==="1","saut disponible en sprint");
 check(angle===homeYaw&&pitch===homePitch,"caméra modifiée");
 stickPointer=42;axis=[1,0];
 steer(-1,true);spinFrame(.05);
 check(drum.target===-1&&drum.x<0&&!axis[0]&&stickPointer===null,"joystick tactile encore engagé");
 check(laneButtons[0].classList.contains("aim")&&laneButtons[0].ariaLabel.includes("en route"),"piste choisie absente");
 for(let n=0;n<6;n++)spinFrame(.05);
 check(!laneButtons[0].classList.contains("aim")&&laneButtons[0].getAttribute("aria-pressed")==="true","arrivée sur piste");
 drum.x=-2;drum.target=null;
 const send=(x,hat)=>berteAxes([x,0,0,0,hat,0,0,0,0,0],9);
 for(const side of [-1,1])for(const [raw,amount] of [[.19,0],[.2,0],[.201,.00125],[.6,.5],[1,1]]){
   drum.x=0;
   send(side*raw,0);
   spinFrame(.01);
   check(Math.abs(drum.x-side*amount*.067)<1e-8,"précision du stick "+[raw,drum.x]);
 }
 send(0,0);
 drum.x=-2;
 berteKey(4,true,9);berteKey(5,true,9);
 check(drum.target===-1,"tranches opposées");
 berteKey(4,false,9);berteKey(5,false,9);
 send(1,1);
 for(let n=0;n<12;n++)spinFrame(1/20);
 send(1,0);
 spinFrame(1/20);
 check(Math.abs(drum.x)<.001 && drum.target===0,"croix et axe comptés deux fois "+[drum.x,drum.target,drum.ignoreStick]);
 send(0,0);spinFrame(1/20);
 send(-1,0);spinFrame(1/20);
 check(drum.x<0 && drum.target===null,"stick bloqué");
 send(0,0);
 drum.x=0;
 send(-.8,0);berteKey(5,true,9);berteKey(5,false,9);
 for(let n=0;n<8;n++)spinFrame(.05);
 check(drum.x===2&&drum.target===1,"tranche annulée par le stick");
 send(0,0);spinFrame(.05);send(-.8,0);spinFrame(.05);
 check(drum.x<2&&drum.target===null,"reprise au stick après tranche");
 send(0,0);
 berteSleep();
 check(mode==="menu"&&saved().spin===undefined,"défi enregistré");
 berteWake();choose("Quitter le sprint");
 check(vy===jump&&P.equals(start)&&jumps===1&&!drum&&!$("book").hidden,"saut perdu");
 check(JSON.stringify(saved())===JSON.stringify(snapshot),"sauvegarde modifiée");
 const run=(hz,touch,win,skip=[])=>{
   let frames=0,previous=-1,alertTime=0,announced=0;
   while(drum&&++frames<22*hz){
     if(drum.passed!==previous && drum.passed<12 && drum.obstacles[drum.passed].announced && drum.t-alertTime>=.25){
       previous=drum.passed;
       const safe=drum.obstacles[previous].safe;
       steer(win&&!skip.includes(previous)?safe:safe===1?-1:1,touch);
     }
     const racing=drum, gate=drum.obstacles[drum.passed], was=gate?.announced;
     spinFrame(1/hz);
     if(gate && !was && gate.announced){alertTime=racing.t;announced++}
     if(gate?.announced && !gate.passed){
       const bar=Number($("quest").style.getPropertyValue("--gate"));
       check(bar>0 && bar<=1 && (was || bar>.9),"repère visuel");
     }
     if(gate?.passed)check(Math.abs(racing.t-alertTime-.9)<=.06,"délai du signal");
   }
   check(announced===(win?12:5),"signaux manquants");
   check(!$("quest").style.getPropertyValue("--gate"),"repère restant");
   check(!drum&&mode==="menu","arrivée manquante");
   check(P.equals(start)&&vy===jump&&buddy.visible,"retour incorrect");
   check(saved().step===12&&saved().gift==="chemise"&&!saved().spin,"enquête écrasée");
   return frames/hz;
 };
 enter();run(30,true,false);
 for (const [startX,x,lane,advice] of [
   [2,0,1,"Reste sur ta piste"],[-2,1.5,0,"au centre"],[2,-1.2,0,"au centre"],
   [0,-1,-1,"Un peu plus à gauche"],[0,1,1,"Un peu plus à droite"],
   [-2,0,1,"Vise plus à droite"],[2,0,-1,"Vise plus à gauche"]
 ]) for(const jumped of [true,false]) {
   const msg=sprintHint({startX},{x,jumped},lane);
   check(msg.includes(advice) && msg.includes(jumped?"évité":"touché"),msg);
 }
 const missedSnapshot=JSON.stringify(saved());
 const choices=$("panel").querySelectorAll("button");
 choices[0].focus();menuKey(13);
 check(document.activeElement===choices[2],"colonne du bilan");
 menuKey(15);
 check(document.activeElement===choices[3],"ligne du bilan");
 choose("Anneaux manqués");
 check($("panel").querySelector("h2").textContent==="Anneau 1 sur 12","premier raté");
 check($("panel").textContent.includes("Bloc touché"),"choc non expliqué");
 menuKey(14);
 check($("panel").querySelector("h2").textContent==="Anneau 5 sur 12","retour circulaire");
 choose("S’entraîner");
 check(drum.passed===4 && drum.ready===1.5,"départ en essai");
 pause();choose("Quitter l’essai");
 check(!drum && vy===jump && P.equals(start),"saut de retour");
 choose("Suivant");choose("S’entraîner");
 check(drum.passed===0,"mauvais passage après retour");
 steer(-1,true);
 for(let n=0;drum&&n<120;n++)spinFrame(1/30);
 check(!drum && $("panel").textContent.includes("Bravo"),"essai réussi");
 choose("Bilan");
 check($("panel").textContent.includes("0 / 12"),"essai ajouté au score");
 check(JSON.stringify(saved())===missedSnapshot,"essai sauvegardé");
 check(!buddy.userData.tiare,"couronne avant victoire");
 check(saved().bestRings===undefined,"défaite récompensée");
 choose("Réessayer");
 const durations=[];
 for(const [hz,touch] of [[20,true],[30,false],[60,true],[60,null],[30,"swipe"]]){
    if(hz===20)storage=null;
    durations.push(run(hz,touch,true));
    check($("panel").textContent.includes("12 / 12"),"score "+hz);
    if(hz===20){
      check(!saved().bestRings && $("panel").querySelector("[role=alert]"),"quota sprint");
      choose("Réessayer la sauvegarde");
      storage=localStorage;
      choose("Réessayer la sauvegarde");
      check(!drum && $("panel").textContent.includes("Nouveau record") && !$("panel").querySelector("[role=alert]"),"récupération sprint");
    }
    check(loadGame(storage).bestRings===12,"record perdu");
    const beforeAward=JSON.stringify(saved());
    choose("Remise des fleurs");
    draw(.01);
    const podium=studio.twins[1].userData.tiare;
    check(studio.flyingCrown.visible&&!podium.visible,"couronne en double");
    check(studio.flyingCrown.position.y<1.4,"visage de Micheline caché");
    choose("Suite");draw(.62);
    check(studio.flyingCrown.position.y>2.85,"hauteur du lancer");
    check(studio.flyingCrown.scale.equals(podium.scale),"taille de la couronne");
    draw(.63);
    check(!studio.flyingCrown.visible&&podium.visible&&buddy.userData.tiare.visible,"réception de la couronne");
    choose("Suite");draw(.05);choose("Retour");
    check(!onAir&&JSON.stringify(saved())===beforeAward,"bilan ou sauvegarde écrasés");
    check(buddy.userData.tiare.visible,"récompense absente");
    check(buddy.userData.tiare.children.length===1,"couronne non fusionnée");
    choose("Réessayer");
    const crown=drum.body.userData.tiare;
    check(crown.visible && crown.children[0].geometry===buddy.userData.tiare.children[0].geometry,"maillage non partagé");
 }
 run(30,false,false);
 const {bestRings,...rest}=saved();
 check(bestRings===12 && JSON.stringify(rest)===JSON.stringify(snapshot),"record ou souvenirs modifiés");
 check(Math.max(...durations)-Math.min(...durations)<.12,"cadence");
 choose("Retour à la maison");
 const head=buddy.userData.tiare;
 s=loadGame(storage);place();dressBerte(buddy);
 check(angle===homeYaw && pitch===homePitch,"vue perdue au retour");
 check(head===buddy.userData.tiare && head.visible,"couronne perdue au retour");
 delete s.bestRings;place();
 check(!head.visible,"couronne conservée sur une autre partie");
 const sample=ringLanes.map((lane,i)=>({i,x:lane===1?2:-2,startX:0,jumped:true}));
 const beforeDrills=JSON.stringify(saved());
 for(const hz of [20,60,90]){
   for(const gate of sample)for(const slow of [false,true]){
     reviewSprint(sample,gate.i,play);
     check($("panel").textContent.includes("Bloc évité"),"saut non expliqué");
     choose(slow?"Ralenti":"S’entraîner");
     spinFrame(0);
     check($("life").textContent===(slow?"Ralenti":"Normal"),"vitesse d’essai");
     const path=spinSet.stitches;
     check(drum.obstacles.filter(o=>o.a.visible).length===1 && drum.obstacles[gate.i].a.visible,"anneau unique");
     check(path.visible && path.count<=20,"chemin d’entraînement");
     const tail=new T.Matrix4();
     path.getMatrixAt(path.count-1,tail);
     check(Math.abs(tail.elements[12]+2*ringLanes[gate.i])<.05,"mauvaise arrivée du fil");
     const distance=7*drum.t+drum.t*drum.t/8;
     check(Math.abs(distance-(gate.i?ringDistance(gate.i-1):0))<1e-7,"distance de départ");
     const goal=-ringLanes[gate.i];
     steer(goal,hz===20);
     let frames=0;
     const duration=1.5+(sprintTime(ringDistance(gate.i))-drum.t)/(slow?.6:1);
     while(drum && frames<5*hz){
       spinFrame(1/hz);frames++;
       if(frames===hz)check(drum.ready>0 && Math.abs(drum.ready-.5)<1e-6,"décompte ralenti");
     }
     check(Math.abs(frames/hz-duration)<1/hz+1e-6,"temps réel "+[hz,gate.i,slow]);
     check(!drum && $("panel").textContent.includes("Bravo"),"essai "+[gate.i,hz]);
   }
 }
 lastPad=true;
 reviewSprint(sample,0,play);
 menuKey(13);
 check(document.activeElement.textContent==="Ralenti","choisir le ralenti à la croix");
 menuKey(15);
 check(document.activeElement.textContent==="Ralenti","vitesse en changeant de fiche");
 menuKey(0);
 check(drum.race.drill.slow && drum.passed===1,"départ manette au ralenti");
 pause();choose("Quitter l’essai");
 check(document.activeElement.textContent==="Ralenti","ralenti après pause");
 menuKey(0);
 for(let frame=0;drum && frame<300;frame++)spinFrame(1/60);
 check(!drum && document.activeElement.textContent==="Ralenti","ralenti après essai");
 menuKey(12);menuKey(0);
 check(!drum.race.drill.slow,"retour vitesse normale");
 pause();choose("Quitter l’essai");
 check(document.activeElement.textContent==="S’entraîner","vitesse normale après pause");
 check(!spinSet.stitches.visible,"fil après les exercices");
 check(JSON.stringify(saved())===beforeDrills,"record après les exercices");
 play();startRace();run(60,true,true,[0,8]);
 check(saved().bestRings===10,"record partiel");
 delete s.bestMisses;
 save();
 s=loadGame(storage);
 check(s.bestRings===10 && !s.bestMisses,"ancien record");
 choose("Réessayer");run(30,true,true,[0,8]);
 check(!$("panel").textContent.includes("Nouveau record"),"égalité annoncée comme record");
 check(loadGame(storage).bestMisses?.length===2,"ancien record sans exercices après égalité");
 choose("Réessayer");run(60,true,true,[2,5]);
 s=loadGame(storage);
 check(s.bestMisses.map(g=>g.i).join()==="0,8","erreurs du record non restaurées");
 const retained=JSON.stringify(saved()), normalized=JSON.stringify(s);
 raceRules();choose("Revoir mes erreurs");choose("Suivant");choose("S’entraîner");
 check(drum.passed===8 && drum.x===s.bestMisses[1].startX,"mauvais point de départ restauré");
 pause();choose("Quitter l’essai");choose("Retour");
 check(JSON.stringify(saved())===retained,"exercice enregistré comme une course");
 choose("Lancer le sprint");run(30,false,true,[1,4,6]);
 check(JSON.stringify(loadGame(storage))===normalized,"record remplacé par une course moins bonne ");
 choose("Réessayer");run(30,true,true);
 check(saved().bestRings===12&&!saved().bestMisses,"exercices périmés après couronne");
 window.showResult=win=>{
   if(typeof win==="boolean")return raceResult({score:win?12:0,misses:win?[]:sample.slice(0,5)},win);
   lastPad=win==="pad";
   touch=win==="touch";
   raceRules();
 };
 window.showDrill=()=>{leaveDrum();reviewSprint(sample,11,play)};
 window.restartRace=()=>{play();hud();startRace();drum.ready=0;spinFrame(.016)};
 delete view.setPointerCapture;
 play();hud();startRace();drum.ready=0;spinFrame(.016);
 window.renderDrill=()=>{
    drum.x=2;
    spinFrame(0);
    return r.info.render.calls;
 };
 window.readGesture=()=>[angle,pitch,drum.target,jumps];
 r.render=render;
 return {durations,bestRings};
};
`;
    const js = require("esbuild").buildSync({
      stdin: { contents: src, resolveDir: process.cwd() },
      bundle: true,
      write: false,
      minify: true,
    }).outputFiles[0].text;
    const body = fs
      .readFileSync("template.html", "utf8")
      .replace(/FILE\((.*?)\)/g, (_,file)=>file.endsWith(".woff2") ? "data:font/woff2;base64,"+fs.readFileSync("assets/"+file).toString("base64") : "")
      .replace("/*JS*/", () => js);
    const url = "https://appassets.androidplatform.net/index.html";
    await page.route(url, (r) => r.fulfill({ contentType: "text/html", body }));
    await page.goto(url);
    console.log(await page.evaluate(() => verifyRace()));
    const session = await page.context().newCDPSession(page);
    const read = () => page.evaluate(() => readGesture());
    const [yaw, pitch] = await read();
    const contact = (type, x, y) =>
      session.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: x == null ? [] : [{ x, y }],
      });
    await page.evaluate(()=>showDrill());
    await page.evaluate(()=>document.fonts.ready);
    // Une WebView peut différer le clic de secours jusqu’au réveil.
    for (const during of ["contact","image"]) {
      await page.evaluate(async during=>{
        const button=[...document.querySelectorAll("#panel button")].find(b=>b.textContent==="Suivant");
        const box=button.getBoundingClientRect();
        const fire=type=>button.dispatchEvent(new PointerEvent(type,{
          pointerId:32,pointerType:"touch",isPrimary:true,bubbles:true,
          clientX:box.x+box.width/2,clientY:box.y+box.height/2,
        }));
        fire("pointerdown");
        if(during==="image")fire("pointerup");
        berteSleep();berteWake();
        if(during==="contact")fire("pointerup");
        await new Promise(requestAnimationFrame);
      },during);
      assert.equal(await page.innerText("h2"),"Anneau 12 sur 12",during);
    }
    const next=await page.getByText("Suivant",{exact:true}).boundingBox();
    await contact("touchStart",next.x+next.width/2,next.y+next.height/2);
    await contact("touchEnd");
    await page.getByRole("heading",{name:"Anneau 1 sur 12",exact:true}).waitFor({timeout:3000});
    await page.evaluate(()=>{berteKey(4,true,9);berteKey(4,false,9)});
    assert.equal(await page.innerText("h2"),"Anneau 12 sur 12");
    for(const [width,height] of [[320,200],[360,203],[533,300],[360,640]]){
      await page.setViewportSize({width,height});
      const fits=await page.locator("#panel").evaluate(p=>[
        p.scrollHeight-p.clientHeight,p.scrollWidth-p.clientWidth,
        Math.min(...[...p.querySelectorAll("button")].map(b=>b.offsetHeight)),
      ]);
      if(process.argv.includes("--galerie"))
        await page.screenshot({path:"/tmp/berte-exercice-"+width+"-"+height+".jpg",quality:96});
      assert.ok(fits[0]<=1 && fits[1]<=1 && fits[2]>=48,JSON.stringify({width,height,fits}));
    }
    await page.setViewportSize({width:568,height:320});
    await page.getByRole("button",{name:"Ralenti"}).tap();
    assert.ok(await page.evaluate(()=>renderDrill())<=32);
    if(process.argv.includes("--galerie"))
      await page.screenshot({path:"/tmp/Berte-fil-essai.jpg",quality:96});
    await page.evaluate(()=>{berteSleep();berteWake()});
    assert.match(await page.innerText("#panel"),/Ralenti · Anneau/);
    await page.getByText("Quitter l’essai",{exact:true}).tap();
    await page.evaluate(()=>restartRace());
    await contact("touchStart", 280, 140);
    await contact("touchMove", 338, 140);
    await contact("touchMove", 396, 140);
    await contact("touchEnd");
    assert.deepEqual(await read(), [yaw, pitch, 1, 0]);
    await contact("touchStart", 280, 140);
    await contact("touchMove", 280, 60);
    await contact("touchEnd");
    assert.deepEqual(await read(), [yaw, pitch, 1, 1]);
    await page.evaluate(()=>showDrill());
    await page.getByText("Suivant",{exact:true}).tap();
    await page.getByRole("heading",{name:"Anneau 1 sur 12",exact:true}).waitFor({timeout:3000});
    await page.evaluate(()=>restartRace());
    await contact("touchStart", 280, 140);
    await contact("touchMove", 296, 140);
    await contact("touchCancel");
    assert.deepEqual(await read(), [yaw, pitch, null, 0]);
    for(const win of [true,false,"touch","pad","keyboard"]){
      await page.evaluate(win=>showResult(win),win);
      for(const [width,height] of [[320,200],[360,203],[533,300],[360,640]]){
        await page.setViewportSize({width,height});
        const ok=await page.locator(".sprintCard").evaluate(p=>p.scrollHeight<=p.clientHeight+1 &&
          [...p.querySelectorAll("button")].every(b=>b.offsetHeight>=48 && b.scrollWidth<=b.clientWidth+1));
        if(process.argv.includes("--galerie"))await page.screenshot({path:"/tmp/bilan-"+win+"-"+width+"-"+height+".jpg"});
        assert.ok(ok,"Bilan "+[win,width,height]);
      }
    }
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
