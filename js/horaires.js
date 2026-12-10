// Affichage des horaires d'ouverture d'une boutique.
// Les horaires sont fournis en heure locale de la boutique.

import { JOURS, heure } from './format.js';

/** Précise dans quelle heure sont exprimés les horaires de la boutique. */
export function libelleHeure(boutique) {
  switch (boutique?.fuseau) {
    case 'martien': return 'heure de Mars';
    case 'jovien': return 'heure de colonie jovienne';
    case 'saturnien': return 'heure de colonie saturnienne';
    case 'UTC': return 'heure TGS';
    default: return 'heure locale';
  }
}

export function listeHoraires(boutique) {
  const lignes = JOURS.map((jour) => {
    const plage = boutique.horaires?.[jour];
    const texte = plage ? `${heure(plage[0])} – ${heure(plage[1])}` : 'Fermé';
    return `<li><span>${jour.charAt(0).toUpperCase() + jour.slice(1)}</span><span>${texte}</span></li>`;
  }).join('');
  const fermetures = (boutique.fermetures ?? []).map(dateLongue);
  return `<ul class="hours">${lignes}</ul>
    <p class="hours-note">Horaires en ${libelleHeure(boutique)}.${fermetures.length ? ` Fermeture exceptionnelle : ${fermetures.join(', ')}.` : ''}</p>`;
}

/** « 2187-12-25 » → « jeudi 25 décembre » */
function dateLongue(iso) {
  const [a, m, j] = iso.split('-').map(Number);
  return new Date(Date.UTC(a, m - 1, j)).toLocaleDateString('fr-FR', {
    weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC',
  });
}
