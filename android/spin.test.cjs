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
        .replaceAll("requestAnimationFrame(frame);", "") +
      "\n" +
      fs.readFileSync("android/bridge.js", "utf8") +
      `
window.sounds={};
window.hints=[];
const originalSound=sound;
sound=(name,pan,volume)=>{
 if(name==="beacon")hints.push(pan);
 return originalSound(name,pan,volume);
};
window.drive=(target,success,hz,method="stick")=>{
 const draw=r.render;
 r.render=()=>{};
 let frames=0;
 while(drum && (target===13||s.spin.passed<target) && frames++<hz*21){
   const next=drum.obstacles.find(o=>!o.passed);
   const lane=next?(success?next.safe:next.safe===1?-1:1):0;
   const x=clamp(lane*2-drum.x,-1,1);
   if(method==="stick")berteAxes([x,0,0,0,0,0,0,0,0,0],2);
   else if(method==="dpad"){
     const change=lane-(drum.target??Math.round(drum.x/2));
     for(let i=0;i<Math.abs(change);i++){
       const key=change>0?15:14;
       berteKey(key,true,2);berteKey(key,false,2);
     }
   }
   spinFrame(1/hz);
 }
 r.render=draw;
 return JSON.parse(localStorage.berteSave);
};
window.beginTest=()=>{
 init();play();
 // Simuler le décalage vertical du dialogue avant la première image du tambour.
 cam.zoom=.48;
 cam.setViewOffset(innerWidth,innerHeight,0,innerHeight*.3,innerWidth,innerHeight);
 beginSpin();
 if(cam.view?.enabled || cam.zoom!==1)throw Error("Cadrage de Bernadette toujours actif");
 window.original=drum.room;
};
window.checkBoundary=()=>{
 const d=drum, draw=r.render;
 r.render=()=>{};
 for(let i=0;i<11;i++){
   const t=(12+10*i-.24)/7;
   const expected=i+Number(7*t>=12+10*i-.24);
   d.obstacles.forEach((o,j)=>{o.passed=j<i});
   Object.assign(d,{ready:0,t,x:2*d.obstacles[i].safe,y:0,passed:i,miss:0,target:null});
   s.spin={passed:i,miss:0,x:d.x};
   spinFrame(0);
   saveCheckpoint();
   const loaded=loadGame(storage,{}).spin;
   if(d.passed!==expected||loaded.motion?.t!==t||loaded.passed!==expected)
     throw Error("Seuil de sauvegarde "+[i,d.passed,expected,loaded.motion?.t]);
 }
 r.render=draw;
};
window.checkContact=()=>{
 const d=drum, draw=r.render;
 r.render=()=>{};
 for(const race of [false,true])for(const hz of [20,30,60,90,120]){
   const contact=race?2*11.76/(7+Math.sqrt(49+.5*11.76)):11.76/7;
   const side=d.obstacles[0].safe;
   for(const [x,dir,y,speed,miss] of [
     [1.02,1,0,0,1], [1.08,-1,0,0,0],
     [0,0,1.085,-3,0], [0,0,1.052,4,1],
   ]){
     Object.assign(d,{ready:0,t:contact-.002,x:x*side,y,passed:0,miss:0,target:null,race:race?{score:0}:null});
     d.obstacles[0].passed=false;
     vy=speed;jumps=y?1:0;axis=[dir*side,0];
     spinFrame(1/hz);
     if(d.passed!==1||d.miss!==miss)throw Error("Contact "+[race,hz,x,y,d.x,d.y,d.miss]);
     if(race && d.race.score!==Number(!miss && !!dir))throw Error("Score décalé");
     if(!race){
       const state=loadGame(storage,{});
       if(state.spin.motion?.x!==d.x||state.spin.motion?.y!==d.y||state.spin.miss!==miss)
         throw Error("Sauvegarde de la fin d’image");
     }
   }
 }
 axis=[0,0]; d.race=null; r.render=draw;
};
window.checkLanding=()=>{
 const d=drum, draw=r.render;
 r.render=()=>{};
 d.ready=0;
 for(const hz of [20,30,60,90,120]){
   d.t=0;
   d.y=.505;vy=-4;jumps=2;
   berteKey(0,true,2);berteKey(0,false,2);
   if(jumps!==2 || vy!==-4)throw Error("Saut en vol");
   for(let frame=0;frame<hz/5;frame++)spinFrame(1/hz);
   if(Math.abs(d.y-.755)>1e-6 || jumps!==1 || jumpBuffer)
     throw Error("Rebond en essorage "+[hz,d.y,jumps]);
 }
 r.render=draw;
};
window.stillDrum=active=>{
 cfg.reduceMotion=active;
 spinFrame(0);
 return drum.halo.visible && !drum.spray.visible && drum.halo.material.color.getHex();
};
window.checkFraming=(stable=false)=>{
 if($("guide").hasAttribute("role"))throw Error("Recentrage proposé en essorage");
 const previous=drum.target, ignore=drum.ignoreStick;
 const hidden=$("mobile").hidden;
 $("mobile").hidden=false;
 for(const button of laneButtons){
   button.click();
   if(drum.target!==Number(button.dataset.lane))throw Error("Piste inaccessible sans contact");
 }
 $("mobile").hidden=hidden;
 drum.target=previous;drum.ignoreStick=ignore;
 cfg.reduceMotion=stable;
 const d=drum;
 const draw=r.render;
 r.render=()=>cam.updateMatrixWorld();
 let count=0;
 for(const x of [-2.36,0,2.36])for(let i=0;i<=20;i++){
   d.x=x;d.y=i*.24;spinFrame(0);
   for(const y of [d.y,d.y+1.96]){
     const p=new V(x,y,0).project(cam);
     if(Math.abs(p.x)>.86||p.y<-.51||p.y>.66)throw Error("Saut hors cadre "+[x,y,p.x,p.y]);
   }
   if(stable && (cam.position.x!==0 || cam.position.z!==9.15 || d.roller.rotation.z!==0 || d.body.position.y!==d.y))
      throw Error("Déplacement de caméra ou roulis en mode réduit");
   if(d.laneLight.position.x!==2||!d.laneLight.visible)throw Error("Piste mal indiquée");
   count++;
 }
 d.x=d.y=0;r.render=draw;cfg.reduceMotion=false;
 return count;
};
window.inspectBurst=()=>{
 const d=drum;
 spinFrame(.04);
 if(!d.spray.visible||r.info.render.calls>32)throw Error("Gerbe absente ou trop coûteuse");
 return d.spray.material.color.getHex();
};
window.checkMotion=()=>{
 const d=drum;
 spinFrame(1/30);
 const start=d.tread.position.z;
 const arm=d.body.userData.arms[0];
 const step=arm.rotation.x;
 const calls=r.info.render.calls;
 act("jump");spinFrame(.04);
 if(arm.rotation.x===step||Math.abs(arm.rotation.z)<1||start===d.tread.position.z||d.body.position.y<.2||d.footprint.position.y>.1)throw Error("Animation du saut");
 if(calls>32)throw Error("Coût du tambour "+calls);
 return calls;
};
window.inspectProof=()=>{
 if(!watchingProof)throw Error("Souvenir absent");
 const {room,camera}=proofScene;
 draw(.01);
 const wide=camera.position.z;
 draw(3.4);
 const face=new V(0,.33,.96).project(camera);
 if(camera.position.z>wide-2||Math.abs(face.x)>.2||face.y<.3||face.y>.9)throw Error("Cadrage chaton "+face.toArray());
 if(window.lastScene && window.lastScene!==room)throw Error("Décor recréé");
 window.lastScene=room;
 const frame=r.info.render.frame;
 draw(.016);
 if(r.info.render.frame!==frame)throw Error("Travelling relancé");
 flipNote(1);
 draw(.016);
 const flower=new V(.32,1.64,.45).project(camera);
 if(proofScene.index!==2||Math.abs(flower.x)>.01||Math.abs(flower.y-face.y)>.15)throw Error("Cadrage fleur "+flower.toArray());
 if(r.info.render.frame<=frame)throw Error("Fleur absente");
 const still=r.info.render.frame;
 draw(.016);
 if(r.info.render.frame!==still)throw Error("Détail redessiné");
 for(const points of [
   [[-1.42,.32,.84],[-1.32,1.05,-.03]],
   [[1.81,1.99,-.46],[1.96,.64,-.46]],
 ]){
   flipNote(1);draw(.016);
   const textTop=$("panel").getBoundingClientRect().top;
   for(const point of points){
     const v=new V(...point).project(camera);
     const y=(1-v.y)*innerHeight/2;
     if(Math.abs(v.x)>.98 || y<1 || y>textTop-1)throw Error("Indice masqué "+[point,y,textTop]);
   }
   if(r.info.render.calls>32)throw Error("Coût du souvenir "+r.info.render.calls);
 }
};
window.jumpInDrum=()=>{
 const render=r.render;r.render=()=>{};
 for(let frame=0;frame<60;frame++)spinFrame(1/60);
 if(hints.length!==1)throw Error("Premier signal absent");
 drum.target=1;
 act("jump");
 for(let frame=0;frame<9;frame++)spinFrame(1/60);
 r.render=render;
 const {t,x,y,target}=drum;
 return {t,x,y,vy,jumps,target};
};
window.resumeInDrum=()=>{
 const render=r.render;r.render=()=>{};
 const sample=()=>{const {t,x,y,target}=drum;return {t,x,y,vy,jumps,target}};
 const start=sample();
 berteAxes([-.7,0,0,0,0,0,0,0,0,0],2);
 for(let frame=0;frame<20;frame++)spinFrame(1/30);
 berteAxes([0,0,0,0,0,0,0,0,0,0],2);
 const frozen=sample();
 const cue=$("guide").textContent;
 for(let frame=0;frame<30;frame++)spinFrame(1/30);
 const moving=sample();
 const expected=drum.obstacles[0].safe*.85;
 if(hints.length!==1||hints[0]!==expected)throw Error("Rappel après rechargement "+hints);
 pause();
 [...$("panel").querySelectorAll("button")].find(b=>b.textContent==="Reprendre").click();
 for(let frame=0;frame<55;frame++)spinFrame(1/60);
 if(hints.length!==2||hints[1]!==expected||drum.t!==moving.t)throw Error("Rappel pendant la pause "+hints);
 r.render=render;
 return {start,frozen,cue,moving};
};
window.jumpAtRing=()=>{
 const draw=r.render;r.render=()=>{};
 while(drum.t<1.5)spinFrame(1/60);
 act("jump");drum.target=1;
 while(!drum.passed)spinFrame(1/60);
 r.render=draw;
 const {t,x,y,target}=drum;
 return {t,x,y,vy,jumps,target};
};
window.returnFromBreak=()=>{
      const sample=()=>{const {t,x,y,target}=drum;return {t,x,y,vy,jumps,target}};
      const start=sample();
      const draw=r.render;r.render=()=>{};
      for(let i=0;i<30;i++)spinFrame(1/30);
      r.render=draw;
      return {start,frozen:sample()};
};
window.breakInDrum=()=>{
 pause();
 parkSpin();
 if(drum || mode!=="play" || vy!==0 || jumps!==0 || s.spin)
   throw Error("Saut du tambour transféré dans la maison");
 const saved=JSON.parse(localStorage.berteSave);
 s=loadGame(storage,loadReport);
 place();start();hud();
 if(focus!=="main"||mode!=="play"||!s.pausedSpin)throw Error("Détour perdu");
 interact();
 return saved.pausedSpin;
};
window.inspectSpin=()=>({scene:drum?.room===window.original,passed:drum?.obstacles.filter(o=>o.passed).length,miss:drum?.miss,x:drum?.x});
`;
    const js = require("esbuild").buildSync({
      stdin: { contents: src, resolveDir: process.cwd() },
      bundle: true,
      minify: true,
      write: false,
    }).outputFiles[0].text;
    const body = fs
      .readFileSync("template.html", "utf8")
      .replace(/FILE\(.*?\)/g, "")
      .replace("/*JS*/", () => js);
    const url = "https://appassets.androidplatform.net/index.html";
    await page.route(url, (r) => r.fulfill({ contentType: "text/html", body }));
    await page.goto(url);
    const seed = async () => {
      await page.evaluate(() => berteSleep());
      await page.evaluate(
        () =>
          (localStorage.berteSave = JSON.stringify({
            step: 5,
            won: [0],
            timi: true,
            pos: [-18, 0.05, 1],
          })),
      );
      await page.reload();
      await page.evaluate(() => beginTest());
    };
    const button = (label) =>
      page.getByRole("button", { name: label, exact: true }).tap();
    await seed();
    await page.evaluate(() => checkBoundary());
    await seed();
    await page.evaluate(() => checkContact());
    await seed();
    await page.evaluate(() => checkLanding());
    await seed();
    const ring = await page.evaluate(() => jumpAtRing());
    assert.ok(ring.y>0 && ring.vy>0 && ring.target===1);
    const stored = await page.evaluate(() => JSON.parse(localStorage.berteSave).spin);
    assert.equal(stored.passed,1);
    assert.deepEqual(stored.motion,ring);
    assert.deepEqual(await page.evaluate(()=>breakInDrum()),stored);
    await button("Continuer l’essorage");
    const returned=await page.evaluate(()=>window.returnFromBreak());
    assert.deepEqual(returned.start,ring);
    assert.deepEqual(returned.frozen,ring);
    await seed();
    const airborne = await page.evaluate(() => jumpInDrum());
    assert.ok(airborne.y > 0 && airborne.vy > 0 && airborne.target === 1);
    await page.evaluate(() => berteSleep());
    assert.deepEqual(
      await page.evaluate(() => JSON.parse(localStorage.berteSave).spin.motion),
      airborne,
    );
    await page.reload();
    await page.tap("#start");
    await button("Continuer l’essorage");
    const snapshot = await page.evaluate(() => resumeInDrum());
    assert.deepEqual(snapshot.start, airborne);
    assert.deepEqual(snapshot.frozen, airborne);
    assert.match(snapshot.cue, /Prêt/);
    assert.ok(
      snapshot.moving.t > airborne.t &&
        snapshot.moving.y > airborne.y &&
        snapshot.moving.x > airborne.x,
    );
    await seed();
    console.log(
      "Appels de rendu du tambour",
      await page.evaluate(() => checkMotion()),
    );
    for(const [width,height] of [[320,680],[360,640],[400,500],[568,320]]){
      await page.setViewportSize({width,height});
      await page.evaluate(()=>window.dispatchEvent(new Event("resize")));
      assert.equal(await page.evaluate(() => checkFraming()), 63);
      assert.equal(await page.evaluate(() => checkFraming(true)), 63);
    }
    await page.evaluate(() => drive(2, false, 30));
    assert.equal(await page.evaluate(() => inspectBurst()), 0xff6387);
    assert.equal(await page.evaluate(()=>stillDrum(true)),0xff6387);
    await page.evaluate(()=>stillDrum(false));
    const halfway = await page.evaluate(() => drive(6, true, 60));
    assert.equal(await page.evaluate(() => inspectBurst()), 0xffec78);
    assert.equal(await page.evaluate(()=>stillDrum(true)),0xffec78);
    if(process.argv.includes("--galerie"))
      await page.screenshot({path:"/tmp/berte-tambour-fixe.jpg", quality:96});
    await page.evaluate(()=>stillDrum(false));
    assert.equal(halfway.spin.miss, 2);
    assert.equal(halfway.spin.passed, 6);
    assert.ok(halfway.spin.motion.t*7>=61.76);
    // inspectBurst avance la simulation de 40 ms après le sixième anneau.
    // Vérifier la position exacte à la suspension, puis celle du rechargement.
    const atSleep = await page.evaluate(() => inspectSpin());
    await page.evaluate(() => berteSleep());
    assert.equal(await page.evaluate(()=>JSON.parse(localStorage.berteSave).spin.motion.x),atSleep.x);
    assert.match(await page.innerText("#panel"), /6 \/ 12/);
    await page.reload();
    await page.tap("#start");
    await button("Continuer l’essorage");
    const resumed = await page.evaluate(() => inspectSpin());
    assert.equal(resumed.passed, 6);
    assert.equal(resumed.miss, 2);
    assert.equal(resumed.x, atSleep.x);
    const done = await page.evaluate(() => drive(13, true, 30, "dpad"));
    assert.equal(done.spin.passed, 12);
    assert.equal(done.spin.motion, undefined);
    assert.equal(done.spin.miss, 2);
    assert.deepEqual(
      await page.evaluate(() => hints),
      [0.85, 0.85, 0, -0.85, 0, 0.85],
    );
    await page.reload();
    await page.tap("#start");
    assert.equal(await page.innerText("h2"), "Bernadette");
    await page.evaluate(() => inspectProof());
    await page.tap("#panel button");
    const after = await page.evaluate(() => JSON.parse(localStorage.berteSave));
    assert.equal(after.step, 6);
    assert.equal(after.spin, undefined);
    assert.deepEqual(after.pos, halfway.pos);
    assert.equal(after.timi, true);
    await page.tap("#book");
    await button("Mes indices · 6");
    await button("Revoir le chaton");
    await page.evaluate(() => inspectProof());
    await button("Retour aux indices");
    assert.match(await page.innerText("h2"), /La preuve/);
    assert.deepEqual(
      await page.evaluate(() => JSON.parse(localStorage.berteSave)),
      after,
    );
    await seed();
    await page.evaluate(() => drive(13, false, 60));
    await button("Réessayer");
    assert.deepEqual(await page.evaluate(() => inspectSpin()), {
      scene: true,
      passed: 0,
      miss: 0,
      x: 0,
    });
    const loss = await page.evaluate(() => drive(13, false, 30));
    assert.equal(loss.step, 5);
    assert.equal(loss.spin.miss, 5);
    assert.equal(loss.spin.motion, undefined);
    await page.reload();
    await page.tap("#start");
    await button("Mode histoire");
    await page.reload();
    await page.tap("#start");
    assert.equal(await page.innerText("h2"), "Bernadette");
    await seed();
    for (let i = 1; i <= 12; i++) {
      await page.tap("#lanes .next");
      const saved = await page.evaluate((n) => drive(n, true, 30, "touch"), i);
      assert.equal(saved.spin.passed, i);
      assert.equal(saved.spin.miss, 0);
    }
    await page.evaluate(() => drive(13, true, 30, "touch"));
    assert.deepEqual(
      await page.evaluate(() => hints),
      [0.85, -0.85, 0, 0.85, 0, -0.85, 0.85, 0.85, 0, -0.85, 0, 0.85],
    );
    assert.equal(await page.isVisible("#lanes"), false);
    assert.equal(await page.innerText("h2"), "Bernadette");
    assert.deepEqual(errors, []);
    console.log(
      "Essorage à 30 et 60 Hz, veille, reprise, victoire, échec et mode histoire validés",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
