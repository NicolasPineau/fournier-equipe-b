// Créneaux de retrait d'une boutique.
//
// Tout est calculé dans l'heure locale de la boutique, à partir de l'horloge
// fournie par l'API (heure TGS courante et décalage de la boutique) : jamais
// avec l'heure ou le fuseau de l'appareil du client.
// Les créneaux sont envoyés au serveur en TGS.

import { JOURS } from './format.js';

const MINUTE = 60_000;
const JOUR = 24 * 60 * MINUTE;
export const PAS_MINUTES = 30;
// Plage de retrait, en heure locale de la boutique : de 7 h à 19 h.
export const PREMIER_CRENEAU = 7 * 60;
export const FIN_DES_CRENEAUX = 19 * 60;
// Délai minimum entre la commande et le retrait (réponse de Lucien, confirmée par l'équipe) :
// 2 h, et 24 h dès que la commande contient un gâteau entier ou une bûche.
export const DELAI_MINIMUM_MINUTES = 2 * 60;
export const DELAI_GATEAU_ENTIER_MINUTES = 24 * 60;

const deux = (n) => String(n).padStart(2, '0');

/** « 2187-12-21 » pour un instant exprimé en heure locale (ms). */
function dateIso(localMs) {
  const d = new Date(localMs);
  return `${d.getUTCFullYear()}-${deux(d.getUTCMonth() + 1)}-${deux(d.getUTCDate())}`;
}

/** Nom du jour (« lundi »…) d'une date locale. */
function nomJour(localMs) {
  return JOURS[(new Date(localMs).getUTCDay() + 6) % 7];
}

/** « 08:30 » → 510 */
const minutes = (hhmm) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

/** Vrai si la boutique est fermée toute la journée `date` (« AAAA-MM-JJ »). */
export function fermeLe(boutique, date) {
  if (date.endsWith('-12-25')) return true; // RG-01 : fermeture le 25 décembre
  return (boutique.fermetures ?? []).includes(date);
}

/** Précommandes de fêtes : jusqu'à 7 jours à l'avance, au plus tard le 24/12. */
export const PRECOMMANDE_JOURS = 7;
export function dateLimitePrecommande(horloge) {
  return `${horloge.tgs.slice(0, 4)}-12-24`;
}

/**
 * Délai minimum entre la commande et le retrait, en minutes, pour les lignes
 * du panier. Gâteaux entiers et bûches sont les produits personnalisables.
 */
export function delaiMinimum(lignes = []) {
  return lignes.some((l) => l.personnalisable) ? DELAI_GATEAU_ENTIER_MINUTES : DELAI_MINIMUM_MINUTES;
}

/**
 * Jours de retrait proposés, avec leurs créneaux.
 * `boutique` : fiche de la boutique (horaires de la semaine, fermetures).
 * `horloge` : réponse de /boutiques/:id/horloge ({ tgs, decalage_minutes }).
 * `nombreJours` : aujourd'hui et demain par défaut.
 * `dateMax` : dernier jour de retrait possible (« AAAA-MM-JJ »), facultatif.
 * Chaque créneau de 30 min est compris à la fois dans la plage 7 h – 19 h et
 * dans les horaires d'ouverture du jour, en heure locale de la boutique.
 * Renvoie [{ date, creneaux: [{ tgs, heure }] }] (jours sans créneau exclus).
 */
export function joursDeRetrait(boutique, horloge, { nombreJours = 2, delaiMinutes = delaiMinimum(), dateMax = null } = {}) {
  const maintenant = Date.parse(horloge.tgs);
  const decalage = horloge.decalage_minutes * MINUTE;
  const auPlusTot = maintenant + delaiMinutes * MINUTE;
  const localMaintenant = maintenant + decalage;
  const minuitLocal = localMaintenant - (localMaintenant % JOUR);

  const jours = [];
  for (let i = 0; i < nombreJours; i++) {
    const debutJour = minuitLocal + i * JOUR;
    const date = dateIso(debutJour);
    if (dateMax && date > dateMax) break;
    const plage = boutique.horaires?.[nomJour(debutJour)];
    // Jour de fermeture : aucun créneau.
    if (!plage || fermeLe(boutique, date)) continue;

    // Créneaux calés sur les heures et demi-heures.
    const debut = Math.ceil(Math.max(PREMIER_CRENEAU, minutes(plage[0])) / PAS_MINUTES) * PAS_MINUTES;
    const fin = Math.min(FIN_DES_CRENEAUX, minutes(plage[1]));
    const creneaux = [];
    for (let m = debut; m + PAS_MINUTES <= fin; m += PAS_MINUTES) {
      const tgs = debutJour + m * MINUTE - decalage;
      // Les créneaux déjà passés, ou trop proches, ne sont pas proposés.
      if (tgs < auPlusTot) continue;
      creneaux.push({
        tgs: new Date(tgs).toISOString().replace('.000Z', 'Z'),
        heure: `${deux(Math.floor(m / 60))}:${deux(m % 60)}`,
      });
    }
    if (creneaux.length) jours.push({ date, creneaux });
  }
  return jours;
}

/** Heure locale « HH:MM » et date « AAAA-MM-JJ » d'un instant TGS pour un décalage donné. */
export function versLocal(tgsIso, decalageMinutes) {
  const local = Date.parse(tgsIso) + decalageMinutes * MINUTE;
  const d = new Date(local);
  return { date: dateIso(local), heure: `${deux(d.getUTCHours())}:${deux(d.getUTCMinutes())}` };
}

/** Dates locales (« AAAA-MM-JJ ») d'aujourd'hui et de demain pour la boutique. */
export function datesDeReference(horloge) {
  const local = Date.parse(horloge.tgs) + horloge.decalage_minutes * MINUTE;
  return { aujourdhui: dateIso(local), demain: dateIso(local + JOUR) };
}
