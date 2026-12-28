const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
(async () => {
  const browser = await chromium.launch({
    executablePath: "/usr/bin/chromium",
    args: ["--no-sandbox"],
  });
  try {
    const p = await browser.newPage({ isMobile: true, hasTouch: true });
    const html = readFileSync(process.argv[2], "utf8");
    await p.setContent(html.slice(0, html.indexOf("<script>")));
    await p.evaluate(async () => {
      for (const id of ["hud", "mobile"])
        document.getElementById(id).hidden = false;
      document.getElementById("life").textContent = "♥♥♥♥♥　✦ 24";
      await document.fonts.ready;
    });
    for (const [width, height] of [
      [533, 300],
      [568, 320],
      [640, 360],
      [800, 360],
      [960, 540],
      [1024, 768],
    ]) {
      await p.setViewportSize({ width, height });
      for (const mode of ["guide", "prompt", "boss"]) {
        const problems = await p.evaluate((mode) => {
          const el = (id) => document.getElementById(id);
          document.querySelector("[data-a=spell]").textContent =
            mode === "boss"
              ? "Actif 2 s"
              : mode === "prompt"
                ? "3 s"
                : "Bouclier";
          el("boss").innerHTML =
            mode === "boss"
              ? "<strong>Attention aux tourbillons !</strong><br><span>♥♥♥♥♥♥♥♥♥</span> · Approche-toi"
              : "";
          el("prompt").hidden = mode !== "prompt";
          el("prompt").textContent = "Jean-Patrique-Michel";
          el("quest").hidden = mode === "boss";
          el("quest").innerHTML =
            "<b>✦ Royaume de la mousse</b><br>Défie Seigneur des orphelines";
          el("guide").textContent = mode === "guide" ? "➤ 65 m" : "";
          const boxes = Array.from(
            document.querySelectorAll(
              "#guide,#quest,#prompt,#boss,#stats>*,#stick,#mobile button",
            ),
          ).filter((n) => n.offsetWidth);
          const issues = [];
          for (const [i, a] of boxes.entries()) {
            const r = a.getBoundingClientRect();
            const id = a.id || a.dataset.a;
            if (
              r.x < 0 ||
              r.y < 0 ||
              r.right > innerWidth ||
              r.bottom > innerHeight ||
              a.scrollWidth > a.clientWidth + 1
            )
              issues.push(id + " overflow");
            if (a.tagName === "BUTTON" && Math.min(r.width, r.height) < 48)
              issues.push(id + " too small");
            for (const b of boxes.slice(i + 1)) {
              const s = b.getBoundingClientRect();
              if (
                r.left < s.right &&
                s.left < r.right &&
                r.top < s.bottom &&
                s.top < r.bottom
              )
                issues.push(id + " / " + (b.id || b.dataset.a));
            }
          }
          return issues;
        }, mode);
        assert.deepEqual(
          problems,
          [],
          width + " " + mode + " " + problems.join(", "),
        );
      }
    }
    console.log("18 configurations tactiles sans chevauchement");
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
