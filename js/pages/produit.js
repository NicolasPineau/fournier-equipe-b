import { installerCadre, blocErreur } from '../cadre.js';
import { produit as chargerProduit } from '../api.js';
import { echapper, prix, parametre, CATEGORIES } from '../format.js';
import { boutiqueCourante } from '../boutique-courante.js';
import { blocAllergenes } from '../allergenes.js';
import { photoProduit } from '../carte-produit.js';

installerCadre('carte');

const idProduit = parametre('id');
const idBoutique = parametre('boutique') || boutiqueCourante()?.id;
const fiche = document.getElementById('fiche');
const retour = document.getElementById('lien-retour');

if (parametre('boutique')) {
  retour.href = `boutique.html?id=${encodeURIComponent(idBoutique)}`;
} else {
  retour.href = 'index.html';
  retour.textContent = '← Retour à l\'accueil';
}

function afficher(p) {
  document.title = `${p.nom} — Maison Fournier`;
  fiche.innerHTML = `
    <div class="fiche">
      <div class="fiche-media">
        <img src="${photoProduit(p)}" width="900" height="675" alt="${echapper(p.nom)}" data-photo-produit>
        ${p.nouveau ? '<span class="pc-badge">Nouveau</span>' : ''}
      </div>
      <div class="fiche-infos">
        <span class="eyebrow">${echapper(CATEGORIES[p.categorie] ?? p.categorie)}</span>
        <h1>${echapper(p.nom)}</h1>
        <p class="fiche-desc">${echapper(p.description)}</p>
        <p class="fiche-prix">${prix(p.prix)}</p>
        ${idBoutique ? '' : '<p><a class="btn btn-berry" href="boutiques.html">Choisir ma boutique</a></p>'}
        ${blocAllergenes(p)}
      </div>
    </div>`;
}

async function demarrer() {
  if (!idProduit) {
    fiche.innerHTML = blocErreur(null, 'Aucun produit n\'est sélectionné.');
    return;
  }
  try {
    afficher(await chargerProduit(idProduit));
  } catch (erreur) {
    fiche.innerHTML = blocErreur(erreur, 'Ce produit est introuvable.');
  }
}

demarrer();
