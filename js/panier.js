// Panier du client, rattaché à une boutique et conservé 24 heures sur l'appareil.

import { lire, ecrire, effacer } from './stockage.js';

const DUREE_MS = 24 * 3_600_000;
export const QUANTITE_MAX = 20;
// Capacité de l'atelier : bûches par boutique et par jour de retrait,
// tous parfums confondus, précommandes comprises.
export const BUCHES_MAX = 40;

export const estBuche = (l) => (l.produit ?? l.id ?? '').startsWith('buche-');

export function nombreBuches(p = panier()) {
  return p.lignes.filter(estBuche).reduce((n, l) => n + l.quantite, 0);
}

/** Vrai si tous les articles du panier sont des produits de fêtes. */
export function seulementFetes(p = panier()) {
  return p.lignes.length > 0 && p.lignes.every((l) => l.categorie === 'fetes');
}

function vide() {
  return { boutique: null, lignes: [], maj: Date.now() };
}

export function panier() {
  const p = lire('panier');
  if (!p || !Array.isArray(p.lignes) || Date.now() - (p.maj ?? 0) > DUREE_MS) return vide();
  return p;
}

function enregistrer(p) {
  p.maj = Date.now();
  ecrire('panier', p);
  document.dispatchEvent(new CustomEvent('panier:change', { detail: p }));
}

export function nombreArticles(p = panier()) {
  return p.lignes.reduce((n, l) => n + l.quantite, 0);
}

export function sousTotal(p = panier()) {
  return p.lignes.reduce((s, l) => s + l.prix * l.quantite, 0);
}

export function viderPanier() {
  effacer('panier');
  document.dispatchEvent(new CustomEvent('panier:change', { detail: vide() }));
}

/** Vrai si le panier contient des articles d'une autre boutique. */
export function panierAilleurs(idBoutique) {
  const p = panier();
  return p.lignes.length > 0 && p.boutique && p.boutique.id !== idBoutique;
}

/** Deux lignes sont identiques si elles portent le même produit et le même message. */
const memeLigne = (a, b) => a.produit === b.produit && (a.message ?? '') === (b.message ?? '');

export function ajouter(boutique, produit, quantite = 1, message = '') {
  let p = panier();
  if (p.boutique && p.boutique.id !== boutique.id) p = vide();
  p.boutique = { id: boutique.id, nom: boutique.nom };
  const nouvelle = {
    produit: produit.id,
    nom: produit.nom,
    prix: produit.prix,
    categorie: produit.categorie,
    personnalisable: !!produit.personnalisable,
    quantite,
    message: message || '',
  };
  const existante = p.lignes.find((l) => memeLigne(l, nouvelle));
  if (existante) existante.quantite = Math.min(QUANTITE_MAX, existante.quantite + quantite);
  else p.lignes.push(nouvelle);
  enregistrer(p);
  return p;
}

export function changerQuantite(index, quantite) {
  const p = panier();
  if (!p.lignes[index]) return p;
  p.lignes[index].quantite = Math.max(1, Math.min(QUANTITE_MAX, quantite));
  enregistrer(p);
  return p;
}

/** Change le message d'une ligne ; fusionne avec une ligne identique existante. */
export function changerMessage(index, message) {
  const p = panier();
  const ligne = p.lignes[index];
  if (!ligne) return p;
  ligne.message = message;
  const jumelle = p.lignes.findIndex((l, i) => i !== index && memeLigne(l, ligne));
  if (jumelle !== -1) {
    p.lignes[jumelle].quantite = Math.min(QUANTITE_MAX, p.lignes[jumelle].quantite + ligne.quantite);
    p.lignes.splice(index, 1);
  }
  enregistrer(p);
  return p;
}

export function supprimerLigne(index) {
  const p = panier();
  p.lignes.splice(index, 1);
  if (p.lignes.length === 0) p.boutique = null;
  enregistrer(p);
  return p;
}
