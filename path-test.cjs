const fs = require("fs"),
  { chromium } = require("playwright");
(async () => {
  let browser = await chromium.launch({
    executablePath: "/usr/bin/chromium",
    args: [
      "--no-sandbox",
      "--enable-unsafe-swiftshader",
      "--use-angle=swiftshader",
    ],
  });
  let page = await browser.newPage({ viewport: { width: 720, height: 480 } });
  let errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  let src =
    fs.readFileSync("game.js", "utf8") +
    `
window.testRun=(hz)=>{
 let fake={axes:[0,0,0,0],buttons:Array.from({length:18},()=>({pressed:false}))}
 Object.defineProperty(navigator,'getGamepads',{value:()=>[fake]})
 function press(i){fake.buttons[i].pressed=true;gamepad();fake.buttons[i].pressed=false;gamepad()}
 function check(a,desc){if(!a)throw Error(desc+' '+mode+' '+s.step+' '+focus)}
 press(0);press(0);press(0);check(mode==='play','start')
 press(9);check(mode==='menu','pause');press(1)
 fake.axes[1]=-1;for(let i=0;i<Math.round(.75*hz);i++){move(1/hz);hud()}fake.axes[1]=0
 check(focus==='main','stick');press(2);press(13);press(0);
 press(13);press(0);check($('panel').textContent.includes('ceinture'),'caddie');
 press(0);check($('panel').textContent.includes('repêché'),'sauvetage');press(0);press(0)
 check(s.step===1,'first')
 press(0);check(vy>0,'jump');press(6);check(spell>0,'spell')
 const routes=[
 [],[[-10,8],[-10,-11],[-18.5,-13],[-18.5,-17]],
 [[-18.5,-13],[-10,-11],[-4,1],[-4,4,true]],
 [[-10,2],[-18,1]], [[-18,13]], [[-18,1]],
 [[-10,1],[0,-17]],[[9,-14],[18,-16]],
 [[10,-9],[15,1],[16,12],[18,18]],
 [[-3,-9],[-3,-10.95,true]], [[0,13.55]], [[0,14]]
 ]
 let travelled=0,leaps=0
 function walk(x,z,climb){
   let jumpsHere=0, reactAt=Infinity;
   const delayed=hz>=60;
   for(let frame=0;frame<12*hz;frame++){
     check(mode==='play','walk interrupted')
     const dx=x-P.x,dz=z-P.z,length=Math.hypot(dx,dz)
     if(length<.16 && !jumps)break
     if(climb && jumpsHere<2){
       hud();
       if($("quest").textContent.includes(jumpsHere?"Encore !":"Saute !")){
         // Temps de réaction à la seconde indication, en conservant le stick.
         reactAt=Math.min(reactAt,frame+(delayed ? Math.round(hz*(jumpsHere ? .20 : .10)) : 0));
       }
       if(frame>=reactAt){
         press(0);leaps++;jumpsHere++;reactAt=Infinity;
       }
     }
     fake.axes[0]=length<.16?0:dx/length
     fake.axes[1]=length<.16?0:dz/length
     const prevX=P.x,prevZ=P.z
     gamepad();time+=1/hz;move(1/hz)
     travelled+=Math.hypot(P.x-prevX,P.z-prevZ)
   }
   fake.axes[0]=fake.axes[1]=0;hud()
   if(climb){
     check(jumpsHere===2 || (delayed && jumpsHere===1),"signaux de saut "+jumpsHere+" à "+hz);
     check(!jumps && P.y===ground(x,z) && P.y>1.5,"réception sur les serviettes");
     check(!$("quest").textContent.includes("Encore !"),"relance après réception");
   }
   check(dist(x,z)<.2,'blocked at '+P.toArray()+' towards '+[x,z])
 }
 for(let j=1;j<=11;j++){
 if(j===9){
   const detour=directions(-3,-12).slice(0,-1);
   check(detour.length>0,"valise du départ ignorée");
   for(const point of detour)walk(point.x,point.z);
 }
 for(let waypoint of routes[j])walk(...waypoint)
 check(j===4?stageBoss?.id===0:focus==='main','interaction at '+P.toArray())
 if(j===4){for(let i=0;i<5;i++){press(7);for(let n=0;n<Math.ceil(.5*hz);n++)move(1/hz)}}
 else press(2)
 if(j===1){press(13);press(0);check($('panel').textContent.includes('chaussure'),'retort')}
 if(j===2&&hz!==30){
   press(1);check(mode==="play"&&s.step===2,"reposer le fil");
   hud();press(2);press(13);press(0);
   check($("panel").textContent.includes("mailles roses")&&s.step===2,"maille");
   press(0);check($("panel").textContent.includes("Berte, tu es passée"),"déduction");
 }
 if(j===3){
   press(13);press(0);press(1);check(s.step===3 && $('panel').textContent.includes('innocente'),'retour interrogatoire')
   press(13);press(0);press(13);press(0);check($('panel').textContent.includes('hublot'),'Timi')
 }
 if(j===3 && (hz===20 || hz===60)){
   press(0);check(s.enquiry==="kraken","présenter le fil");
   press(13);press(0);check(s.enquiry==="defence","défense de Bernadette");
   press(0);check(interviewing && s.enquiry==="signoff","flash de la buanderie");
   press(0);check(interviewing && s.enquiry==="retort","réplique de Micheline");
   press(13);press(0);check(s.enquiry==="signoff","réécoute du flash");
   press(0);press(0);
   check(!s.enquiry && s.step===4,"reprise de la piste du Kraken");
 }
 if(j===6){
   press(0);check($('panel').textContent.includes('lavande'),'wrong answer');press(0)
   press(13);press(13);press(0);check($('panel').textContent.includes('La preuve'),'review notes')
   press(0);press(13);press(0)
 }
 if(j===7 && hz===30){
   press(13);press(0);check(tagBack && s.step===7,"dessin de Timéo");
   press(0);check(!tagBack && s.step===7,"A retourne la carte");
   press(0);check(tagBack && s.step===7,"A montre encore le dessin");
   press(1);check(!tagBack && mode==="talk","retour au code PPT");
   check(document.activeElement.innerText.includes("téléphone"),"B revient au départ");
 }
 if(j===8){
   check(interviewing&&morning.phone.visible&&!morning.reporter.visible,"téléphone");
   press(13);press(0);check(s.call==="describe"&&$("panel").textContent.includes("chatons"),"motifs");
   press(1);check(s.call==="question","répéter");
   press(1);check(!s.call&&mode==="play","raccrocher");
   hud();press(2);press(0);
   check(viewingCard&&s.call==="reveal"&&s.step===8,"Tahiti au téléphone");
   press(0);check(interviewing&&s.call==="reaction","Micheline surprise");
 }
 if(j===9){check(!s.call,"fin appel");press(13);press(0)}
 if(j===11){press(0);check($('panel').textContent.includes('lunettes'),'souvenir')}
 if(j===5){for(let name of ['Lav','Rin','Ess'])Array.from($('panel').querySelectorAll('button')).find(b=>b.textContent.startsWith(name)).click()}
 if(j===5){
   const start=hz===20 ? -1 : hz===30 ? 0 : 1;
   if(start)press(start<0 ? 14 : 15);
   check(!drum && (s.startLane??0)===start,"piste avant départ");
   press(0);
   check(drum && drum.x===start*2 && s.spin.x===drum.x && s.startLane==null,"piste au départ");
 }
 for(let i=0;i<5&&mode==='talk';i++)press(0)
 if(j===5){check(drum,'drum');let render=r.render;r.render=()=>{};for(let t=0;t<20*hz&&drum;t++){let o=drum.obstacles.find(o=>!o.passed);fake.axes[0]=o?clamp(o.safe*2-drum.x,-1,1):0;spinFrame(1/hz)}fake.axes[0]=0;r.render=render;check(mode==='talk','spin finished');press(0)}
 check(s.step===j+1,'mission '+j)
 }
 check(s.won.includes(0),'kraken');press(0);press(3);check(mode==='menu','book');press(1)
 check(mode==="play" && s.step===12 && s.gift==="lunettes","retour de Tahiti");
 const final=loadGame(storage);
 check(final.step===12&&final.gift===s.gift&&final.won.includes(0),"progression finale");
 return {hz,mode,step:s.step,travelled,leaps,won:s.won}
}`;
  let js = require("esbuild").buildSync({
    stdin: { contents: src, resolveDir: process.cwd() },
    bundle: true,
    write: false,
    minify: true,
  }).outputFiles[0].text;
  await page.route("**/Berte.html", (route) => {
    let body = fs.readFileSync("Berte.html", "utf8");
    body =
      body.slice(0, body.indexOf("};", body.indexOf("const sounds=")) + 2) +
      js +
      "</script></body></html>";
    return route.fulfill({ contentType: "text/html", body });
  });
  await page.addInitScript(() => localStorage.clear());
  const runs = [];
  for (const hz of [20, 30, 60, 90]) {
    await page.goto("http://127.0.0.1:8123/Berte.html");
    const run = await page.evaluate(rate => window.testRun(rate), hz);
    console.log(run);
    runs.push(run);
  }
  const lengths = runs.map(run => run.travelled);
  require("node:assert/strict").ok(Math.max(...lengths)-Math.min(...lengths)<3,"Écart de parcours");
  require("node:assert/strict").deepEqual(errors,[]);
  await browser.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
