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
    const page = await browser.newPage({
      viewport: { width: 640, height: 360 },
      isMobile: true,
      hasTouch: true,
    });
    const url = "https://appassets.androidplatform.net/index.html";
    const body = fs.readFileSync(process.argv[2]);
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.route("**/*", (route) => {
      if (route.request().url() === url)
        return route.fulfill({ contentType: "text/html", body });
      errors.push("Accès extérieur");
      return route.abort();
    });
    const tap = (name) => page.getByRole("button", { name, exact: true }).tap();
    const rect = (selector) => page.locator(selector).boundingBox();
    const read = () => page.evaluate(() => JSON.parse(localStorage.berteSave));
    const client = await page.context().newCDPSession(page);
    const send = (type, ...touchPoints) =>
      client.send("Input.dispatchTouchEvent", { type, touchPoints });
    await page.goto(url);
    await page.evaluate(() => {
      localStorage.berteSave = JSON.stringify({
        step: 1,
        pos: [0, 0.05, 20],
        view: { yaw: 0, pitch: 0.38 },
      });
    });
    await page.tap("#options");
    await tap("Confort");
    await page.tap('[data-field="stickRight"]');
    await page.reload();
    await page.tap("#start");
    await page.locator("#stick").waitFor();
    for (const right of [true, false]) {
      for (const width of [320,640]) {
        await page.setViewportSize({width,height:width===320?200:360});
        const stick = await rect("#stick"),
          jump = await rect("[data-a=jump]");
        assert.equal(stick.x > jump.x, right);
        if (width===320) assert.equal(stick.width,74);
        const thumb = {
          id: 1,
          x: stick.x + stick.width / 2,
          y: stick.y + stick.height / 2,
        };
        const action = {
          id: 2,
          x: jump.x + jump.width / 2,
          y: jump.y + jump.height / 2,
        };
        // Revenir vers le centre pour ne pas buter sur l’étagère en
        // enchaînant les quatre courses sans réinitialiser la partie.
        const before = await read();
        const direction = before.pos[0] > 0 ? -1 : 1;
        const run = { ...thumb, x: thumb.x + direction * stick.width * 0.51 };
        if (process.argv.includes("--galerie"))
          await page.screenshot({
            path: width===320 ? "/tmp/berte-compact-"+(right?"droite":"gauche")+".jpg" : right
              ? "/tmp/berte-stick-right.jpg"
              : "/tmp/berte-stick-left.jpg",
            quality: 95,
          });
        await send("touchStart", thumb);
        await send("touchMove", run);
        await page.locator("#stick.running").waitFor();
        const nub = await rect("#nub");
        assert.ok((nub.x + nub.width/2 - thumb.x) * direction > 0);
        await send("touchStart", run, action);
        await page.waitForFunction(
          () => document.querySelector("[data-a=jump]").dataset.jumps === "1",
        );
        await send("touchEnd", action);
        await send("touchEnd");
        await page.tap("#pause");
        const after = await read();
        assert.ok(
          (after.pos[0] - before.pos[0]) * direction > 0,
          JSON.stringify({ right, before, after }),
        );
        assert.equal(after.step, 1);
        if(width===320){
          await tap("Reprendre");
          await page.waitForFunction(
            () => document.querySelector("[data-a=jump]").dataset.jumps === "2",
          );
        }
      }
      if (right) {
        await tap("Réglages");
        await tap("Confort");
        await page.tap('[data-field="stickRight"]');
        await tap("Retour");
        await tap("Retour");
        await tap("Reprendre");
        await page.waitForFunction(
          () => document.querySelector("[data-a=jump]").dataset.jumps === "2",
        );
      }
    }
    assert.deepEqual(errors, []);
    console.log(
      "Joystick des deux côtés, course et saut à deux doigts, reprise et sauvegarde validés",
    );
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
