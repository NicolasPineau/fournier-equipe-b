// Recherche de boutiques (nom, ville ou monde), branchée sur un champ texte.
// Les résultats sont fournis par le moteur de recherche via l'API, sans cache :
// chaque recherche interroge le moteur pour avoir des données fraîches.

import { rechercherBoutiques } from './api.js';

/** Pause de frappe avant d'interroger le moteur (en millisecondes). */
export const PAUSE_MS = 300;

/**
 * Relie un champ de saisie au moteur de recherche.
 * `afficher(resultats, texte)` est appelé avec la liste des boutiques
 * trouvées, ou avec `null` quand le champ est vidé.
 * `signalerErreur(erreur)` est appelé si la recherche échoue.
 * `rechercher(texte, { signal })` remplace, si besoin, l'appel au moteur.
 */
export function brancherRecherche(champ, { afficher, signalerErreur = () => {}, rechercher = rechercherBoutiques }) {
  let minuterie = null;
  let enCours = null;
  let derniereSaisie = '';

  // Annule la recherche programmée et celle en cours, devenues inutiles.
  function abandonner() {
    clearTimeout(minuterie);
    minuterie = null;
    if (enCours) enCours.abort();
    enCours = null;
  }

  async function chercher(texte) {
    const controleur = new AbortController();
    enCours = controleur;
    try {
      const resultats = await rechercher(texte, { signal: controleur.signal });
      // Seule la réponse à la dernière saisie est affichée.
      if (controleur === enCours && texte === derniereSaisie) afficher(resultats, texte);
    } catch (erreur) {
      if (erreur?.name === 'AbortError') return;
      if (controleur === enCours && texte === derniereSaisie) signalerErreur(erreur);
    } finally {
      if (controleur === enCours) enCours = null;
    }
  }

  champ.addEventListener('input', () => {
    const texte = champ.value.trim();
    derniereSaisie = texte;
    abandonner();
    if (!texte) {
      afficher(null, '');
      return;
    }
    minuterie = setTimeout(() => chercher(texte), PAUSE_MS);
  });
}
