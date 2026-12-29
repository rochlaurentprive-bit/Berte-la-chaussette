const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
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
      viewport: { width: 533, height: 300 },
      isMobile: true,
      hasTouch: true,
    });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    const url = "https://appassets.androidplatform.net/index.html",
      body = fs.readFileSync(process.argv[2]);
    await p.route("**/*", (r) => {
      if (r.request().url() === url)
        return r.fulfill({ contentType: "text/html", body });
      errors.push("Requête externe");
      return r.abort();
    });
    await p.goto(url);
    const jump = p.locator('[data-a="jump"]');
    for (const [step, x, z] of [[2,-4,7],[9,-3,-9]]) {
      await p.evaluate(([step,x,z]) => {
        berteSleep();
        localStorage.berteSave = JSON.stringify({
          step, pos:[x,.05,z],view:{yaw:0,pitch:.38},
        });
      },[step,x,z]);
      await p.reload();
      await p.tap("#start");
      await p.getByRole("button",{name:"Saute !",exact:true}).waitFor();
      assert.equal(await jump.evaluate(b=>getComputedStyle(b).backgroundColor),"rgb(153, 245, 223)");
      assert.match(await p.innerText("#quest"),/Saute !/);
      if(process.argv.includes("--galerie"))
        await p.screenshot({path:"/tmp/berte-saut-"+step+".jpg",quality:96});
      await jump.tap();
      // Fermer dès la deuxième indication, pendant la montée.
      await p.waitForFunction(()=>{
        if(document.querySelector('[data-a="jump"]').textContent!=="Encore !")return false;
        berteSleep();
        return true;
      });
      const checkpoint = await p.evaluate(()=>JSON.parse(localStorage.berteSave));
      assert.equal(checkpoint.flight.jumps,1);
      assert.ok(checkpoint.flight.vy>0);
      await p.reload();
      await p.tap("#start");
      await p.waitForFunction(()=>{
        const b=document.querySelector('[data-a="jump"]');
        if(b.textContent!=="Encore !")return false;
        b.dispatchEvent(new PointerEvent("pointerdown",{pointerType:"touch",bubbles:true}));
        return true;
      });
      await p.waitForFunction(()=>{
        const b=document.querySelector('[data-a="jump"]');
        if(b.dataset.jumps!=="0")return false;
        if(b.hasAttribute("data-climb")||b.textContent!=="Saut")throw Error("Troisième saut");
        berteSleep();
        return true;
      });
      assert.equal(await p.evaluate(()=>JSON.parse(localStorage.berteSave).flight.jumps),2);
    }
    const keyboard = await browser.newPage({viewport:{width:860,height:480}});
    keyboard.on("pageerror",e=>errors.push(e.message));
    await keyboard.route("**/*",r=>{
      if(r.request().url()===url)return r.fulfill({contentType:"text/html",body});
      errors.push("Requête externe au clavier");
      return r.abort();
    });
    await keyboard.addInitScript(()=>{
      localStorage.berteSave=JSON.stringify({step:2,pos:[-4,.05,7]});
      localStorage.berteOptions=JSON.stringify(sessionStorage.defaultKeys ? {} : {keys:{jump:"KeyV"}});
    });
    await keyboard.goto(url);
    await keyboard.click("#start");
    await keyboard.locator("#quest").filter({hasText:"V · Saute !"}).waitFor();
    const focusId=()=>keyboard.evaluate(()=>document.activeElement.id);
    for (const id of ["quest","book","pause","guide"]) {
      await keyboard.keyboard.press("Tab");
      assert.equal(await focusId(),id);
    }
    await keyboard.keyboard.press("Enter");
    await keyboard.keyboard.press("Shift+Tab");
    assert.equal(await focusId(),"pause");
    await keyboard.keyboard.press("Enter");
    await keyboard.locator("#panel").waitFor({state:"visible"});
    await keyboard.keyboard.press("Escape");
    await keyboard.locator("#hud").waitFor({state:"visible"});
    await keyboard.keyboard.press("v");
    await keyboard.locator("#quest").filter({hasText:"V · Encore !"}).waitFor();
    // Le clic sur la flèche ne doit pas détourner le prochain saut.
    await keyboard.evaluate(()=>{sessionStorage.defaultKeys="1"});
    await keyboard.reload();
    await keyboard.click("#start");
    await keyboard.locator("#quest").filter({hasText:"Espace · Saute !"}).waitFor();
    await keyboard.click("#guide");
    assert.notEqual(await focusId(),"guide","La flèche conserve Espace après un clic");
    await keyboard.keyboard.press("Space");
    await keyboard.locator("#quest").filter({hasText:"Espace · Encore !"}).waitFor();
    assert.deepEqual(errors,[]);
    console.log("Saut tactile, veille, rechargement et deuxième impulsion sur les deux piles, touche V personnalisée");
  } finally {
    await browser.close();
  }
})().catch(e=>{console.error(e);process.exitCode=1});
