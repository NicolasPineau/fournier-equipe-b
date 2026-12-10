// Bloc « Allergènes » de la fiche produit.

import { echapper } from './format.js';

/** Renvoie le HTML du bloc allergènes, ou une chaîne vide s'il n'y a rien à afficher. */
export function blocAllergenes(produit) {
  // Une valeur inconnue (null) ne vaut pas « aucun allergène » : rien n'est affiché.
  if (!Array.isArray(produit.allergenes)) return '';
  const liste = produit.allergenes;
  if (liste.length === 0) return '';

  const pastilles = liste.map((a) => `<li>${echapper(a)}</li>`).join('');
  return `
    <section class="allergenes" aria-labelledby="titre-allergenes">
      <h2 id="titre-allergenes">Allergènes</h2>
      <ul class="allergenes-liste">${pastilles}</ul>
    </section>`;
}
