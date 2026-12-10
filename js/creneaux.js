// Créneaux de retrait d'une boutique.
//
// Tout est calculé dans l'heure locale de la boutique, à partir de l'horloge
// fournie par l'API (heure TGS courante et décalage de la boutique) : jamais
// avec l'heure ou le fuseau de l'appareil du client.
// Les créneaux sont envoyés au serveur en TGS.

const MINUTE = 60_000;
const JOUR = 24 * 60 * MINUTE;
export const PAS_MINUTES = 30;
// Plage de retrait, en heure locale de la boutique : de 7 h à 19 h.
export const PREMIER_CRENEAU = 7 * 60;
export const FIN_DES_CRENEAUX = 19 * 60;
// Délai minimum entre la commande et le retrait (réponse de Lucien) :
// 2 h, et 24 h dès que la commande contient un gâteau entier ou une bûche.
export const DELAI_MINIMUM_MINUTES = 2 * 60;
export const DELAI_GATEAU_ENTIER_MINUTES = 24 * 60;

const deux = (n) => String(n).padStart(2, '0');

/** « 2187-12-21 » pour un instant exprimé en heure locale (ms). */
function dateIso(localMs) {
  const d = new Date(localMs);
  return `${d.getUTCFullYear()}-${deux(d.getUTCMonth() + 1)}-${deux(d.getUTCDate())}`;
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
 * `horloge` : réponse de /boutiques/:id/horloge ({ tgs, decalage_minutes }).
 * `nombreJours` : aujourd'hui et demain par défaut.
 * Renvoie [{ date, creneaux: [{ tgs, heure }] }] (jours sans créneau exclus).
 */
export function joursDeRetrait(horloge, { nombreJours = 2, delaiMinutes = delaiMinimum() } = {}) {
  const maintenant = Date.parse(horloge.tgs);
  const decalage = horloge.decalage_minutes * MINUTE;
  const auPlusTot = maintenant + delaiMinutes * MINUTE;
  const localMaintenant = maintenant + decalage;
  const minuitLocal = localMaintenant - (localMaintenant % JOUR);

  const jours = [];
  for (let i = 0; i < nombreJours; i++) {
    const debutJour = minuitLocal + i * JOUR;
    const creneaux = [];
    for (let m = PREMIER_CRENEAU; m + PAS_MINUTES <= FIN_DES_CRENEAUX; m += PAS_MINUTES) {
      const tgs = debutJour + m * MINUTE - decalage;
      // Les créneaux déjà passés, ou trop proches, ne sont pas proposés.
      if (tgs < auPlusTot) continue;
      creneaux.push({
        tgs: new Date(tgs).toISOString().replace('.000Z', 'Z'),
        heure: `${deux(Math.floor(m / 60))}:${deux(m % 60)}`,
      });
    }
    if (creneaux.length) jours.push({ date: dateIso(debutJour), creneaux });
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
