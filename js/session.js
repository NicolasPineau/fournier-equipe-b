// Session du client connecté : jeton d'authentification et compte.
// La session reste ouverte jusqu'à la déconnexion explicite.

import { lire, ecrire, effacer } from './stockage.js';

export function session() {
  return lire('session');
}

export function jeton() {
  return session()?.jeton ?? null;
}

export function compteConnecte() {
  return session()?.compte ?? null;
}

export function ouvrirSession({ jeton: j, compte }) {
  ecrire('session', { jeton: j, compte: { prenom: compte.prenom, email: compte.email } });
}

export function fermerSession() {
  effacer('session');
}
