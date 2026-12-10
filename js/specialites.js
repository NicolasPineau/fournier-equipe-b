// Spécialités martiennes proposées dans toutes les boutiques pour le lancement
// (demande de Margaux, accord de Lucien), en plus de la carte du réseau.

export const SPECIALITES_PARTOUT = ['galette-des-domes-au-miel', 'pain-rouge-d-olympus'];

// Quantité maximale par boutique et par jour de retrait (stock de farine de betterave).
export const LIMITES_PAR_JOUR = {
  'pain-rouge-d-olympus': 30,
};

/** Ajoute à une carte les spécialités qui n'y figurent pas encore, sans rien retirer. */
export function completerCarte(carte, catalogue) {
  const presents = new Set(carte.map((p) => p.id));
  const ajouts = SPECIALITES_PARTOUT
    .filter((id) => !presents.has(id))
    .map((id) => catalogue.find((p) => p.id === id))
    .filter(Boolean);
  return [...carte, ...ajouts];
}
