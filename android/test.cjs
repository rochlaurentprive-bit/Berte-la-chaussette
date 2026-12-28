const { chromium } = require("playwright");
const { execFileSync } = require("node:child_process");
const assert = require("node:assert");
(async () => {
  const prepared = process.argv[2];
  const body = prepared
    ? require("fs").readFileSync(prepared)
    : execFileSync("unzip", ["-p", "Berte-1.0.apk", "assets/index.html"], {
        maxBuffer: 24e6,
      });
  const browser = await chromium.launch({
    executablePath: "/usr/bin/chromium",
    args: [
      "--no-sandbox",
      "--enable-unsafe-swiftshader",
      "--use-angle=swiftshader",
    ],
  });
  const p = await browser.newPage({
    viewport: { width: 800, height: 360 },
    hasTouch: true,
    isMobile: true,
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.route("https://appassets.androidplatform.net/index.html", (route) =>
    route.fulfill({ contentType: "text/html", body }),
  );
  await p.goto("https://appassets.androidplatform.net/index.html");
  await p.tap("#start");
  await p.tap("#panel button");
  await p.tap("#panel button");
  await p.tap("[data-a=jump]");
  if (prepared) {
    await p.evaluate(() => {
      berteAxes([0.6, 0, 0, 0, 0, 0, 0, 0, 0, 0], 12);
      berteReset(42);
    });
    assert.equal(await p.isVisible("#hud"), true);
    await p.evaluate(() => berteReset(12));
    assert.equal(await p.innerText("h2"), "Pause");
    await p.tap("#panel button");
    await p.tap("[data-a=jump]");
    await p.evaluate(() => {
      berteKey(9, true, 15);
      berteKey(9, false, 15);
    });
    assert.equal(await p.innerText("h2"), "Pause");
    await p.evaluate(() => berteBack());
  }
  await p.screenshot({ path: "/tmp/android.jpg" });
  await p.evaluate(() => {
    berteAxes([0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
    berteKey(9, true);
    berteKey(9, false);
  });
  assert.equal(await p.innerText("h2"), "Pause");
  await p.evaluate(() => {
    berteBack();
    berteSleep();
    berteWake();
  });
  assert.equal(await p.innerText("h2"), "Pause");
  await p.reload();
  assert.match(await p.innerText("#start"), /Continuer/);
  assert.deepEqual(errors, []);
  console.log(
    prepared ? "Android HTML" : "APK",
    "OK: touch, controller, pause, resume, local save",
  );
  await browser.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
