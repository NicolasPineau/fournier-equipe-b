import { installerCadre, blocErreur } from '../cadre.js';
import { mondes, boutiques } from '../api.js';
import { echapper, parametre } from '../format.js';
import { choisirBoutique } from '../boutique-courante.js';
import { definirDescription } from '../seo.js';
import { gabaritRecherche, installerRechercheBoutique, memoriserMondes } from '../recherche-boutique.js';

installerCadre('boutiques');

const zone = document.getElementById('zone-recherche');
zone.innerHTML = gabaritRecherche();
installerRechercheBoutique(zone.querySelector('form'));

const onglets = document.getElementById('onglets-mondes');
const liste = document.getElementById('liste-boutiques');
const titre = document.getElementById('liste-titre');
const voirPlus = document.getElementById('voir-plus');

let nomsMondes = {};
let etat = { monde: parametre('monde') || 'terre', page: 1, chargees: [] };

function carteBoutique(b) {
  return `
    <article class="shop-item">
      <span class="shop-monde">${echapper(nomsMondes[b.monde] ?? b.monde)}</span>
      <h3>${echapper(b.nom)}</h3>
      <p class="shop-addr">${echapper(b.adresse)}<br>${echapper(b.ville)}</p>
      <a class="btn btn-crust btn-sm" href="boutique.html?id=${encodeURIComponent(b.id)}" data-id="${echapper(b.id)}">Choisir cette boutique</a>
    </article>`;
}

async function chargerPage() {
  voirPlus.disabled = true;
  try {
    const reponse = await boutiques({ monde: etat.monde, page: etat.page });
    etat.chargees.push(...reponse.boutiques);
    liste.innerHTML = etat.chargees.map(carteBoutique).join('');
    const total = reponse.total ?? etat.chargees.length;
    titre.textContent = `${total.toLocaleString('fr-FR')} boutique${total > 1 ? 's' : ''} · ${nomsMondes[etat.monde] ?? ''}`;
    voirPlus.hidden = etat.chargees.length >= total;
  } catch (erreur) {
    liste.innerHTML = blocErreur(erreur, 'Les boutiques n\'ont pas pu être chargées.');
    voirPlus.hidden = true;
  } finally {
    voirPlus.disabled = false;
  }
}

function selectionnerMonde(id, { pousserHistorique = true } = {}) {
  etat = { monde: id, page: 1, chargees: [] };
  onglets.querySelectorAll('.menu-tab').forEach((o) => {
    const actif = o.dataset.monde === id;
    o.classList.toggle('active', actif);
    o.setAttribute('aria-selected', String(actif));
  });
  if (pousserHistorique) history.replaceState(null, '', `?monde=${encodeURIComponent(id)}`);
  const nom = nomsMondes[id] ?? id;
  document.title = `Nos boutiques · ${nom} — Maison Fournier`;
  definirDescription(`Toutes les boutiques Maison Fournier · ${nom} : adresses, horaires et carte du moment. Commandez en ligne, retirez en boutique.`);
  liste.innerHTML = '<p class="chargement">Chargement des boutiques…</p>';
  chargerPage();
}

voirPlus.addEventListener('click', () => {
  etat.page += 1;
  chargerPage();
});

liste.addEventListener('click', (e) => {
  const lien = e.target.closest('a[data-id]');
  if (!lien) return;
  const b = etat.chargees.find((x) => x.id === lien.dataset.id);
  if (b) choisirBoutique(b);
});

onglets.addEventListener('click', (e) => {
  const onglet = e.target.closest('.menu-tab');
  if (onglet) selectionnerMonde(onglet.dataset.monde);
});

async function demarrer() {
  try {
    const listeMondes = await mondes();
    memoriserMondes(listeMondes);
    nomsMondes = Object.fromEntries(listeMondes.map((m) => [m.id, m.nom]));
    if (!nomsMondes[etat.monde]) etat.monde = listeMondes[0]?.id;
    onglets.innerHTML = listeMondes.map((m) =>
      `<button type="button" class="menu-tab" role="tab" data-monde="${echapper(m.id)}" aria-selected="false">${echapper(m.nom)}</button>`,
    ).join('');
    selectionnerMonde(etat.monde, { pousserHistorique: false });
  } catch (erreur) {
    liste.innerHTML = blocErreur(erreur, 'Les boutiques n\'ont pas pu être chargées.');
  }
}

demarrer();
