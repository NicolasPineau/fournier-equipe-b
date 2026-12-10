// En-tête, pied de page et comportements communs à toutes les pages.

import { ENV, API_URL } from './config.js';
import { echapper } from './format.js';
import { boutiqueCourante } from './boutique-courante.js';
import { installerPhotosDeSecours } from './carte-produit.js';
import { panier, nombreArticles } from './panier.js';
import { compteConnecte } from './session.js';

const PAGES = [
  { href: 'index.html', libelle: 'Accueil', cle: 'accueil' },
  { href: 'boutiques.html', libelle: 'Nos boutiques', cle: 'boutiques' },
  { href: 'boutique.html', libelle: 'La carte', cle: 'carte' },
];

function lienCarte() {
  const b = boutiqueCourante();
  return b ? `boutique.html?id=${encodeURIComponent(b.id)}` : 'boutique.html';
}

function entete(pageActive) {
  const b = boutiqueCourante();
  const liens = PAGES.map((p) => {
    const href = p.cle === 'carte' ? lienCarte() : p.href;
    const actif = p.cle === pageActive;
    return `<li class="nav-item"><a class="nav-link${actif ? ' active' : ''}" href="${href}"${actif ? ' aria-current="page"' : ''}>${p.libelle}</a></li>`;
  }).join('');

  const boutiqueChoisie = b
    ? `<a href="${lienCarte()}" class="shop-pill" title="Votre boutique"><span aria-hidden="true">📍</span> <span class="shop-pill-nom">${echapper(b.nom)}</span></a>
       <a href="boutiques.html" class="lien-changer">Changer de boutique</a>`
    : `<a href="boutiques.html" class="btn btn-berry btn-sm">Choisir ma boutique</a>`;

  const compte = compteConnecte();
  const n = nombreArticles(panier());
  const liensClient = `
    ${compte ? `<a href="mes-commandes.html" class="lien-compte${pageActive === 'mes-commandes' ? ' active' : ''}">Mes commandes</a>` : ''}
    <a href="compte.html" class="lien-compte${pageActive === 'compte' ? ' active' : ''}">${compte ? echapper(compte.prenom) : 'Me connecter'}</a>
    <a href="panier.html" class="bag-pill" aria-label="Mon panier, ${n} article${n > 1 ? 's' : ''}">
      <span aria-hidden="true">🧺</span> Panier <span class="bag-count">${n}</span>
    </a>`;

  return `
  <a class="skip-link" href="#main">Aller au contenu</a>
  ${ENV === 'recette' ? '<div class="bandeau-env">Environnement de recette</div>' : ''}
  <header>
    <nav class="site-nav navbar navbar-expand-lg" aria-label="Navigation principale">
      <div class="container">
        <a class="navbar-brand" href="index.html">
          <span class="brand-mark" aria-hidden="true"></span> Maison Fournier
        </a>
        <button class="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#nav-principale"
                aria-controls="nav-principale" aria-expanded="false" aria-label="Ouvrir le menu">
          <span class="bar"></span><span class="bar"></span><span class="bar"></span>
        </button>
        <div class="collapse navbar-collapse" id="nav-principale">
          <ul class="navbar-nav mx-lg-auto mb-2 mb-lg-0">${liens}</ul>
          <div class="nav-actions">${boutiqueChoisie}${liensClient}</div>
        </div>
      </div>
    </nav>
  </header>`;
}

function pied() {
  return `
  <footer class="site-footer">
    <div class="container">
      <div class="row g-4">
        <div class="col-lg-4 col-md-6">
          <span class="footer-brand"><span class="brand-mark" aria-hidden="true"></span> Maison Fournier</span>
          <p>Boulangeries du Système solaire depuis 2131. Du pain pétri et cuit sur place, chaque matin, sur la Terre, la Lune, Mars, les lunes de Jupiter et de Saturne et dans nos stations orbitales.</p>
        </div>
        <div class="col-lg-2 col-md-6 col-6">
          <h4>Découvrir</h4>
          <ul class="footer-links">
            <li><a href="boutiques.html">Nos boutiques</a></li>
            <li><a href="${lienCarte()}">La carte</a></li>
            <li><a href="index.html#nouveautes">Nouveautés</a></li>
          </ul>
        </div>
        <div class="col-lg-2 col-md-6 col-6">
          <h4>Nos mondes</h4>
          <ul class="footer-links">
            <li><a href="boutiques.html?monde=terre">Terre</a></li>
            <li><a href="boutiques.html?monde=lune">Lune</a></li>
            <li><a href="boutiques.html?monde=mars">Mars</a></li>
            <li><a href="boutiques.html">Toutes les boutiques</a></li>
          </ul>
        </div>
        <div class="col-lg-4 col-md-6">
          <h4>Le siège</h4>
          <p><strong style="color:var(--cream)">Maison Fournier</strong><br>Lyon, Terre<br>38&nbsp;412 boutiques dans tout le Système solaire</p>
        </div>
      </div>
      <div class="footer-bottom">
        <span>&copy; 2187 Maison Fournier. Tous droits réservés.</span>
        <span class="footer-legal"><a href="mentions-legales.html">Mentions légales</a> · <a href="cgv.html">CGV</a> · <a href="cookies.html">Cookies et stockage local</a></span>
        <span>Design d'après <a href="https://uicookies.com/" target="_blank" rel="noopener">Crumb de uiCookies</a>.</span>
      </div>
    </div>
  </footer>
  <div class="toast-note" id="toast" role="status" aria-live="polite"></div>`;
}

function navigationMobile() {
  const toggler = document.querySelector('.navbar-toggler');
  const collapse = document.getElementById('nav-principale');
  if (!toggler || !collapse || !window.bootstrap) return;
  const instance = window.bootstrap.Collapse.getOrCreateInstance(collapse, { toggle: false });
  collapse.querySelectorAll('a').forEach((lien) => {
    lien.addEventListener('click', () => {
      if (window.getComputedStyle(toggler).display !== 'none') instance.hide();
    });
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && collapse.classList.contains('show')) {
      instance.hide();
      toggler.focus();
    }
  });
}

function navigationAuDefilement() {
  const nav = document.querySelector('.site-nav');
  if (!nav) return;
  const maj = () => nav.classList.toggle('scrolled', window.scrollY > 12);
  maj();
  window.addEventListener('scroll', maj, { passive: true });
}

/** Apparition douce des blocs marqués .reveal (respecte prefers-reduced-motion). */
export function animerApparitions(racine = document) {
  const blocs = racine.querySelectorAll('.reveal:not(.in)');
  const reduit = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduit || !('IntersectionObserver' in window)) {
    blocs.forEach((b) => b.classList.add('in'));
    return;
  }
  const obs = new IntersectionObserver((entrees, o) => {
    entrees.forEach((en) => {
      if (en.isIntersecting) {
        en.target.classList.add('in');
        o.unobserve(en.target);
      }
    });
  }, { rootMargin: '0px 0px -8% 0px' });
  blocs.forEach((b) => obs.observe(b));
}

let minuterieToast;
export function toast(message) {
  const t = document.getElementById('toast');
  if (!t) return;
  t.textContent = message;
  t.classList.add('show');
  clearTimeout(minuterieToast);
  minuterieToast = setTimeout(() => t.classList.remove('show'), 2600);
}

/** Message d'erreur lisible à la place d'un bloc qui n'a pas pu se charger. */
export function blocErreur(erreur, texte = 'Ce contenu n\'a pas pu être chargé.') {
  return `<div class="bloc-erreur" role="alert"><strong>${echapper(texte)}</strong><br>${echapper(erreur?.message ?? '')}</div>`;
}

function suivrePanier() {
  document.addEventListener('panier:change', (e) => {
    const n = nombreArticles(e.detail);
    document.querySelectorAll('.bag-count').forEach((c) => { c.textContent = n; });
    const pilule = document.querySelector('.bag-pill');
    if (pilule) {
      pilule.setAttribute('aria-label', `Mon panier, ${n} article${n > 1 ? 's' : ''}`);
      pilule.classList.add('bump');
      setTimeout(() => pilule.classList.remove('bump'), 300);
    }
  });
}

export function installerCadre(pageActive) {
  window.gtag?.('set', { transport_url: `${API_URL}/collecte` });
  document.getElementById('entete').outerHTML = entete(pageActive);
  document.getElementById('pied').outerHTML = pied();
  installerPhotosDeSecours();
  suivrePanier();
  navigationMobile();
  navigationAuDefilement();
  animerApparitions();
}
