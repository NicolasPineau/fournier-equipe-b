import { installerCadre, blocErreur, toast } from '../cadre.js';
import { produit as chargerProduit, produits as carteBoutique } from '../api.js';
import { ajouter, panierAilleurs, QUANTITE_MAX } from '../panier.js';
import { echapper, prix, parametre, CATEGORIES } from '../format.js';
import { boutiqueCourante } from '../boutique-courante.js';
import { blocAllergenes } from '../allergenes.js';
import { photoProduit } from '../carte-produit.js';
import { definirDescription, donneesStructurees, schemaProduit } from '../seo.js';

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
  definirDescription(`${p.nom} (${prix(p.prix)}) : ${p.description} À commander en ligne et à retirer dans votre boutique Maison Fournier.`);
  donneesStructurees(schemaProduit(p, window.location.href, new URL(photoProduit(p), window.location.href).href));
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
        <div id="zone-achat"></div>
        ${blocAllergenes(p)}
      </div>
    </div>`;
}

function formulaireAchat() {
  const options = Array.from({ length: QUANTITE_MAX }, (_, i) => `<option value="${i + 1}">${i + 1}</option>`).join('');
  return `
    <form class="achat" id="form-achat">
      <div class="achat-ligne">
        <label class="form-label" for="quantite">Quantité</label>
        <select class="form-select achat-quantite" id="quantite">${options}</select>
        <button type="submit" class="btn btn-berry">Ajouter au panier</button>
      </div>
    </form>`;
}

/** Bouton « Ajouter au panier », si le produit est proposé par la boutique choisie. */
async function installerAchat(p) {
  const zone = document.getElementById('zone-achat');
  const b = boutiqueCourante();
  if (!idBoutique || !b || b.id !== idBoutique) {
    zone.innerHTML = '<p><a class="btn btn-berry" href="boutiques.html">Choisir ma boutique</a></p>';
    return;
  }
  let carte;
  try {
    carte = await carteBoutique(idBoutique);
  } catch {
    return;
  }
  if (!carte.some((x) => x.id === p.id)) {
    zone.innerHTML = `<p class="note-indisponible">Ce produit n'est pas proposé en ce moment à ${echapper(b.nom)}.</p>`;
    return;
  }
  zone.innerHTML = formulaireAchat();
  const form = document.getElementById('form-achat');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (panierAilleurs(b.id) && !window.confirm('Votre panier sera vidé. Continuer ?')) return;
    const quantite = Number(form.querySelector('#quantite').value);
    ajouter(b, p, quantite, lireMessage());
    window.gtag?.('event', 'add_to_cart', { items: [{ item_id: p.id, item_name: p.nom, price: p.prix, quantity: quantite }] });
    toast(`${p.nom} a été ajouté à votre panier.`);
  });
}

/** Message personnalisé saisi pour le produit (aucun pour l'instant). */
function lireMessage() {
  return '';
}

async function demarrer() {
  if (!idProduit) {
    fiche.innerHTML = blocErreur(null, 'Aucun produit n\'est sélectionné.');
    return;
  }
  try {
    const p = await chargerProduit(idProduit);
    afficher(p);
    installerAchat(p);
  } catch (erreur) {
    fiche.innerHTML = blocErreur(erreur, 'Ce produit est introuvable.');
  }
}

demarrer();
