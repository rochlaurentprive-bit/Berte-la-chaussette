// Ne modifier que le tampon WebGL. L’interface HTML garde sa taille native.
export function mobileResolution() {
  let tier = 0,
    elapsed = 0,
    frames = 0,
    good = 0;
  function reset() {
    elapsed = frames = good = 0;
  }
  return {
    reset,
    ratio(dpr) {
      return Math.min(dpr, 1.15) * [1, 0.88, 0.76][tier];
    },
    sample(seconds) {
      if (!(seconds > 0 && seconds <= 0.15)) {
        reset();
        return false;
      }
      elapsed += seconds;
      frames++;
      if (elapsed < 2) return false;
      const average = elapsed / frames;
      elapsed = frames = 0;
      good = average < 0.021 ? good + 1 : 0;
      if (average > 0.034 && tier < 2) tier++;
      else if (good >= 3 && tier > 0) tier--;
      else return false;
      reset();
      return true;
    },
  };
}
