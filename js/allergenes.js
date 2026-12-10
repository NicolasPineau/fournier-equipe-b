// Bloc « Allergènes » de la fiche produit.
//
// Trois cas, d'après le fichier produits :
// - une liste d'allergènes : on l'affiche ;
// - une liste vide : le produit ne contient aucun allergène ;
// - pas d'information (null) : les allergènes sont en cours de vérification,
//   on n'affiche aucune liste.

import { echapper } from './format.js';

/** Vrai si les allergènes du produit sont connus (liste, éventuellement vide). */
export function allergenesConnus(produit) {
  return Array.isArray(produit.allergenes);
}

export function blocAllergenes(produit) {
  let contenu;
  if (!allergenesConnus(produit)) {
    contenu = '<p class="allergenes-attente">Allergènes en cours de vérification, renseignez-vous en boutique</p>';
  } else if (produit.allergenes.length === 0) {
    contenu = '<p class="allergenes-aucun">Aucun</p>';
  } else {
    const pastilles = produit.allergenes.map((a) => `<li>${echapper(a)}</li>`).join('');
    contenu = `<ul class="allergenes-liste">${pastilles}</ul>`;
  }
  return `
    <section class="allergenes" aria-labelledby="titre-allergenes">
      <h2 id="titre-allergenes">Allergènes</h2>
      ${contenu}
    </section>`;
}
