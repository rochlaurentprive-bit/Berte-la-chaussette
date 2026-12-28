const { chromium } = require("playwright");
(async () => {
  let b = await chromium.launch({
    executablePath: "/usr/bin/chromium",
    args: [
      "--no-sandbox",
      "--enable-unsafe-swiftshader",
      "--use-angle=swiftshader",
    ],
  });
  let p = await b.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  p.on("pageerror", (e) => console.log(e));
  p.on("console", (m) => console.log(m.text().slice(0, 200)));
  await p.addInitScript(() => {
    window.loaded = 0;
    let orig = AudioContext.prototype.decodeAudioData;
    AudioContext.prototype.decodeAudioData = function (a) {
      return orig.call(this, a).then((x) => {
        window.loaded++;
        return x;
      });
    };
  });
  await p.goto("http://127.0.0.1:8123/Berte.html");
  let shot = async (n) => {
    await p.waitForTimeout(300);
    await p.screenshot({ path: "/tmp/" + n + ".jpg" });
  };
  await shot("phone");
  await p.tap("#start");
  await p.tap("#panel button");
  await p.tap("#panel button");
  await shot("touch");
  await p.tap('[data-a="jump"]');
  await p.tap("#pause");
  await p.waitForFunction(() => window.loaded === 9);
  console.log(
    await p.evaluate(() => [
      window.loaded,
      document.querySelector("h2").textContent,
      localStorage.berteSave,
    ]),
  );
  await p.reload();
  console.log(await p.innerText("#start"));
  await b.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
