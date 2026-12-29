const { chromium } = require("playwright"),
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
      viewport: { width: 533, height: 300 },
      isMobile: true,
      hasTouch: true,
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const url = "https://appassets.androidplatform.net/index.html",
      body = require("fs").readFileSync(process.argv[2]);
    // Seule la page locale de la WebView est disponible pendant le direct.
    await page.route("**/*", (route) => {
      if (route.request().url() === url)
        return route.fulfill({ contentType: "text/html", body });
      errors.push("Requête externe inattendue");
      return route.abort();
    });
    await page.goto(url);
    const tap = name => page.getByRole("button",{name,exact:true}).tap();
    const key = i => page.evaluate(i=>{berteKey(i,true,6);berteKey(i,false,6)},i);
    const read = () => page.evaluate(()=>JSON.parse(localStorage.berteSave));
    const install = async data => {
      await page.evaluate(data => {
        berteSleep();
        localStorage.berteSave = JSON.stringify(data);
      }, data);
      await page.reload();
      await page.tap("#start");
    };
    const picture = async name => {
      if (!process.argv.includes("--galerie")) return;
      await page.setViewportSize({width:900,height:506});
      await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
      await page.screenshot({path:"/tmp/berte-"+name+".jpg",quality:95});
    };
    const home = {step:12, pos:[0,.05,20], pin:7, signature:"fleur",coins:[2], side:true,
      gift:"lunettes",won:[0,1,2,3,4],view:{yaw:.6,pitch:.42}};
    await install({...home,shells:[2,0],beachTrip:{pos:[0,.05,15],pin:1}});
    assert.equal(await page.innerText("#shellBag"),"2 / 3");
    await tap("Mes coquillages · 2 sur 3");
    assert.match(await page.innerText("h2"),/Corail/);
    await key(4);
    assert.match(await page.innerText("h2"),/Soleil/);
    await key(1);
    assert.ok(await page.isVisible("#hud"));
    await key(2);
    assert.equal(await page.innerText("h2"),"La valise de Gérard");
    assert.match(await page.innerText("#panel"),/Bac à linge/);
    for(const [width,height] of [[320,200],[360,203],[360,640],[533,300]]){
      await page.setViewportSize({width,height});
      const fits=await page.locator("#panel").evaluate(p=>
        p.scrollHeight<=p.clientHeight+1 && p.scrollWidth<=p.clientWidth+1 &&
        p.querySelector("p").offsetHeight>0 &&
        [...p.querySelectorAll("button")].every(b=>b.offsetHeight>=48));
      assert.ok(fits,"valise "+width+"×"+height);
      if(width===320 && process.argv.includes("--galerie"))
        await page.screenshot({path:"/tmp/berte-valise-mini.jpg",quality:95});
    }
    await key(15);
    assert.equal(await page.evaluate(()=>document.activeElement.textContent),"Rentrer");
    await key(1);
    assert.equal((await read()).beachTrip.pin,1);
    await key(2);
    await tap("Rester");
    await page.evaluate(()=>{berteSleep();berteWake()});
    assert.deepEqual((await read()).shells,[2,0]);
    assert.deepEqual((await read()).pos,home.pos);
    await install(home);
    await page.tap("#book");
    await tap("Épilogue");
    await tap("Tahiti");
    await tap("Partir avec Berte");
    assert.match(await page.innerText("#quest"),/Corail/);
    await tap("Les trésors du lagon · 0 sur 3");
    await tap("Continuer");
    await page.tap("#quest");
    assert.equal(await page.innerText("h2"), "Plan de Tahiti");
    await key(5);
    await key(8);
    assert.ok(await page.isVisible("#hud"));
    assert.match(await page.innerText("#quest"),/Corail/);
    assert.equal((await read()).pin,7);
    // Le premier contact après la manette réaffiche les commandes.
    await page.touchscreen.tap(265,135);
    assert.match(await page.innerText("#quest"),/Corail/);
    await tap("Suivant");
    assert.equal((await read()).beachTrip.pin,1);
    await tap("Plan");
    await tap("Coquillage suivant");
    await tap("Retour");
    assert.match(await page.innerText("#quest"),/Lavande/);
    await key(7);
    assert.equal((await read()).beachTrip.pin,2);
    await key(7);
    assert.equal((await read()).beachTrip.pin,0);
    await key(6);
    assert.match(await page.innerText("#panel"),/Coquillage/);
    await tap("Coquillage suivant");
    assert.match(await page.innerText("#panel"),/Lavande/);
    await key(5);
    assert.match(await page.innerText("#panel"),/Soleil/);
    await tap("Me guider");
    await page.evaluate(()=>berteSleep());
    const first=await read();
    assert.equal(first.beachTrip.pin,2);
    assert.equal(first.pin,7);
    assert.deepEqual(first.pos,home.pos);
    // Examiner Lavande sans déplacer le repère Soleil ni le bouton de la maison.
    await install({...first,beachTrip:{pos:[-10.5,.05,0],pin:2,view:{yaw:.4,pitch:.38}}});
    await tap("Cadrer");
    await page.waitForFunction(()=>document.querySelector("#prompt").textContent.includes("Lavande"));
    await page.evaluate(async()=>{
      let duration=0, last=await new Promise(requestAnimationFrame);
      while(duration<400){
        const next=await new Promise(requestAnimationFrame);
        duration+=Math.min(50,next-last);
        last=next;
      }
    });
    await picture("detour-lavande");
    assert.match(await page.innerText("#quest"),/Soleil/);
    await tap("Ramasser Lavande");
    const detour=await read();
    assert.equal(detour.beachTrip.pin,2);
    assert.equal(detour.pin,7);
    assert.equal(detour.beachTrip.found,1);
    assert.ok(Math.abs(detour.beachTrip.view.yaw-(Math.PI/2-1.26))<.01);
    await tap("Continuer");
    assert.match(await page.innerText("#quest"),/Soleil/);
    // Le test de déplacement parcourt les trois trajets au stick. Ici on
    // recharge juste avant le dernier ramassage pour éprouver la WebView.
    await install({...first,shells:[0,1],beachTrip:{pos:[10.5,.05,-14.3],view:{yaw:0,pitch:.3}}});
    assert.match(await page.innerText("#quest"),/Soleil/);
    await tap("Viser");
    assert.equal((await read()).pin,7);
    await picture("lagon");
    await key(2);
    assert.match(await page.innerText("#panel"),/Pacifique/);
    assert.deepEqual((await read()).shells,[0,1,2]);
    const found=await read();
    assert.equal(found.beachTrip.found,2);
    await page.reload();
    assert.match(await page.innerText("body"),/Tahiti · Soleil/);
    await page.tap("#start");
    assert.match(await page.innerText("#panel"),/Pacifique/);
    assert.deepEqual(await read(),found);
    const checkLayout=async name=>{
      for(const [width,height] of [[320,200],[360,203],[360,640],[533,300]]){
        await page.setViewportSize({width,height});
        const layout=await page.locator("#panel").evaluate(el=>({
          top:el.getBoundingClientRect().top,
          overflow:Math.max(el.scrollWidth-el.clientWidth,el.scrollHeight-el.clientHeight),
          buttons:[...el.querySelectorAll("button")].every(b=>b.offsetHeight>=48&&b.scrollWidth<=b.clientWidth+1)
        }));
        assert.ok(layout.top>=Math.min(100,height*.30)&&layout.overflow<=1&&layout.buttons,
          JSON.stringify({width,height,layout}));
        if(width===320&&process.argv.includes("--galerie"))
          await page.screenshot({path:"/tmp/berte-"+name+"-mini.jpg",quality:95});
      }
    };
    await checkLayout("trouvaille");
    await picture("trouvaille");
    await tap("Rentrer à la maison");
    assert.match(await page.innerText("#panel"),/oreille/);
    await checkLayout("offre");
    await tap("Autre coquillage");
    assert.match(await page.innerText("#panel"),/Lavande/);
    await key(5);
    assert.match(await page.innerText("#panel"),/Soleil/);
    assert.equal((await read()).shellGift,2);
    await picture("choix-du-coquillage");
    await key(0);
    assert.match(await page.innerText("#panel"),/tours par minute/);
    assert.equal(await page.innerText("#panel h2"),"Micheline");
    await page.evaluate(()=>berteSleep());
    await page.reload();
    assert.match(await page.innerText("body"), /Écouter la mer · 2\/4/);
    await page.tap("#start");
    assert.match(await page.innerText("#panel"),/tours par minute/);
    await picture("mer");
    await key(0);
    assert.match(await page.innerText("#panel"),/maillot de Gérard/);
    await key(0);await key(0);
    const after=await read();
    for(const k of ["step","pin","signature","gift","pos","coins","view"]) assert.deepEqual(after[k],home[k]);
    assert.equal(after.beachTrip,undefined);
    assert.equal(after.shellHeard,true);
    assert.equal(after.shellLine,undefined);
    await page.tap("#book");
    await tap("Épilogue");
    await tap("Tahiti");
    await tap("Écouter la mer");
    assert.match(await page.innerText("#panel"),/Soleil/);
    await key(4);
    assert.match(await page.innerText("#panel"),/Lavande/);
    const screen=await page.context().newCDPSession(page);
    for(const [type,touchPoints] of [["touchStart",[{x:230,y:32}]],["touchMove",[{x:110,y:32}]],["touchEnd",[]]])
      await screen.send("Input.dispatchTouchEvent",{type,touchPoints});
    assert.match(await page.innerText("#panel"),/Soleil/);
    await key(0);await key(0);await key(0);await key(0);
    assert.match(await page.innerText("#panel"),/trésors du lagon/);
    assert.deepEqual(await read(),after);
    // La scène bonus reste optionnelle et ne change pas le point de retour.
    await install({...home, alarm:78,onTime:true,peg:true,shells:[2,0,1],shellLine:3});
    await tap("Photo à Tahiti");
    assert.match(await page.innerText("#poseName"), /Tahiti/);
    assert.equal((await read()).shellHeard,true);
    await tap("Clic !");
    await picture("photo-crepuscule");
    const printed = await read();
    assert.equal(printed.photo,3);
    assert.deepEqual(printed.pos,home.pos);
    assert.equal(printed.shellLine,undefined);
    await tap("Retour aux indices");
    assert.match(await page.innerText("#panel"),/Indice 12/);
    assert.deepEqual(errors,[]);
    console.log("Tahiti hors ligne, reprise, écoute et point de retour validés");
  } finally {
    await browser.close();
  }
})().catch(e=>{console.error(e);process.exitCode=1});
