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
export function narration(host) {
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
        utterance.pitch = title.startsWith("Micheline")
          ? 1.25
          : title === "Bernadette"
            ? 0.82
            : 1;
        active = utterance;
        utterance.onend = utterance.onerror = () => {
          if (active === utterance) {
            active = null;
            line = null;
          }
        };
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
