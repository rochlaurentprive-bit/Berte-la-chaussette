// Ne sélectionner que les voix françaises déclarées locales par le système.
export function localFrench(synth) {
  try {
    const voices =
      synth
        ?.getVoices()
        .filter((v) => v.localService && /^fr([-_]|$)/i.test(v.lang)) || [];
    return voices.find((v) => /^fr[-_]fr$/i.test(v.lang)) || voices[0];
  } catch {
    return undefined;
  }
}
// Garder une seule voix locale et jouer légèrement sur le registre et le débit.
const cast = [
  ["Micheline", 1.25, 1.04],
  ["Berte", 1.14, 0.98],
  ["José", 1.04, 1.07],
  ["Albert", 0.89, 0.94],
  ["Timéo", 1.19, 1.03],
  ["Timi", 1.31, 1.07],
  ["Nounours", 0.93, 0.90],
  ["Jean-Patrique-Michel", 1.08, 1.1],
  ["Bernadette", 0.82, 0.91],
  ["Gérard", 0.86, 1.01],
  ["Marie-Jeanne-Marguerite", 1.12, 1.03],
  ["Monsieur le Bac à linge", 0.95, 1.02],
];
export function narration(host, beforeSpeech = () => {}) {
  let line, active, waiting;
  const synth = host.speechSynthesis;
  function stop() {
    if (waiting) synth.removeEventListener?.("voiceschanged", waiting);
    waiting = null;
    line = null;
    if (!active) return;
    active = null;
    try {
      synth.cancel();
    } catch {}
  }
  function read(title, text, volume) {
    stop();
    if (!synth || !host.SpeechSynthesisUtterance || !volume || !text) return;
    line = { title, text, volume };
    function begin() {
      const voice = localFrench(synth);
      if (!voice) return;
      if (waiting) synth.removeEventListener?.("voiceschanged", waiting);
      waiting = null;
      try {
        const utterance = new host.SpeechSynthesisUtterance(text);
        utterance.voice = voice;
        utterance.lang = voice.lang;
        utterance.volume = volume / 100;
        const profile = cast.find(
          ([name]) => title === name || title.startsWith(name + " "),
        );
        utterance.pitch = profile?.[1] ?? 1;
        utterance.rate = profile?.[2] ?? 1;
        active = utterance;
        utterance.onend = utterance.onerror = () => {
          if (active === utterance) {
            active = null;
            line = null;
          }
        };
        beforeSpeech();
        synth.speak(utterance);
      } catch {
        stop();
      }
    }
    waiting = begin;
    synth.addEventListener?.("voiceschanged", begin);
    begin();
  }
  let paused;
  return {
    read,
    clear() {
      paused = null;
      stop();
    },
    sleep() {
      paused ??= line;
      stop();
    },
    wake() {
      if (!paused) return;
      const { title, text, volume } = paused;
      paused = null;
      read(title, text, volume);
    },
    get available() {
      return !!host.SpeechSynthesisUtterance && !!localFrench(synth);
    },
    get speaking() {
      return !!active;
    },
  };
}
