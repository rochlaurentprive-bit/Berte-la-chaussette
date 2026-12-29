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
    let count = 0;
    for (const [width, height] of [
      [320, 200],
      [344, 200],
      [359, 202],
      [360, 203],
      [375, 211],
      [384, 216],
      [400, 225],
      [412, 232],
      [432, 243],
      [456, 256],
      [479, 270],
      [480, 270],
      [533, 300],
      [568, 320],
      [640, 360],
      [800, 360],
      [960, 540],
      [1024, 768],
    ]) {
      await p.setViewportSize({ width, height });
      for (const right of [false,true]) for (const mode of [
        "guide",
        "climb",
        "padClimb",
        "lagoon",
        "padLagoon",
        "padLagoonTravel",
        "rail",
        "prompt",
        "boss",
        "silk",
        "padSilk",
        "bonus",
        "wave",
        "padWave",
        "heal",
        "padHeal",
        "parry",
        "padParry",
        "spin",
        "sprint",
        "Vers Chambre de Timéo",
        "Vers Placard royal",
        "Vers Valise mystérieuse",
        "Vers Salon oublié",
        "padAction",
        "padTravel",
        "padBoss",
        "padSpin",
      ]) {
        count++;
        const problems = await p.evaluate(({mode,right}) => {
          document.documentElement.classList.toggle("stickRight",right);
          const el = (id) => document.getElementById(id);
          const hit = document.querySelector("[data-a=hit]");
          hit.dataset.state = "ready";
          hit.dataset.reach = mode === "bonus" ? "bonus" : "free";
          const pad = mode.startsWith("pad");
          document.documentElement.classList.toggle("padFocus", pad);
          const wave = mode === "wave" || mode === "padWave";
          const jump = document.querySelector("[data-a=jump]");
          const climb = mode === "climb" || mode === "padClimb";
          jump.dataset.jumps = climb ? "1" : "2";
          jump.toggleAttribute("data-climb", climb);
          jump.textContent = climb ? "Encore !" : wave ? "Saute !" : "Saut";
          const heal = mode === "heal" || mode === "padHeal";
          const rush = document.querySelector("[data-a=dash]");
          rush.toggleAttribute("data-heal",heal);
          rush.textContent = heal ? "Soin +1" : "Élan";
          jump.toggleAttribute("data-wave", wave);
          if (mode === "wave" && (getComputedStyle(jump).backgroundColor !== "rgb(255, 221, 126)" ||
              getComputedStyle(jump,"::before").backgroundColor !== "rgb(52, 35, 68)"))
            return ["Contraste du signal de saut"];
          const parry = mode === "parry" || mode === "padParry";
          const spell = document.querySelector("[data-a=spell]");
          spell.toggleAttribute("data-parry",parry);
          if (mode === "parry" && getComputedStyle(spell).backgroundColor !== "rgb(255, 221, 126)")
            return ["Contraste du signal de parade"];
          const silk = mode === "silk" || mode === "padSilk";
          const boss = silk || parry || wave || heal || mode === "boss" || mode === "bonus" || mode === "padBoss";
          spell.textContent = parry ? "Renvoie !" :
            mode === "boss"
              ? "Actif 2 s"
              : mode === "prompt"
                ? "3 s"
                : "Bouclier";
          const spin = mode === "spin" || mode === "sprint" || mode === "padSpin";
          el("lanes").hidden = !spin;
          el("book").hidden = spin || mode === "rail";
          el("mobile").hidden = pad || mode === "rail";
          el("guide").classList.toggle("rail", mode === "rail");
          for (const b of document.querySelectorAll(
            "[data-a]:not([data-a=jump])",
          ))
            b.hidden = spin;
          el("boss").innerHTML =
            boss
              ? "<strong>Attention aux tourbillons !</strong><br><span>♥♥♥♥♥♥♥♥♥</span> · Approche-toi"
              : "";
          if (silk) el("boss").innerHTML = "Bobine au centre !<br><span>♥♥♥♥♥♥♥</span> · <i>Suis le fil !</i>";
          if (heal) el("boss").innerHTML = "<strong>Passe entre les rayons !</strong><br><span>♥♥♥♥♥♥♥♥</span> · " +
            (pad ? "B / ○ · Soin" : "Élan · Soin");
          if (wave) el("boss").innerHTML = "<strong>Vague en approche !</strong><br><span>♥♥♥♥♥</span> · " +
            (pad ? "A / ✕ · Saute !" : "Saute !");
          if (parry) el("boss").innerHTML = "<strong>Aspiration !</strong><br><span>♥♥♥♥♥♥</span> · " +
            '<i style="font-style:normal">' + (pad ? "LT · Renvoie !" : "Bouclier !") + "</i>";
          const station = mode.startsWith("Vers ");
          el("prompt").hidden = mode !== "prompt" && !station;
          el("prompt").textContent = station ? mode : "Jean-Patrique-Michel";
          el("quest").hidden = boss;
          if (!boss && !spin && mode !== "rail") el("quest").setAttribute("role","button");
          else el("quest").removeAttribute("role");
          el("quest").innerHTML =
            '<b><span class="mapIcon"></span> Royaume de la mousse</b><br>Défie Seigneur des orphelines';
          el("guide").textContent = mode === "guide" ? "➤ 65 m" : "";
          if (climb) {
            el("quest").innerHTML = '<b><span class="mapIcon"></span> Place des bobines</b><br>' +
              (pad ? "A / ✕ · Encore !" : "Encore !");
            el("guide").textContent = "➤ 3 m";
            if (!pad && (getComputedStyle(jump).backgroundColor !== "rgb(153, 245, 223)" ||
                getComputedStyle(jump,"::before").backgroundColor !== "rgb(52, 35, 68)"))
              throw Error("Contraste du double saut");
          }
          const lagoon=mode==="lagoon" || mode.startsWith("padLagoon");
          el("shellBag").hidden=!lagoon;
          el("life").hidden=lagoon;
          if(lagoon){
            el("shellBag").querySelector("span").textContent="2 / 3";
            el("quest").innerHTML='<b><span class="mapIcon"></span> Tahiti</b><br>Lavande · 2/3';
            el("guide").textContent="➤ 48 m";
            el("prompt").hidden=mode==="padLagoonTravel";
            el("prompt").textContent=pad?"X / □　Ramasser Lavande":"Ramasser Lavande";
          }
          if (mode === "rail") {
            el("quest").innerHTML = "<b>Tyrolienne</b><br>Valise mystérieuse";
            el("guide").textContent = "100 % · ↻";
          }
          if (spin) {
            el("quest").innerHTML =
              "<b>Le tambour infernal</b><br>Anneau · Gauche";
            el("guide").textContent = "100 %";
            if (mode === "sprint") {
              el("quest").innerHTML =
                "<b>Sprint · 12/12</b><br>Anneau · Centre";
              el("guide").textContent = "Prêt · 3";
            }
          }
          el("tip").textContent = "";
          if (mode === "padAction") {
            el("prompt").hidden = false;
            el("prompt").textContent = "X / □　Vers Valise mystérieuse";
          }
          if (mode === "padLagoonTravel") el("tip").textContent="LT • Plan　 RT • Viser";
          if (mode === "padTravel" || mode === "padClimb") el("tip").textContent = "A / ✕ • Saut　 X / □ • Parler　 Y / △ • Carnet";
          if (mode === "padBoss" || mode === "padWave" || mode === "padSilk") el("tip").textContent = "RT • Frappe　 LT • Bouclier actif 2 s";
          if (mode === "padSpin") el("tip").textContent = "Stick ou croix • Bouger　 A / ✕ • Saut";
          const boxes = Array.from(
            document.querySelectorAll(
              "#guide,#quest,#prompt,#tip,#boss,#stats>*,#stick,#mobile button",
            ),
          ).filter((n) => n.offsetWidth);
          const issues = [];
          if (!pad && mode !== "rail") {
            const stickX = el("stick").getBoundingClientRect().x;
            if ((stickX > jump.getBoundingClientRect().x) !== right)
              issues.push("Joystick du mauvais côté");
            if (spin) {
              const lanes = [-1, 0, 1].map(n =>
                document.querySelector('[data-lane="' + n + '"]').getBoundingClientRect().x);
              if (!(lanes[0] < lanes[1] && lanes[1] < lanes[2]))
                issues.push("Pistes inversées");
            }
          }
          if (mode === "padAction" && el("prompt").offsetHeight > 55)
            issues.push("Action manette sur plusieurs lignes");
          if (mode === "bonus") {
            const badge = getComputedStyle(hit, "::after");
            const top = hit.getBoundingClientRect().top + parseFloat(badge.top);
            const dash = document.querySelector("[data-a=dash]").getBoundingClientRect();
            if (top <= dash.bottom || !badge.content.includes("+1"))
              issues.push("bonus de frappe");
          }
          for (const [i, a] of boxes.entries()) {
            const r = a.getBoundingClientRect();
            const id = a.id || a.dataset.a || a.getAttribute("aria-label");
            if (
              r.x < 0 ||
              r.y < 0 ||
              r.right > innerWidth ||
              r.bottom > innerHeight ||
              a.scrollWidth > a.clientWidth + 1
            )
              issues.push(id + " overflow");
            if (a.matches("button,[role=button]") && Math.min(r.width, r.height) < 48)
              issues.push(id + " too small");
            for (const b of boxes.slice(i + 1)) {
              const s = b.getBoundingClientRect();
              if (
                r.left < s.right &&
                s.left < r.right &&
                r.top < s.bottom &&
                s.top < r.bottom
              )
                issues.push(
                  id +
                    " / " +
                    (b.id || b.dataset.a || b.getAttribute("aria-label")),
                );
            }
          }
          return issues;
        }, {mode,right});
        assert.deepEqual(
          problems,
          [],
          width + (right ? " droite " : " gauche ") + mode + " " + problems.join(", "),
        );
      }
    }
    console.log(count, "configurations tactiles et manette sans chevauchement");
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
