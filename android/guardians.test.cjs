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
    const page = await browser.newPage({
      viewport: { width: 720, height: 360 },
      hasTouch: true,
      isMobile: true,
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const source =
      fs
        .readFileSync("game.js", "utf8")
        .replace(
          "pad = Array.from(navigator.getGamepads",
          "pad = nativePad || Array.from(navigator.getGamepads",
        )
        .replaceAll("requestAnimationFrame(frame);", "") +
      "\n" +
      fs.readFileSync("android/bridge.js", "utf8") +
      `
 window.sounds={};
 window.interruptDuel=()=>{
   const press=i=>{berteKey(i,true,3);berteKey(i,false,3)};
   press(3);
   const challenges=[...$("panel").querySelectorAll("button")].find(b=>b.textContent.includes("Défis"));
   if(!challenges)throw Error("Défis absents");
   challenges.focus();press(0);press(13);press(0);
   if(!duel||health!==1||!arena.visible)throw Error("Défi à la manette");
   berteAxes([0,1,0,0,0,0,0,0,0,0],3);
   for(let i=0;i<12;i++){time+=1/30;move(1/30)}
   if(!edgeMarks.visible||dist(stageBoss.x,stageBoss.z)>arenaRadius)throw Error("Bord du duel");
   hud();draw(1/30);
 };
 window.pauseDuel=()=>{
   berteSleep();
   if(mode!=="menu"||!$("panel").textContent.includes("Quitter le défi"))throw Error("Veille en défi");
   return JSON.parse(localStorage.berteSave);
 };
 window.runBattle=(index,expected)=>{
   start();
   if(expected!=null){
     if(mode!=="talk" || s.victory!==expected ||
        $("panel").querySelector("p").textContent!==guardians[expected].victory)
       throw Error("Réplique de victoire perdue "+expected);
     if(index%2) $("panel").querySelector("button").click();
     else {berteKey(0,true,3);berteKey(0,false,3)}
     if(JSON.parse(localStorage.berteSave).victory!=null)throw Error("Victoire non acquittée");
   }
   if(mode!=="play")throw Error("Exploration interrompue");
   hud();
   const hz=index%2?30:60,dt=1/hz;
   if(s.won.length!==index+1 || s.won.some(id=>foes[id].a.visible))throw Error("Reprise "+index);
   if(s.gift!=="lunettes"||!s.timi||!s.side||s.coins.length!==24)throw Error("Souvenirs");
   const initial=P.toArray();
   if(!objective())return {initial,complete:$("quest").textContent};
   const [x,z,,name]=objective();
   const press=i=>{berteKey(i,true,3);berteKey(i,false,3)};
   let walk=0,hits=0,damage=0,presses=0;
   const foe=foes.find(f=>f.name===name);
   const touchAttack=type=>touchActions.hit.dispatchEvent(new PointerEvent(type,{pointerId:11,pointerType:"touch",bubbles:true}));
   for(let i=0;i<1800;i++){
     const node=directions(x,z)[0];
     const length=Math.max(.12,dist(node.x,node.z));
     const stop=dist(x,z)<3.5;
     berteAxes([stop?0:(node.x-P.x)/length,stop?0:(node.z-P.z)/length,0,0,0,0,0,0,0,0],3);
     const oldP=P.clone(),oldHealth=health,oldHp=foe.hp;
     time+=dt;move(dt);hud();
     walk+=P.distanceTo(oldP);
     if(health<oldHealth)damage+=oldHealth-health;
     if(stageBoss && dist(stageBoss.x,stageBoss.z)<4 && attack<=0 && (index<2||presses===0)){
       if(index%2){
         touchAttack("pointerdown");
         if(index<2)touchAttack("pointerup");
       }else if(index<2)press(7);
       else berteKey(7,true,3);
       presses++;
     }
     if(foe.hp<oldHp)hits++;
     if(mode==="talk"){
       if(s.won.length!==index+2)throw Error("Défaite "+name);
       if(index===2)berteKey(7,false,3);
       if(index===3)touchAttack("pointerup");
       if(hits!==foe.max||presses!==(index<2?hits:1))throw Error("Cadence "+name+" "+hits+" "+presses);
       berteSleep();
       const saved=JSON.parse(localStorage.berteSave);
       return {initial,victory:saved.victory,won:saved.won,position:P.toArray(),checkpoint:saved.pos,walk,hits,presses,damage,name};
     }
   }
   throw Error("Trajet bloqué "+JSON.stringify({name,P,x,z}));
 };
 `;
    const js = require("esbuild").buildSync({
      stdin: { contents: source, resolveDir: process.cwd() },
      bundle: true,
      write: false,
      minify: true,
    }).outputFiles[0].text;
    const body = fs
      .readFileSync("template.html", "utf8")
      .replace(/FILE\(.*?\)/g, "")
      .replace("/*JS*/", () => js);
    const url = "https://appassets.androidplatform.net/index.html";
    await page.route(url, (r) => r.fulfill({ contentType: "text/html", body }));
    await page.goto(url);
    await page.evaluate(
      () =>
        (localStorage.berteSave = JSON.stringify({
          step: 12,
          pos: [0, 0.05, 14],
          coins: Array.from({ length: 24 }, (_, i) => i),
          side: true,
          timi: true,
          gift: "lunettes",
          won: [0],
        })),
    );
    let expected;
    let previous = [0, 0.05, 14];
    for (let index = 0; index <= 4; index++) {
      await page.reload();
      const result = await page.evaluate(([i,id]) => window.runBattle(i,id), [index,expected]);
      console.log(result);
      assert.deepEqual(result.initial, previous);
      if (index === 4) {
        assert.match(result.complete, /Tout trouvé/);
        break;
      }
      assert.equal(result.won.length, index + 2);
      assert.deepEqual(result.checkpoint, result.position);
      assert.equal(result.victory,result.won.at(-1));
      expected=result.victory;
      previous = result.position;
    }
    await page.evaluate(() => window.interruptDuel());
    if (process.argv.includes("--galerie"))
      await page.screenshot({path:"/tmp/berte-arene.jpg",quality:94});
    const paused = await page.evaluate(() => window.pauseDuel());
    assert.deepEqual(paused.pos, previous);
    assert.equal(paused.won.length, 5);
    assert.equal(paused.medals, undefined);
    await page.reload();
    const resumed = await page.evaluate(() => window.runBattle(4));
    assert.deepEqual(resumed.initial, previous);
    assert.match(resumed.complete, /Tout trouvé/);
    console.log("Défi interrompu et reprise hors arène validés");
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
