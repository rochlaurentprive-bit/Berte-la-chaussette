// Les angles des projectiles sont relatifs à la direction du joueur.
export const guardians = [
  {
    warning: "Vague en approche !",
    tip: "Saute par-dessus la vague de mousse. Quand un anneau bleu entoure tes pieds, ta prochaine frappe enlève un cœur de plus !",
    period: 2.3,
    color: 0x83efff,
    victory: "",
  },
  {
    warning: "Aspiration !",
    tip: "Évite la poussière dorée ou active le bouclier au signal pour renvoyer le bouton. Son tuyau se bouche, profite-en pour frapper !",
    period: 1.85,
    color: 0xff9549,
    victory:
      "Mon aspirateur a avalé trois boutons et ma dignité. Je rends les boutons dès que je les retrouve !",
  },
  {
    warning: "Évite l’éventail !",
    tip: "Trois mites ? Décale-toi ! Quatre ? Recule et attrape la bobine bleue au centre pour recharger ton bouclier.",
    period: 1.9,
    color: 0xf783db,
    victory:
      "Je rends les pulls. Mais je garde les trous, je les ai faits moi-même !",
  },
  {
    warning: "Passe entre les rayons !",
    tip: "Les huit rayons se décalent à chaque salve. Hors duel, traverse un rayon en pleine esquive pour regagner un cœur !",
    period: 2,
    color: 0xac83ff,
    victory:
      "Une chaussette seule peut donc faire la paire avec le courage… Je retire ma couronne.",
  },
  {
    warning: "Attention aux tourbillons !",
    tip: "Rejoins le cercle bleu et active le bouclier au signal. Renvoie les deux peluches pour enlever deux cœurs, puis porte le dernier coup !",
    period: 2.1,
    color: 0xffd484,
    victory:
      "Je me rends ! Mais surtout, pas de balai. J’ai mis trois ans à me faire cette coiffure.",
  },
];
// Délai minimum pour se réorienter à l’entrée ou à la reprise du combat.
export const reactionTime = 1.15;
export const jamPeriod = guardians[1].period + 0.95;
export function warningFor(id, turn = 0) {
  if (turn % 2) {
    if (id === 2) return "Recule au centre !";
    if (id === 4) return "Grandes boucles !";
  }
  return guardians[id].warning;
}
export function volley(id, turn) {
  switch (id) {
    case 0:
      return [{ kind: "wave", speed: 3.9 }];
    case 1:
      return [{ angle: 0, speed: 8.5, size: 0.43 }];
    case 2:
      return (turn % 2 ? [-0.92, -0.36, 0.36, 0.92] : [-0.54, 0, 0.54]).map(
        (angle) => ({ angle, speed: 4.6 }),
      );
    case 3:
      return Array.from({ length: 8 }, (_, i) => ({
        angle: ((i + (turn % 2) * 0.5) * Math.PI) / 4,
        speed: 4.1,
      }));
    case 4:
      return [-1, 1].map((side) => ({
        angle: side * (turn % 2 ? 1.07 : 0.65),
        speed: 4.2,
        curve: -side * (turn % 2 ? 1.85 : 1.6),
      }));
  }
}

// Intégration exacte pour une vitesse et une vitesse angulaire constantes.
export function trajectory(point, origin, heading, spec, elapsed) {
  const curve = spec.curve || 0;
  const angle = heading + curve * elapsed;
  if (curve) {
    point.x =
      origin.x + (spec.speed * (Math.cos(heading) - Math.cos(angle))) / curve;
    point.z =
      origin.z + (spec.speed * (Math.sin(angle) - Math.sin(heading))) / curve;
  } else {
    point.x = origin.x + spec.speed * elapsed * Math.sin(heading);
    point.z = origin.z + spec.speed * elapsed * Math.cos(heading);
  }
  return angle;
}
