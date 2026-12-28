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
  let p = await b.newPage({ viewport: { width: 960, height: 540 } });
  p.on("pageerror", (e) => console.log(e));
  p.on("console", (m) => console.log(m.text().slice(0, 200)));
  await p.goto("http://127.0.0.1:8123/Berte.html");
  let shot = async (n) => {
    await p.waitForTimeout(500);
    await p.screenshot({ path: "/tmp/" + n + ".jpg" });
  };
  await shot("menu");
  await p.click("#start");
  await shot("intro");
  await p.keyboard.press("Enter");
  await p.keyboard.press("Enter");
  await shot("game");
  await p.keyboard.down("ArrowUp");
  await p.waitForTimeout(3000);
  await p.keyboard.up("ArrowUp");
  await shot("go");
  await b.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
