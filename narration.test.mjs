import assert from "node:assert/strict";
import { narration } from "./narration.mjs";
const spoken = [],
  listeners = new Set();
let voices = [
    { lang: "fr-FR", localService: false },
    { lang: "en-US", localService: true },
  ],
  cancelled = 0;
const synth = {
  getVoices: () => voices,
  addEventListener: (name, cb) => listeners.add(cb),
  removeEventListener: (name, cb) => listeners.delete(cb),
  speak: (u) => spoken.push(u),
  cancel: () => cancelled++,
};
const voice = narration({
  speechSynthesis: synth,
  SpeechSynthesisUtterance: class {
    constructor(text) {
      this.text = text;
    }
  },
});
assert.equal(voice.available, false);
voice.read("Micheline", "Bonjour", 0);
assert.equal(listeners.size, 0);
voice.read("Albert", "Avant", 50);
voice.read("Micheline", "Après", 75);
assert.equal(spoken.length, 0);
assert.equal(listeners.size, 1);
voices.push(
  { lang: "fr-CA", localService: true },
  { lang: "fr-FR", localService: true },
);
assert.equal(voice.available, true);
listeners.forEach((f) => f());
assert.equal(listeners.size, 0);
assert.equal(spoken[0].lang, "fr-FR");
assert.equal(spoken[0].voice.localService, true);
assert.equal(spoken[0].text, "Après");
assert.equal(spoken[0].volume, 0.75);
voice.sleep();
voice.sleep();
assert.equal(cancelled, 1);
assert.equal(voice.speaking, false);
voice.wake();
voice.wake();
assert.equal(spoken.length, 2);
spoken[0].onend();
assert.equal(voice.speaking, true);
spoken[1].onerror();
assert.equal(voice.speaking, false);
voice.sleep();
voice.wake();
assert.equal(spoken.length, 2);
voice.read("Timi", "Secret", 50);
voice.sleep();
voice.clear();
voice.wake();
assert.equal(spoken.length, 3);
const profiles = new Set();
for (const title of [
  "Micheline",
  "Berte",
  "José",
  "Albert le pantalon",
  "Timéo",
  "Timi",
  "Nounours",
  "Jean-Patrique-Michel · Exact !",
  "Bernadette",
  "Gérard",
  "Marie-Jeanne-Marguerite",
  "Monsieur le Bac à linge",
]) {
  voice.read(title, "Bonjour", 60);
  const line = spoken.at(-1);
  assert.ok(
    line.pitch >= 0.8 &&
      line.pitch <= 1.35 &&
      line.rate >= 0.9 &&
      line.rate <= 1.1,
  );
  assert.notEqual(line.pitch, 1, title);
  profiles.add(line.pitch);
  line.onend();
}
assert.equal(profiles.size, 12);
synth.speak = () => {
  throw Error("indisponible");
};
voice.read("Micheline", "Muet", 100);
assert.equal(voice.speaking, false);
narration({}).read("Timi", "Sans synthèse", 40);
