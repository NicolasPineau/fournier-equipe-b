// Recherche de boutiques (nom, ville ou monde), branchée sur un champ texte.
// Les résultats sont fournis par le moteur de recherche via l'API.
// Chaque appel est facturé : on attend une courte pause dans la frappe et
// un minimum de caractères avant d'interroger le moteur.

import { rechercherBoutiques } from './api.js';

export const CARACTERES_MINIMUM = 3;
export const PAUSE_MS = 300;

/**
 * Relie un champ de saisie au moteur de recherche.
 * `afficher(resultats, texte)` est appelé avec la liste des boutiques
 * trouvées, ou avec `null` quand il n'y a rien à chercher.
 * `signalerErreur(erreur)` est appelé si la recherche échoue.
 * `signalerRecherche(texte)` est appelé à chaque recherche effectivement lancée.
 */
export function brancherRecherche(champ, { afficher, signalerErreur = () => {}, signalerRecherche = () => {} }) {
  let minuterie = null;
  let enCours = null;

  function annuler() {
    clearTimeout(minuterie);
    enCours?.abort();
    enCours = null;
  }

  async function chercher(texte) {
    const controleur = new AbortController();
    enCours = controleur;
    try {
      const resultats = await rechercherBoutiques(texte, { signal: controleur.signal });
      if (enCours === controleur) afficher(resultats, texte);
    } catch (erreur) {
      if (erreur?.name === 'AbortError') return;
      if (enCours === controleur) signalerErreur(erreur);
    } finally {
      if (enCours === controleur) enCours = null;
    }
  }

  champ.addEventListener('input', () => {
    annuler();
    const texte = champ.value.trim();
    if (texte.length < CARACTERES_MINIMUM) {
      afficher(null, texte);
      return;
    }
    minuterie = setTimeout(() => {
      signalerRecherche(texte);
      chercher(texte);
    }, PAUSE_MS);
  });
}
