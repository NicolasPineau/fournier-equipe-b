// Boutique choisie par le client, conservée d'une visite à l'autre.

import { lire, ecrire } from './stockage.js';
import { viderCache } from './cache.js';

export function boutiqueCourante() {
  return lire('boutique');
}

export function choisirBoutique(b) {
  if (boutiqueCourante()?.id !== b.id) {
    // Nouvelle boutique : les horaires et la carte mémorisés ne valent plus.
    viderCache();
    window.gtag?.('event', 'select_store', { store_id: b.id });
  }
  ecrire('boutique', { id: b.id, nom: b.nom, monde: b.monde, ville: b.ville });
}
