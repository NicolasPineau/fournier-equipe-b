// Mise en forme des textes affichés : prix, dates, échappement HTML.

const nombre = new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** 38 → « 38,00 ₡ » */
export function prix(valeur) {
  return `${nombre.format(Number(valeur) || 0)} ₡`;
}

/** Échappe une chaîne avant de l'insérer dans un gabarit HTML. */
export function echapper(texte) {
  return String(texte ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export const CATEGORIES = {
  pains: 'Pains',
  viennoiseries: 'Viennoiseries',
  patisseries: 'Pâtisseries',
  fetes: 'Fêtes',
  boissons: 'Boissons',
};

export const JOURS = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];

/** « 07:00 » → « 7 h », « 19:30 » → « 19 h 30 » */
export function heure(hhmm) {
  const [h, m] = String(hhmm).split(':').map(Number);
  return m ? `${h} h ${String(m).padStart(2, '0')}` : `${h} h`;
}

/** Paramètre d'URL de la page courante. */
export function parametre(nom) {
  return new URLSearchParams(window.location.search).get(nom);
}
