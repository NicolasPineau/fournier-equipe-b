// Carte « produit » utilisée sur l'accueil et sur la carte d'une boutique.

import { echapper, prix, CATEGORIES } from './format.js';

export function photoProduit(p) {
  return `img/produits/${encodeURIComponent(p.id)}.jpg`;
}

export const PHOTO_A_VENIR = 'img/photo-a-venir.svg';

/** Remplace les photos manquantes par le visuel « Photo à venir ». */
export function installerPhotosDeSecours(racine = document) {
  racine.addEventListener('error', (e) => {
    const img = e.target;
    if (img instanceof HTMLImageElement && img.hasAttribute('data-photo-produit') && !img.src.endsWith(PHOTO_A_VENIR)) {
      img.src = PHOTO_A_VENIR;
    }
  }, true);
}

export function lienProduit(p, idBoutique) {
  const params = new URLSearchParams({ id: p.id });
  if (idBoutique) params.set('boutique', idBoutique);
  return `produit.html?${params}`;
}

export function carteProduit(p, { idBoutique, delai = 0 } = {}) {
  const lien = lienProduit(p, idBoutique);
  return `
    <article class="product-card reveal${delai ? ` d${delai}` : ''}">
      <div class="pc-media">
        <a href="${lien}" tabindex="-1" aria-hidden="true">
          <img src="${photoProduit(p)}" width="640" height="480" loading="lazy" alt="" data-photo-produit>
        </a>
        ${p.nouveau ? '<span class="pc-badge">Nouveau</span>' : ''}
      </div>
      <div class="pc-body">
        <span class="pc-cat">${echapper(CATEGORIES[p.categorie] ?? p.categorie)}</span>
        <h3><a href="${lien}">${echapper(p.nom)}</a></h3>
        <p class="pc-desc">${echapper(p.description)}</p>
        <div class="pc-foot">
          <span class="pc-price">${prix(p.prix)}</span>
          <a class="add-btn" href="${lien}">Voir le produit</a>
        </div>
      </div>
    </article>`;
}
