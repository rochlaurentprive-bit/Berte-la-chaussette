const { chromium } = require("playwright");
const fs = require("node:fs");
const assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({
    executablePath: "/usr/bin/chromium",
    args: ["--no-sandbox", "--autoplay-policy=no-user-gesture-required"],
  });
  try {
    const p = await b.newPage();
    const errors = [];
    p.on("pageerror", (err) => errors.push(err.message));
    const web = fs.readFileSync("Berte.html", "utf8");
    const js = require("esbuild").buildSync({
      stdin: {
        contents:
          fs.readFileSync("game.js", "utf8") +
          `
window.audioCheck=()=>{
 audioStart()
 window.ready=()=>Object.keys(buf).length===9
 window.setScene=(step,spin,combat,talk)=>{
   s.step=step;P=new V(-14,0,-3.3);mode=talk?"talk":"menu";drum=spin;stageBoss=combat;mix()
 }
 window.inspectAudio=()=>Object.fromEntries(Object.entries(tracks).map(([k,g])=>[k,{running:!!g.source,level:g.gain.value,offset:g.offset||0,seam:g.startAt||0}]))
}
`,
        resolveDir: process.cwd(),
      },
      bundle: true,
      write: false,
      minify: true,
    }).outputFiles[0].text;
    const body =
      web.slice(0, web.indexOf("};", web.indexOf("const sounds=")) + 2) +
      js +
      "</script></body></html>";
    await p.route("https://appassets.androidplatform.net/index.html", (r) =>
      r.fulfill({ contentType: "text/html", body }),
    );
    await p.goto("https://appassets.androidplatform.net/index.html");
    await p.evaluate(() => window.audioCheck());
    await p.waitForFunction(() => window.ready());
    await p.evaluate(() => setScene(1, false, false, false));
    await p.waitForFunction(() => inspectAudio().wash.level > 0.15);
    const initial = await p.evaluate(() => inspectAudio());
    assert.equal(initial.theme.running, true);
    assert.equal(initial.battle.running, false);
    assert.ok(initial.wave.seam > 0.4 && initial.wash.seam > 0.4);
    await p.evaluate(() => setScene(4, false, true, false));
    await p.waitForFunction(
      () => !inspectAudio().theme.running && inspectAudio().battle.level > 0.15,
    );
    await p.evaluate(() => setScene(9, false, false, false));
    await p.waitForFunction(
      () => !inspectAudio().battle.running && inspectAudio().wave.level > 0.1,
    );
    await p.evaluate(() => setScene(12, false, false, false));
    await p.waitForFunction(() => inspectAudio().theme.level > 0.2);
    const final = await p.evaluate(() => inspectAudio());
    assert.ok(final.theme.offset > 0);
    assert.deepEqual(errors, []);
    console.log("9 fichiers décodés, transitions et reprise audio validées");
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
