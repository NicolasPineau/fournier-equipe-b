// Encart « Réservez votre bûche dès maintenant », affiché une fois les
// précommandes de fêtes ouvertes.

import { config } from './api.js';
import { boutiqueCourante } from './boutique-courante.js';

export async function installerEncartBuche(conteneur) {
  if (!conteneur) return;
  let c;
  try {
    c = await config();
  } catch {
    return;
  }
  if (c.sprint < 3) return;
  const b = boutiqueCourante();
  const lien = b ? `boutique.html?id=${encodeURIComponent(b.id)}#carte` : 'boutiques.html';
  conteneur.innerHTML = `
    <aside class="encart-buche" aria-label="Précommandes de fêtes">
      <div>
        <strong>Réservez votre bûche dès maintenant</strong>
        <p>Précommandez jusqu'à 7 jours à l'avance, retrait en boutique jusqu'au 24 décembre.</p>
      </div>
      <a class="btn btn-berry" href="${lien}">${b ? 'Voir les bûches' : 'Choisir ma boutique'}</a>
    </aside>`;
}
