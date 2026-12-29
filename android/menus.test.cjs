const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
(async () => {
  const browser = await chromium.launch({
    executablePath: "/usr/bin/chromium",
    args: ["--no-sandbox"],
  });
  try {
    const p = await browser.newPage({ hasTouch: true, isMobile: true });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    const url = "https://appassets.androidplatform.net/index.html";
    const body = fs.readFileSync(process.argv[2]);
    await p.route(url, (r) => r.fulfill({ contentType: "text/html", body }));
    await p.addInitScript(() => {
      window.samples = [];
      window.localVoice = false;
      window.voiceListeners = new Set();
      Object.defineProperty(window, "speechSynthesis", {
        value: Object.assign(new EventTarget(), {
          addEventListener(type, listener) {
            if (type === "voiceschanged") voiceListeners.add(listener);
            EventTarget.prototype.addEventListener.call(this, type, listener);
          },
          removeEventListener(type, listener) {
            voiceListeners.delete(listener);
            EventTarget.prototype.removeEventListener.call(
              this,
              type,
              listener,
            );
          },
          getVoices: () => [{ lang: "fr-FR", localService: window.localVoice }],
          speak: (u) => samples.push([u.text, u.volume, u.voice.localService]),
          cancel: () => (window.stopped = true),
        }),
      });
      Object.defineProperty(window, "SpeechSynthesisUtterance", {
        value: class {
          constructor(text) {
            this.text = text;
          }
        },
      });
    });
    await p.goto(url);
    await p.evaluate(() => document.fonts.ready);
    assert.match(await p.innerText("#start"), /Jouer/);
    for (const [save, expected] of [
      [{ step: 2 }, "Enquête · 3/12"],
      [{ step: 5, spin: { passed: 7, miss: 1, x: 0 } }, "Essorage · 7/12"],
      [{ step: 12, coins: [0, 3] }, "Boutons · 2/24"],
      [null, "Lecture impossible"],
      [{ step: 9 }, "Tahiti · 10/12"],
    ]) {
      await p.evaluate(data => localStorage.berteSave = JSON.stringify(data), save);
      await p.reload();
      assert.equal(await p.textContent("#start small"), expected);
      await p.setViewportSize({ width: 360, height: 203 });
      await p.evaluate(() => document.fonts.ready);
      assert.ok(await p.locator("#start").evaluate(el =>
        el.offsetHeight >= 48 && el.getBoundingClientRect().left >= 4 &&
        el.getBoundingClientRect().bottom < document.getElementById("help").getBoundingClientRect().top
      ), expected);
    }
    await p.evaluate(() => document.fonts.ready);
    const measure = () =>
      p.evaluate(() => {
        const home = document.getElementById("overlay").hidden;
        const root = document.getElementById(home ? "home" : "panel");
        return [...root.querySelectorAll("button,input")]
          .filter((el) => {
            const b = el.getBoundingClientRect();
            return (
              b.height < 47.999 ||
              b.width < 47.999 ||
              b.left < 0 ||
              b.right > innerWidth ||
              b.top < 0 ||
              b.bottom > innerHeight ||
              el.scrollWidth > el.clientWidth + 1
            );
          })
          .map((el) => el.id || el.textContent);
      });
    for (const [width, height] of [
      [960, 540],
      [360, 203],
      [375, 211],
      [384, 216],
      [400, 225],
      [432, 243],
      [480, 270],
      [533, 300],
      [568, 320],
      [640, 360],
      [800, 360],
      [1024, 768],
    ]) {
      await p.setViewportSize({ width, height });
      assert.deepEqual(await measure(), [], "Accueil " + width);
      if (width === 360 || width === 960)
        await p.screenshot({ path: "/tmp/berte-accueil-" + width + ".png" });
      await p.tap("#options");
      assert.deepEqual(await measure(), [], "Réglages " + width);
      assert.match(await p.innerText("#settingsNotice"), /voix française/);
      if (width === 533)
        await p.screenshot({ path: "/tmp/berte-reglages.png" });
      await p.getByRole("button", {name:"Confort",exact:true}).tap();
      assert.deepEqual(await measure(), [], "Confort " + width);
      if(width===360) await p.screenshot({path:"/tmp/berte-confort-360.jpg",quality:95});
      await p.evaluate(() => {berteBack();berteBack()});
    }
    await p.tap("#options");
    await p.evaluate(() => {
      document.getElementById("theme").focus();
      berteKey(15, true, 8);
      berteKey(15, false, 8);
    });
    assert.equal(await p.locator('output[for="theme"]').textContent(), "67 %");
    assert.equal(
      await p.evaluate(() => JSON.parse(localStorage.berteOptions).theme),
      67,
    );
    await p.evaluate(() => berteBack());
    // Une écriture silencieusement ignorée doit être signalée dès l’accueil.
    await p.setViewportSize({ width: 360, height: 203 });
    await p.tap("#options");
    await p.evaluate(() => {
      window.writeOptions = Storage.prototype.setItem;
      Storage.prototype.setItem = function () {};
      const el = document.getElementById("theme");
      el.value = 38;
      el.oninput();
    });
    assert.match(await p.innerText("#settingsNotice"), /non enregistrés/);
    assert.deepEqual(await measure(), []);
    await p.evaluate(() => {
      Storage.prototype.setItem = window.writeOptions;
      berteBack();
    });
    assert.equal(
      await p.evaluate(() => JSON.parse(localStorage.berteOptions).theme),
      38,
    );
    await p.tap("#options");
    assert.match(await p.innerText("#settingsNotice"), /voix française/);
    await p.evaluate(() => berteBack());
    await p.tap("#help");
    await p.setViewportSize({ width: 533, height: 300 });
    await p.evaluate(() => {
      document.activeElement.blur();
      for (let i = 0; i < 9; i++) {
        berteKey(13, true, 8);
        berteKey(13, false, 8);
      }
    });
    assert.equal(
      await p.evaluate(() => {
        const r = document.activeElement.getBoundingClientRect(),
          panel = document.getElementById("panel").getBoundingClientRect();
        return (
          document.activeElement.tagName === "BUTTON" &&
          r.top >= panel.top - 1 &&
          r.bottom <= panel.bottom + 1
        );
      }),
      true,
    );
    assert.equal(
      await p.evaluate(
        () => getComputedStyle(document.activeElement).outlineWidth,
      ),
      "3px",
    );
    await p.evaluate(() => berteKey(12, true, 8));
    await p.waitForFunction(
      () => document.activeElement.textContent === "Retour",
      null,
      { timeout: 5000 },
    );
    await p.evaluate(() => berteKey(12, false, 8));
    await p.getByRole("button", { name: "Retour", exact: true }).tap();
    assert.equal(
      await p.evaluate(() =>
        document.documentElement.classList.contains("padFocus"),
      ),
      false,
    );
    await p.tap("#options");
    const volume = (v) =>
      p.evaluate((value) => {
        const slider = document.getElementById("voice");
        slider.value = value;
        slider.oninput();
      }, v);
    await volume(20);
    assert.match(await p.innerText("#settingsNotice"), /Aucune voix/);
    await p.evaluate(() => {
      window.localVoice = true;
      speechSynthesis.dispatchEvent(new Event("voiceschanged"));
    });
    assert.match(await p.innerText("#settingsNotice"), /est disponible/);
    await volume(35);
    await volume(60);
    await p.waitForFunction(() => window.samples.length > 0);
    assert.deepEqual(await p.evaluate(() => window.samples), [
      ["Berte, tu m’entends ?", 0.6, true],
    ]);
    await volume(0);
    assert.ok(await p.evaluate(() => window.stopped));
    await p.evaluate(() => {
      window.localVoice = false;
      speechSynthesis.dispatchEvent(new Event("voiceschanged"));
    });
    // Attendre la demande de lecture avant de fournir la voix locale.
    await volume(45);
    await p.waitForFunction(() => voiceListeners.size === 2);
    await p.evaluate(() => {
      window.localVoice = true;
      speechSynthesis.dispatchEvent(new Event("voiceschanged"));
      speechSynthesis.dispatchEvent(new Event("voiceschanged"));
    });
    assert.deepEqual(await p.evaluate(() => samples[1]), [
      "Berte, tu m’entends ?",
      0.45,
      true,
    ]);
    await p.evaluate(() => {
      window.localVoice = false;
      speechSynthesis.dispatchEvent(new Event("voiceschanged"));
    });
    await volume(30);
    await p.waitForFunction(() => voiceListeners.size === 2);
    assert.match(await p.innerText("#settingsNotice"), /Aucune voix/);
    await p.evaluate(() => berteBack());
    await p.evaluate(() => {
      window.localVoice = true;
      speechSynthesis.dispatchEvent(new Event("voiceschanged"));
    });
    assert.equal(await p.evaluate(() => samples.length), 2);
    assert.equal(await p.evaluate(() => voiceListeners.size), 1);
    await p.reload();
    await p.setViewportSize({width:640,height:360});
    await p.tap("#options");
    const openComfort=()=>p.getByRole("button",{name:"Confort",exact:true}).tap();
    await openComfort();
    const field=name=>p.locator('[data-field="'+name+'"]');
    const key=i=>p.evaluate(i=>{berteKey(i,true,8);berteKey(i,false,8)},i);
    await field("invertTouch").tap();
    await field("invertTouch").focus();
    await key(13);
    assert.equal(await p.evaluate(()=>document.activeElement.dataset.field),"reduceMotion");
    await key(0);
    await key(15);
    assert.equal(await p.evaluate(()=>document.activeElement.dataset.field),"stickRight");
    await key(0);
    await key(13);
    assert.equal(await p.evaluate(()=>document.activeElement.textContent),"Retour");
    await key(0);
    assert.equal(await p.evaluate(()=>document.activeElement.textContent),"Confort");
    await p.reload();
    await p.tap("#options");await openComfort();
    for(const name of ["invertTouch","invertStick","reduceMotion","stickRight"])
      assert.equal(await field(name).getAttribute("aria-pressed"),name==="invertStick"?"false":"true");
    await p.screenshot({path:"/tmp/berte-confort.jpg",quality:95});
    assert.deepEqual(errors, []);
    console.log(
      "Accueil et réglages accessibles sur treize écrans, défilement manette validé",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
