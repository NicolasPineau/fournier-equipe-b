// Client de l'API Maison Fournier.
// Toutes les données affichées par le site passent par ce module.

import { API_URL } from './config.js';
import { enCache, DUREES } from './cache.js';
import { jeton } from './session.js';
import { completerCarte } from './specialites.js';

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
  const j = jeton();
  if (j) entetes.Authorization = `Bearer ${j}`;

  let reponse;
  try {
    reponse = await fetch(API_URL + chemin, {
      method: methode,
      headers: entetes,
      body: corps === undefined ? undefined : JSON.stringify(corps),
      signal,
    });
  } catch (erreur) {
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

/** Fonctionnalités ouvertes : { sprint, commande_sans_compte }. */
export function config() {
  return requete('/config');
}

// --- Mondes et boutiques -------------------------------------------------

export async function mondes() {
  return (await requete('/mondes')).mondes;
}

/** Une page de boutiques : { page, pages, total, boutiques }. */
export function boutiques({ monde, page = 1 } = {}) {
  const params = new URLSearchParams({ page: String(page) });
  if (monde) params.set('monde', monde);
  return requete(`/boutiques?${params}`);
}

/** Fiche d'une boutique (horaires et fermetures compris), gardée 2 minutes. */
export function boutique(id) {
  return enCache(`boutique:${id}`, DUREES.boutique, () => requete(`/boutiques/${enc(id)}`));
}

/** Recherche de boutiques. `signal` permet d'annuler une recherche devenue inutile. */
export async function rechercherBoutiques(texte, { signal } = {}) {
  return (await requete(`/search?q=${enc(texte)}`, { signal })).resultats;
}

// --- Produits ------------------------------------------------------------

/** Carte de la boutique, ou catalogue complet sans boutique. */
export async function produits(idBoutique) {
  if (!idBoutique) return catalogue();
  const [reponse, tous] = await Promise.all([
    enCache(`carte:${idBoutique}`, DUREES.carte, () => requete(`/produits?boutique=${enc(idBoutique)}`)),
    catalogue(),
  ]);
  return completerCarte(reponse.produits, tous);
}

/** Catalogue complet (gardé 10 minutes). */
async function catalogue() {
  return (await enCache('catalogue', DUREES.carte, () => requete('/produits'))).produits;
}

export function produit(id) {
  return requete(`/produits/${enc(id)}`);
}

/** Heure locale de la boutique et décalage par rapport au TGS (jamais mis en cache). */
export function horloge(idBoutique) {
  return requete(`/boutiques/${enc(idBoutique)}/horloge`);
}

// --- Comptes -------------------------------------------------------------

export function creerCompte({ email, motDePasse, prenom }) {
  return requete('/comptes', { methode: 'POST', corps: { email, mot_de_passe: motDePasse, prenom } });
}

/** { jeton, compte } */
export function connexion({ email, motDePasse }) {
  return requete('/connexion', { methode: 'POST', corps: { email, mot_de_passe: motDePasse } });
}

/** Compte connecté et ses commandes : { compte, commandes }. */
export function moi() {
  return requete('/moi');
}

// --- Commande ------------------------------------------------------------

/** { valide, remise_pourcent, message } */
export function verifierPromo(code, email) {
  const corps = { code };
  if (email) corps.email = email;
  return requete('/promo/verifier', { methode: 'POST', corps });
}

/** Commandes à préparer dans une boutique (lignes et heures de retrait). */
export async function commandesBoutique(idBoutique) {
  return (await requete(`/atelier/commandes?boutique=${enc(idBoutique)}`)).commandes;
}

export function passerCommande(commande) {
  return requete('/commandes', { methode: 'POST', corps: commande });
}
