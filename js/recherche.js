// Recherche de boutiques (nom, ville ou monde), branchée sur un champ texte.
// Les résultats sont fournis par le moteur de recherche via l'API.

import { rechercherBoutiques } from './api.js';

/**
 * Relie un champ de saisie au moteur de recherche.
 * `afficher(resultats, texte)` est appelé avec la liste des boutiques
 * trouvées, ou avec `null` quand le champ est vidé.
 * `signalerErreur(erreur)` est appelé si la recherche échoue.
 */
export function brancherRecherche(champ, { afficher, signalerErreur = () => {} }) {
  let derniereDemande = 0;

  async function chercher(texte) {
    const numero = ++derniereDemande;
    try {
      const resultats = await rechercherBoutiques(texte);
      // Une réponse plus ancienne ne doit pas écraser la dernière saisie.
      if (numero === derniereDemande) afficher(resultats, texte);
    } catch (erreur) {
      if (numero === derniereDemande) signalerErreur(erreur);
    }
  }

  champ.addEventListener('input', () => {
    const texte = champ.value.trim();
    if (!texte) {
      derniereDemande++;
      afficher(null, '');
      return;
    }
    chercher(texte);
  });
}
