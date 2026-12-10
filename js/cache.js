// Cache des réponses de l'API, conservé pour la durée de la visite
// (sessionStorage). Chaque entrée porte sa date d'expiration.

import { EQUIPE, ENV } from './config.js';

const PREFIXE = `mf:${EQUIPE}:${ENV}:cache:`;

export const DUREES = {
  boutique: 2 * 60_000, // horaires et fermetures : 2 minutes au plus
  carte: 10 * 60_000, // carte de la boutique : 10 minutes
};

function stockage() {
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

export function lireCache(cle) {
  const s = stockage();
  if (!s) return undefined;
  try {
    const brut = s.getItem(PREFIXE + cle);
    if (brut === null) return undefined;
    const { expire, valeur } = JSON.parse(brut);
    if (Date.now() >= expire) {
      s.removeItem(PREFIXE + cle);
      return undefined;
    }
    return valeur;
  } catch {
    return undefined;
  }
}

export function ecrireCache(cle, valeur, duree) {
  const s = stockage();
  if (!s) return;
  try {
    s.setItem(PREFIXE + cle, JSON.stringify({ expire: Date.now() + duree, valeur }));
  } catch {
    // Stockage plein ou indisponible : on se passe du cache.
  }
}

/** Oublie toutes les réponses mémorisées (changement de boutique). */
export function viderCache() {
  const s = stockage();
  if (!s) return;
  try {
    Object.keys(s).filter((k) => k.startsWith(PREFIXE)).forEach((k) => s.removeItem(k));
  } catch {
    // idem
  }
}

/** Renvoie la valeur en cache, ou l'obtient avec `charger` et la mémorise. */
export async function enCache(cle, duree, charger) {
  const connue = lireCache(cle);
  if (connue !== undefined) return connue;
  const valeur = await charger();
  ecrireCache(cle, valeur, duree);
  return valeur;
}
