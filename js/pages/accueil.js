import { installerCadre, animerApparitions, blocErreur } from '../cadre.js';
import { mondes, produits } from '../api.js';
import { carteProduit } from '../carte-produit.js';
import { installerEncartBuche } from '../encart-buche.js';
import { allergenesConnus } from '../allergenes.js';
import { echapper } from '../format.js';
import { gabaritRecherche, installerRechercheBoutique, memoriserMondes } from '../recherche-boutique.js';

installerCadre('accueil');

const zone = document.getElementById('zone-recherche');
zone.innerHTML = gabaritRecherche();
installerRechercheBoutique(zone.querySelector('form'));

const DESCRIPTIONS = {
  terre: 'Planète',
  lune: 'Satellite de la Terre',
  mars: 'Planète',
  jupiter: 'Lune de Jupiter',
  saturne: 'Lune de Saturne',
  stations: 'Station orbitale',
};

async function chargerMondes() {
  const grille = document.getElementById('grille-mondes');
  try {
    const liste = await mondes();
    memoriserMondes(liste);
    document.getElementById('nb-mondes').textContent = liste.length;
    grille.innerHTML = liste.map((m) => `
      <a class="monde-card" href="boutiques.html?monde=${encodeURIComponent(m.id)}">
        <strong>${echapper(m.nom)}</strong>
        <span>${echapper(DESCRIPTIONS[m.reseau] ?? m.type)}</span>
      </a>`).join('');
  } catch (erreur) {
    grille.innerHTML = blocErreur(erreur, 'La liste des mondes n\'a pas pu être chargée.');
  }
}

/** Produits mis en avant : seulement ceux dont la fiche est complète. */
const presentable = (p) => allergenesConnus(p);

/** Un produit par famille, hors nouveautés et boissons. */
function incontournables(catalogue) {
  const vus = new Set();
  return catalogue.filter((p) => {
    if (p.nouveau || p.categorie === 'boissons' || !presentable(p) || vus.has(p.categorie)) return false;
    vus.add(p.categorie);
    return true;
  });
}

async function chargerProduits() {
  const nouveautes = document.getElementById('grille-nouveautes');
  const phares = document.getElementById('grille-phares');
  try {
    const catalogue = await produits();
    const selection = catalogue.filter((p) => p.nouveau && presentable(p));
    nouveautes.innerHTML = selection.map((p, i) => carteProduit(p, { delai: i % 3 })).join('');
    document.getElementById('nouveautes').hidden = selection.length === 0;
    phares.innerHTML = incontournables(catalogue)
      .map((p, i) => carteProduit(p, { delai: i % 3 })).join('');
    animerApparitions();
  } catch (erreur) {
    nouveautes.innerHTML = blocErreur(erreur, 'Les produits n\'ont pas pu être chargés.');
    phares.innerHTML = '';
  }
}

chargerMondes();
chargerProduits();
installerEncartBuche(document.getElementById('encart-buche'));
