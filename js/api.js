// Client de l'API Maison Fournier.
// Toutes les données affichées par le site passent par ce module.

import { API_URL } from './config.js';

export class ErreurApi extends Error {
  constructor(statut, code, message) {
    super(message);
    this.name = 'ErreurApi';
    this.statut = statut;
    this.code = code;
  }
}

async function requete(chemin, { methode = 'GET', corps, signal } = {}) {
  const entetes = { Accept: 'application/json' };
  if (corps !== undefined) entetes['Content-Type'] = 'application/json';

  let reponse;
  try {
    reponse = await fetch(API_URL + chemin, {
      method: methode,
      headers: entetes,
      body: corps === undefined ? undefined : JSON.stringify(corps),
      signal,
    });
  } catch (erreur) {
    // Requête annulée volontairement : on laisse l'appelant le savoir.
    if (erreur?.name === 'AbortError') throw erreur;
    throw new ErreurApi(0, 'reseau', 'Impossible de joindre le service. Vérifiez votre connexion et réessayez.');
  }

  const donnees = await reponse.json().catch(() => null);
  if (!reponse.ok) {
    throw new ErreurApi(
      reponse.status,
      donnees?.erreur ?? 'inconnue',
      donnees?.message ?? 'Une erreur est survenue. Merci de réessayer dans un instant.',
    );
  }
  return donnees;
}

const enc = encodeURIComponent;

// --- Configuration -------------------------------------------------------

export function config() {
  return requete('/config');
}

// --- Mondes et boutiques -------------------------------------------------

export async function mondes() {
  return (await requete('/mondes')).mondes;
}

/** Une page de boutiques : { page, pages, total, boutiques }. */
export function boutiques({ monde, page = 1, signal } = {}) {
  const params = new URLSearchParams({ page: String(page) });
  if (monde) params.set('monde', monde);
  return requete(`/boutiques?${params}`, { signal });
}

export function boutique(id) {
  return requete(`/boutiques/${enc(id)}`);
}

/** `signal` permet d'annuler une recherche devenue inutile. */
export async function rechercherBoutiques(texte, { signal } = {}) {
  return (await requete(`/search?q=${enc(texte)}`, { signal })).resultats;
}

// --- Produits ------------------------------------------------------------

// Les fiches produits viennent du référentiel de l'API, sans complément local.
// Un produit n'est publié que si ses allergènes sont renseignés : tant que
// le référentiel n'en donne aucune liste (valeur nulle), le produit attend
// la validation du chef pâtissier et reste hors du site.

/** Vrai si le produit peut être publié sur le site. */
export function estPublie(p) {
  return Array.isArray(p.allergenes);
}

/** Carte de la boutique, ou catalogue complet sans boutique. */
export async function produits(idBoutique) {
  const liste = (await requete(idBoutique ? `/produits?boutique=${enc(idBoutique)}` : '/produits')).produits;
  return liste.filter(estPublie);
}

export async function produit(id) {
  const p = await requete(`/produits/${enc(id)}`);
  if (!estPublie(p)) {
    throw new ErreurApi(404, 'non_publie', 'Ce produit n\'est pas encore disponible en ligne.');
  }
  return p;
}
