import { installerCadre, animerApparitions, blocErreur } from '../cadre.js';
import { boutique as chargerBoutique, mondes, produits } from '../api.js';
import { echapper, parametre, CATEGORIES } from '../format.js';
import { boutiqueCourante, choisirBoutique } from '../boutique-courante.js';
import { panier, panierAilleurs, viderPanier } from '../panier.js';
import { listeHoraires } from '../horaires.js';
import { carteProduit } from '../carte-produit.js';
import { installerEncartBuche } from '../encart-buche.js';
import { photoBoutique } from '../photo-boutique.js';
import { definirDescription, donneesStructurees, schemaBoutique } from '../seo.js';
import { gabaritRecherche, installerRechercheBoutique, memoriserMondes } from '../recherche-boutique.js';

// Sans boutique choisie, la page présente le catalogue complet.
const idBoutique = parametre('id') || boutiqueCourante()?.id;

const entete = document.getElementById('entete-boutique');
const grille = document.getElementById('grille-carte');
const onglets = document.getElementById('onglets-categories');

let carte = [];

function afficherEntete(b, nomMonde) {
  document.title = `${b.nom} — Maison Fournier`;
  definirDescription(`Boutique Maison Fournier ${b.nom}, ${b.adresse}, ${b.ville} (${nomMonde}) : horaires d'ouverture et carte du moment, commande en ligne et retrait en boutique.`);
  donneesStructurees(schemaBoutique(b, nomMonde, window.location.href));
  document.getElementById('fil-boutique').textContent = b.nom;
  entete.innerHTML = `
    <div class="shop-head">
      <div>
        <span class="eyebrow">${echapper(nomMonde)} · ${echapper(b.ville)}</span>
        <h1>${echapper(b.nom)}</h1>
        <p class="loc-addr">${echapper(b.adresse)}, ${echapper(b.ville)}</p>
        <img class="shop-head-photo" src="${photoBoutique(b)}" width="720" height="450" alt="La boutique ${echapper(b.nom)}">
      </div>
      <aside class="shop-hours" aria-labelledby="titre-horaires">
        <h2 id="titre-horaires">Horaires d'ouverture</h2>
        ${listeHoraires(b)}
      </aside>
    </div>`;
}

function afficherCategorie(categorie) {
  onglets.querySelectorAll('.menu-tab').forEach((o) => {
    const actif = o.dataset.categorie === categorie;
    o.classList.toggle('active', actif);
    o.setAttribute('aria-selected', String(actif));
  });
  const selection = categorie === 'tout' ? carte : carte.filter((p) => p.categorie === categorie);
  grille.innerHTML = selection.map((p, i) => carteProduit(p, { idBoutique, delai: i % 3 })).join('');
  animerApparitions(grille);
}

function afficherCarte() {
  const presentes = Object.keys(CATEGORIES).filter((c) => carte.some((p) => p.categorie === c));
  onglets.innerHTML = [['tout', 'Tout'], ...presentes.map((c) => [c, CATEGORIES[c]])]
    .map(([c, libelle]) => `<button type="button" class="menu-tab" role="tab" data-categorie="${c}" aria-selected="false">${libelle}</button>`)
    .join('');
  afficherCategorie('tout');
}

onglets.addEventListener('click', (e) => {
  const onglet = e.target.closest('.menu-tab');
  if (onglet) afficherCategorie(onglet.dataset.categorie);
});

async function demarrer() {
  try {
    const [b, listeMondes] = await Promise.all([chargerBoutique(idBoutique), mondes()]);
    if (panierAilleurs(b.id)) {
      if (!window.confirm('Votre panier sera vidé. Continuer ?')) {
        window.location.replace(`boutique.html?id=${encodeURIComponent(panier().boutique.id)}`);
        return;
      }
      viderPanier();
    }
    choisirBoutique(b);
    installerCadre('carte');
    installerEncartBuche(document.getElementById('encart-buche'));
    afficherEntete(b, listeMondes.find((m) => m.id === b.monde)?.nom ?? b.monde);
  } catch (erreur) {
    installerCadre('carte');
    entete.innerHTML = blocErreur(erreur, 'Cette boutique est introuvable.');
    grille.innerHTML = '';
    return;
  }
  try {
    carte = await produits(idBoutique);
    afficherCarte();
  } catch (erreur) {
    grille.innerHTML = blocErreur(erreur, 'La carte n\'a pas pu être chargée.');
  }
}

async function demarrerSansBoutique() {
  installerCadre('carte');
  document.title = 'La carte — Maison Fournier';
  document.getElementById('fil-boutique').textContent = 'La carte';
  document.getElementById('titre-carte').innerHTML = 'Toute notre <em>carte</em>';
  entete.innerHTML = `
    <h1>La <em>carte</em></h1>
    <div class="bandeau-choix">
      <p>Choisissez votre boutique pour voir sa carte et commander</p>
      <div class="zone-recherche-large">${gabaritRecherche()}</div>
    </div>`;
  installerRechercheBoutique(entete.querySelector('form'));
  mondes().then(memoriserMondes).catch(() => {});
  try {
    carte = await produits();
    afficherCarte();
  } catch (erreur) {
    grille.innerHTML = blocErreur(erreur, 'La carte n\'a pas pu être chargée.');
  }
}

if (idBoutique) demarrer();
else demarrerSansBoutique();
