// Contrôler les cinq maquettes sans attendre une défaite à chaque format.
const { chromium } = require("playwright");
const fs = require("node:fs");
const assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({
    executablePath: "/usr/bin/chromium",
    args: [
      "--no-sandbox",
      "--use-angle=swiftshader",
      "--enable-unsafe-swiftshader",
    ],
  });
  try {
    const p = await browser.newPage({
      isMobile: true,
      hasTouch: true,
      viewport: { width: 533, height: 300 },
      reducedMotion: "reduce",
    });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.setContent(
      fs.readFileSync("template.html", "utf8").replace(/FILE\(.*?\)/g, ""),
    );
    await p.evaluate(() => {
      window.requestAnimationFrame = () => 0;
    });
    const js = require("esbuild").buildSync({
      stdin: {
        resolveDir: process.cwd(),
        contents:
          fs.readFileSync("game.js", "utf8") +
          `
      storage={getItem:()=>null,setItem:()=>{}};
      s={step:4,pos:[0,.05,19],coins:[],won:[],costume:0};
      init();
      window.resizeCoach=resize;
      window.coachAngle=()=>{draw(.016);return adviceRoom.model.rotation.y};
      window.shouldRepaint=()=>{
        const before=r.info.render.frame;
        resize();draw(.016);
        return before+1===r.info.render.frame;
      };
      window.drawBack=()=>{
        draw(.016);
        if(Math.abs(adviceRoom.medal.rotation.y+Math.PI+.2)>.001)throw Error("Mauvais revers");
      };
      window.shoulder=i=>{
        const pad={index:0,connected:true,axes:[0,0,0,0],
          buttons:Array.from({length:17},()=>({pressed:false,value:0}))};
        navigator.getGamepads=()=>[pad];
        gamepad();
        pad.buttons[i]={pressed:true,value:1};
        gamepad(); gamepad();
        pad.buttons[i]={pressed:false,value:0};
        gamepad();
      };
      window.showCoach=(i,rematch)=>{
        const f=foes[i],body=f.a.children[0];
        const before=body.morphTargetInfluences[0];
        if(rematch==="medal"){
          s.medals=[0,1,2,3,4];
          medalPanel(f);
        }else lossPanel(f,rematch);
        draw(.016);
        const shot=adviceRoom;
        if(rematch==="medal"){
          if(!shot.medal.visible||shot.model.parent!==shot.medal)throw Error("Relief absent");
        }else if(shot.medal?.visible||shot.model.parent!==shot.room)throw Error("Médaille en combat");
        const count=r.info.render.frame;
        draw(.016);
        const card=$("panel");
        return {
          count:shot.models.filter(m=>m?.visible).length,
          overflow:card.scrollHeight>card.clientHeight+1||card.scrollWidth>card.clientWidth+1,
          small:[...card.querySelectorAll("button")].some(b=>b.offsetHeight<48||b.scrollWidth>b.clientWidth+1),
          room:card.getBoundingClientRect().top,
          static:r.info.render.frame===count,
          unchanged:body.morphTargetInfluences[0]===before,
          shared:shot.model.geometry===body.geometry
        };
      };`,
      },
      bundle: true,
      write: false,
      minify: true,
    }).outputFiles[0].text;
    await p.addScriptTag({ content: js });
    for (const [width, height] of [
      [320, 200],
      [360, 203],
      [533, 300],
      [900, 506],
      [360, 720],
    ]) {
      await p.setViewportSize({ width, height });
      await p.evaluate(() => resizeCoach());
      for (const rematch of ["medal", false, true])
        for (let id = 0; id < 5; id++) {
          const result = await p.evaluate(
            ([i, duel]) => showCoach(i, duel),
            [id, rematch],
          );
          if (
            process.argv.includes("--galerie") &&
            (id === 0 || id === 3 || width === 900)
          )
            await p.screenshot({
              path:
                (rematch === "medal"
                  ? "/tmp/medal-"
                  : rematch
                    ? "/tmp/duel-"
                    : "/tmp/timi-") +
                width +
                "-" +
                height +
                "-" +
                id +
                ".jpg",
              quality: 94,
            });
          if (rematch === "medal") {
            await p.evaluate(() => {
              shoulder(5);
              drawBack();
            });
            if (process.argv.includes("--galerie") && width === 900)
              await p.screenshot({
                path: "/tmp/emblem-" + id + ".jpg",
                quality: 94,
              });
          }
          const {
            count,
            room,
            small,
            overflow,
            static: fixed,
            unchanged,
            shared,
          } = result;
          assert.ok(
            count === 1 &&
              room >= 54 &&
              !small &&
              !overflow &&
              fixed &&
              unchanged &&
              shared,
            JSON.stringify({ width, height, id, ...result }),
          );
        }
    }
    assert.ok(await p.evaluate(() => shouldRepaint()));
    const touch = await p.context().newCDPSession(p);
    async function swipe(x, y, type = "touchEnd") {
      for (const [action, points] of [
        ["touchStart", [{ x: 210, y: 110 }]],
        ["touchMove", [{ x, y }]],
        [type, []],
      ])
        await touch.send("Input.dispatchTouchEvent", {
          type: action,
          touchPoints: points,
        });
    }
    const angle = () => p.evaluate(() => coachAngle());
    const start = await angle();
    await swipe(160, 190);
    await swipe(120, 110, "touchCancel");
    assert.equal(await angle(), start);
    await swipe(120, 110);
    assert.equal(await angle(), start - Math.PI / 4);
    await p.evaluate(() => shoulder(4));
    assert.equal(await angle(), start);
    await p.evaluate(() => shoulder(5));
    assert.equal(await angle(), start - Math.PI / 4);
    assert.deepEqual(errors, []);
    console.log(
      "75 bilans, boutons, géométrie partagée et réduction des animations validés",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
