// Champ « Trouver ma boutique » avec liste de suggestions.

import { brancherRecherche } from './recherche.js';
import { boutiques, rechercherBoutiques } from './api.js';
import { choisirBoutique } from './boutique-courante.js';
import { echapper } from './format.js';

const NOMS_MONDES = {};
const RESULTATS_MAX = 8;

/** Permet d'afficher le nom du monde plutôt que son identifiant. */
export function memoriserMondes(liste) {
  liste.forEach((m) => { NOMS_MONDES[m.id] = m.nom; });
}

/** Minuscules, sans accents ni espaces superflus. */
const normaliser = (texte) => texte.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .toLowerCase().replace(/\s+/g, ' ').trim();

/** Identifiant du monde dont le nom est exactement le texte saisi, sinon null. */
function mondeNomme(texte) {
  const n = normaliser(texte);
  return Object.keys(NOMS_MONDES).find((id) => normaliser(NOMS_MONDES[id]) === n) ?? null;
}

/**
 * Quand la saisie est le nom d'un monde (« Mars »), on liste les boutiques
 * de ce monde, sans passer par le moteur de recherche : ses résultats
 * mélangeraient des villes au nom proche (Marseille). Sinon, le moteur.
 */
async function rechercher(texte, { signal } = {}) {
  const monde = mondeNomme(texte);
  if (!monde) return rechercherBoutiques(texte, { signal });
  return (await boutiques({ monde, signal })).boutiques.slice(0, RESULTATS_MAX);
}

function ligne(b) {
  const monde = NOMS_MONDES[b.monde] ?? b.monde;
  return `
    <li role="option">
      <a class="suggestion" href="boutique.html?id=${encodeURIComponent(b.id)}" data-id="${echapper(b.id)}">
        <span class="suggestion-nom">${echapper(b.nom)}</span>
        <span class="suggestion-lieu">${echapper(b.ville)} · ${echapper(monde)}</span>
        <span class="suggestion-adresse">${echapper(b.adresse ?? '')}</span>
      </a>
    </li>`;
}

export function installerRechercheBoutique(formulaire) {
  const champ = formulaire.querySelector('input[type="search"]');
  const panneau = formulaire.querySelector('.suggestions');
  let derniers = [];

  function fermer() {
    panneau.hidden = true;
    champ.setAttribute('aria-expanded', 'false');
  }

  function afficher(resultats, texte) {
    if (resultats === null) {
      derniers = [];
      panneau.innerHTML = '';
      fermer();
      return;
    }
    derniers = resultats;
    panneau.innerHTML = resultats.length
      ? `<ul role="listbox" aria-label="Boutiques trouvées">${resultats.map(ligne).join('')}</ul>`
      : `<p class="suggestions-vide">Aucune boutique ne correspond à « ${echapper(texte)} ».</p>`;
    panneau.hidden = false;
    champ.setAttribute('aria-expanded', 'true');
  }

  champ.addEventListener('input', () => {
    const terme = champ.value.trim();
    if (terme) window.gtag?.('event', 'search', { search_term: terme });
  });

  brancherRecherche(champ, {
    afficher,
    rechercher,
    signalerErreur: (erreur) => {
      panneau.innerHTML = `<p class="suggestions-vide">${echapper(erreur.message)}</p>`;
      panneau.hidden = false;
    },
  });

  panneau.addEventListener('click', (e) => {
    const lien = e.target.closest('a.suggestion');
    if (!lien) return;
    const b = derniers.find((x) => x.id === lien.dataset.id);
    if (b) choisirBoutique(b);
  });

  formulaire.addEventListener('submit', (e) => {
    e.preventDefault();
    const premier = panneau.querySelector('a.suggestion');
    if (premier) premier.click();
  });

  document.addEventListener('click', (e) => {
    if (!formulaire.contains(e.target)) fermer();
  });
  champ.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') fermer();
    if (e.key === 'ArrowDown') {
      const premier = panneau.querySelector('a.suggestion');
      if (premier) { e.preventDefault(); premier.focus(); }
    }
  });
  panneau.addEventListener('keydown', (e) => {
    const liens = [...panneau.querySelectorAll('a.suggestion')];
    const i = liens.indexOf(document.activeElement);
    if (e.key === 'ArrowDown' && i < liens.length - 1) { e.preventDefault(); liens[i + 1].focus(); }
    if (e.key === 'ArrowUp') { e.preventDefault(); (i > 0 ? liens[i - 1] : champ).focus(); }
    if (e.key === 'Escape') { fermer(); champ.focus(); }
  });
  champ.addEventListener('focus', () => {
    if (panneau.innerHTML.trim()) { panneau.hidden = false; }
  });
}

/** Gabarit HTML du champ de recherche (à placer dans la page). */
export function gabaritRecherche(id = 'recherche-boutique') {
  return `
    <form class="shop-search" role="search" autocomplete="off">
      <label class="visually-hidden" for="${id}">Trouver une boutique</label>
      <span class="shop-search-ico" aria-hidden="true">🔍</span>
      <input type="search" id="${id}" class="shop-search-input" placeholder="Ville, boutique ou monde : Lyon, Olympus Mons, Titan…"
             aria-autocomplete="list" aria-expanded="false" aria-controls="${id}-suggestions">
      <div class="suggestions" id="${id}-suggestions" hidden></div>
    </form>`;
}
