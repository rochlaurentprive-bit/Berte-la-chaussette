// Les notes se débloquent après la scène correspondante.
export const notes = [
  [
    "Albert le pantalon",
    "Albert connaît Berte depuis le caddie du magasin. Le dernier témoin se trouve dans la chambre de Timéo.",
  ],
  [
    "Le témoin",
    "Jean-Patrique-Michel a repéré un élastique sur une pile de serviettes. Il insiste pour que son nom figure en entier.",
  ],
  [
    "Le fil rose bonbon",
    "Le fil accroché à la pince sent la lavande. C’est l’élastique de Berte. Elle est donc bien passée par la buanderie.",
  ],
  [
    "La suspecte",
    "Bernadette affirme que tout le linge est ressorti. Le Kraken empêche de vérifier sa mémoire.",
  ],
  [
    "La mémoire du tambour",
    "Le Kraken a lâché prise. Pour revoir la scène, suivre dans l’ordre le savon, l’eau claire, puis le tambour à pleine vitesse.",
  ],
  [
    "La preuve",
    "Le motif de chaton est visible à la sortie du tambour. Berte est sortie avec le linge propre. Bernadette est innocente.",
  ],
  [
    "Le départ",
    "Le Bac à linge se souvient d’une valise jaune. Son étiquette est tombée au jardin.",
  ],
  [
    "PPT",
    "Le code de l’étiquette désigne Papeete. Seul Gérard, le papa de Timéo, peut confirmer le voyage.",
  ],
  [
    "Le coup de téléphone",
    "Marie-Jeanne-Marguerite a appelé Gérard. Berte a voyagé à Tahiti dans sa valise, par accident !",
  ],
  [
    "Une carte de Tahiti",
    "Berte est en sécurité. Elle a choisi un cadeau pour José avant le voyage de retour.",
  ],
  [
    "Le billet retour",
    "Berte a embarqué dans la poche de Gérard. Micheline l’attend au placard.",
  ],
  [
    "Une paire réunie",
    "Affaire classée. Berte et Micheline repartent ensemble à la recherche des boutons perdus.",
  ],
];
export function availableNotes(step) {
  return notes.slice(0, step);
}
